mod storage;

use storage::{BackendInfo, Workspace};
use tauri::Manager;
use serde::Serialize;
use std::path::{Path, PathBuf};

#[tauri::command]
fn load_workspace(app: tauri::AppHandle) -> Result<Option<Workspace>, String> {
    storage::load_workspace(&app).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_workspace(app: tauri::AppHandle, workspace: Workspace) -> Result<(), String> {
    storage::save_workspace(&app, &workspace).map_err(|e| e.to_string())
}

#[tauri::command]
fn backend_info(app: tauri::AppHandle) -> Result<BackendInfo, String> {
    storage::backend_info(&app).map_err(|e| e.to_string())
}


#[derive(Serialize)]
struct SavedAttachment { path: String }

fn safe_name(name: &str) -> String {
    name.chars().map(|c| if c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_') { c } else { '_' }).collect()
}

fn attachment_root(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let root = app.path().app_data_dir().map_err(|e| e.to_string())?.join("attachments");
    std::fs::create_dir_all(&root).map_err(|e| e.to_string())?;
    Ok(root)
}

#[tauri::command]
fn save_attachment(app: tauri::AppHandle, item_id: String, name: String, mime: String, bytes: Vec<u8>) -> Result<SavedAttachment, String> {
    let dir = attachment_root(&app)?.join(safe_name(&item_id));
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e| e.to_string())?.as_millis();
    let file = dir.join(format!("{}_{}", stamp, safe_name(&name)));
    std::fs::write(&file, bytes).map_err(|e| e.to_string())?;
    let _ = mime;
    Ok(SavedAttachment { path: file.to_string_lossy().to_string() })
}

#[tauri::command]
fn read_attachment(app: tauri::AppHandle, path: String) -> Result<Vec<u8>, String> {
    let root = attachment_root(&app)?.canonicalize().map_err(|e| e.to_string())?;
    let target = Path::new(&path).canonicalize().map_err(|e| e.to_string())?;
    if !target.starts_with(&root) { return Err("attachment path is outside Stacknote data directory".into()); }
    std::fs::read(target).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_attachment(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let root = attachment_root(&app)?.canonicalize().map_err(|e| e.to_string())?;
    let target = Path::new(&path).canonicalize().map_err(|e| e.to_string())?;
    if !target.starts_with(&root) { return Err("attachment path is outside Stacknote data directory".into()); }
    if target.exists() { std::fs::remove_file(target).map_err(|e| e.to_string())?; }
    Ok(())
}


#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct GeneratedSshKey {
    private_key_path: String,
    public_key: String,
}

fn validate_ssh_host(value: &str) -> bool {
    !value.is_empty() && value.len() <= 255 && value.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | ':' | '_'))
}

fn validate_ssh_user(value: &str) -> bool {
    !value.is_empty() && value.len() <= 64 && value.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
}

#[tauri::command]
fn open_ssh_terminal(host: String, username: String, port: String, key_path: Option<String>) -> Result<(), String> {
    if !validate_ssh_host(&host) { return Err("invalid SSH host".into()); }
    if !validate_ssh_user(&username) { return Err("invalid SSH username".into()); }
    let port_num: u16 = port.parse().map_err(|_| "invalid SSH port".to_string())?;
    if port_num == 0 { return Err("invalid SSH port".into()); }

    let mut ssh_args: Vec<String> = vec!["-p".into(), port_num.to_string()];
    if let Some(path) = key_path.filter(|p| !p.trim().is_empty()) {
        if !std::path::Path::new(&path).exists() { return Err("SSH private key file was not found".into()); }
        ssh_args.push("-i".into());
        ssh_args.push(path);
    }
    ssh_args.push(format!("{}@{}", username, host));

    #[cfg(target_os = "windows")]
    {
        let mut wt = std::process::Command::new("wt.exe");
        wt.arg("new-tab").arg("--title").arg(format!("SSH {}@{}", username, host)).arg("ssh.exe");
        wt.args(&ssh_args);
        match wt.spawn() {
            Ok(_) => return Ok(()),
            Err(_) => {
                let mut cmd = std::process::Command::new("cmd.exe");
                cmd.arg("/K").arg("ssh.exe");
                cmd.args(&ssh_args);
                cmd.spawn().map_err(|e| format!("could not open SSH terminal: {e}"))?;
                return Ok(());
            }
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        std::process::Command::new("ssh").args(&ssh_args).spawn().map_err(|e| format!("could not open SSH terminal: {e}"))?;
        Ok(())
    }
}

#[tauri::command]
fn generate_ssh_key(app: tauri::AppHandle, profile_id: String) -> Result<GeneratedSshKey, String> {
    let safe_id: String = profile_id.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_').collect();
    if safe_id.is_empty() { return Err("invalid profile id".into()); }
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("ssh_keys");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let private_path = dir.join(format!("stacknote_{safe_id}_ed25519"));
    if !private_path.exists() {
        let status = std::process::Command::new("ssh-keygen.exe")
            .arg("-t").arg("ed25519")
            .arg("-f").arg(&private_path)
            .arg("-N").arg("")
            .arg("-C").arg(format!("stacknote-{safe_id}"))
            .status().map_err(|e| format!("could not run ssh-keygen: {e}"))?;
        if !status.success() { return Err("ssh-keygen failed".into()); }
    }
    let public_key = std::fs::read_to_string(private_path.with_extension("pub")).map_err(|e| e.to_string())?;
    Ok(GeneratedSshKey { private_key_path: private_path.to_string_lossy().to_string(), public_key: public_key.trim().to_string() })
}

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            storage::initialize(app.handle())
                .map_err(|e| -> Box<dyn std::error::Error> { Box::new(e) })?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load_workspace, save_workspace, backend_info, save_attachment, read_attachment, delete_attachment, open_ssh_terminal, generate_ssh_key])
        .run(tauri::generate_context!())
        .expect("error while running Stacknote");
}
