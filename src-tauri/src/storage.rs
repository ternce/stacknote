use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine as _};
use keyring::Entry;
use rand::{rngs::OsRng, RngCore};
use rusqlite::{params, Connection, OptionalExtension, Transaction};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::PathBuf;
use tauri::Manager;
use thiserror::Error;

const DB_FILENAME: &str = "stacknote.sqlite3";
const KEYRING_SERVICE: &str = "Stacknote";
const KEYRING_ACCOUNT: &str = "workspace-encryption-key";
const ENC_PREFIX: &str = "stacknote:v1:";
const KEY_FILE: &str = "stacknote.key";

#[derive(Debug, Error)]
pub enum StorageError {
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),
    #[error("database error: {0}")]
    Database(#[from] rusqlite::Error),
    #[error("serialization error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("credential keyring error: {0}")]
    Keyring(#[from] keyring::Error),
    #[error("credential encryption error")]
    Encryption,
    #[error("credential encryption key is invalid")]
    InvalidKey,
    #[error("application data directory is unavailable: {0}")]
    AppPath(String),
}

type Result<T> = std::result::Result<T, StorageError>;

fn empty_json_array() -> Value { Value::Array(Vec::new()) }

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectContext {
    pub summary: String,
    pub stack: Vec<String>,
    pub architecture: String,
    pub rules: Vec<String>,
    pub current_state: String,
    pub current_problem: String,
    pub next_task: String,
    pub useful_urls: Vec<String>,
    pub notes: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectResume {
    pub current_focus: String,
    pub last_done: String,
    pub next_step: String,
    pub blocker: String,
    pub notes: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Project {
    pub id: String,
    pub name: String,
    pub description: String,
    pub color: String,
    pub stack: Vec<String>,
    pub default_environment: Option<String>,
    pub context: ProjectContext,
    #[serde(default)]
    pub resume: Option<ProjectResume>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Item {
    pub id: String,
    pub project_id: Option<String>,
    #[serde(rename = "type")]
    pub item_type: String,
    pub title: String,
    pub environment: Option<String>,
    pub tags: Vec<String>,
    pub pinned: bool,
    pub archived: bool,
    #[serde(default)]
    pub quick_group: Option<String>,
    #[serde(default)]
    pub quick_order: Option<i64>,
    #[serde(default = "empty_json_array")]
    pub attachments: Value,
    #[serde(default = "empty_json_array")]
    pub history: Value,
    pub created_at: String,
    pub updated_at: String,
    pub content: Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub theme: String,
    pub default_environment: Option<String>,
    pub lock_credentials: bool,
    pub auto_hide_passwords: bool,
    pub sidebar_collapsed: bool,
    #[serde(default)]
    pub scratchpad: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Workspace {
    pub projects: Vec<Project>,
    pub items: Vec<Item>,
    pub settings: Settings,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackendInfo {
    pub mode: &'static str,
    pub database_path: String,
    pub encryption: &'static str,
}

fn db_path(app: &tauri::AppHandle) -> Result<PathBuf> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| StorageError::AppPath(e.to_string()))?;
    Ok(dir.join(DB_FILENAME))
}

fn open(app: &tauri::AppHandle) -> Result<Connection> {
    let path = db_path(app)?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let conn = Connection::open(path)?;
    conn.pragma_update(None, "foreign_keys", "ON")?;
    conn.pragma_update(None, "journal_mode", "WAL")?;
    conn.pragma_update(None, "synchronous", "NORMAL")?;
    Ok(conn)
}

pub fn initialize(app: &tauri::AppHandle) -> Result<()> {
    let conn = open(app)?;
    conn.execute_batch(
        r#"
        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            color TEXT NOT NULL,
            stack_json TEXT NOT NULL,
            default_environment TEXT,
            context_json TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS items (
            id TEXT PRIMARY KEY NOT NULL,
            project_id TEXT,
            item_type TEXT NOT NULL,
            title TEXT NOT NULL,
            environment TEXT,
            tags_json TEXT NOT NULL,
            pinned INTEGER NOT NULL DEFAULT 0,
            archived INTEGER NOT NULL DEFAULT 0,
            content_json TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_items_project ON items(project_id);
        CREATE INDEX IF NOT EXISTS idx_items_project_type ON items(project_id, item_type);
        CREATE INDEX IF NOT EXISTS idx_items_updated ON items(updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_items_archived ON items(archived);
        CREATE INDEX IF NOT EXISTS idx_items_pinned ON items(pinned);

        CREATE TABLE IF NOT EXISTS app_state (
            key TEXT PRIMARY KEY NOT NULL,
            value_json TEXT NOT NULL
        );

        PRAGMA user_version = 1;
        "#,
    )?;
    // v0.3 optional metadata. ALTER failures mean the column already exists.
    let _ = conn.execute("ALTER TABLE items ADD COLUMN quick_group TEXT", []);
    let _ = conn.execute("ALTER TABLE items ADD COLUMN quick_order INTEGER", []);
    let _ = conn.execute("ALTER TABLE items ADD COLUMN attachments_json TEXT NOT NULL DEFAULT '[]'", []);
    let _ = conn.execute("ALTER TABLE items ADD COLUMN history_json TEXT NOT NULL DEFAULT '[]'", []);
    // v0.4 project resume / "Where was I?" metadata. Nullable keeps old databases compatible.
    let _ = conn.execute("ALTER TABLE projects ADD COLUMN resume_json TEXT", []);
    Ok(())
}

fn key_file_path(app: &tauri::AppHandle) -> Result<PathBuf> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| StorageError::AppPath(e.to_string()))?;
    Ok(dir.join(KEY_FILE))
}

fn decode_key(encoded: &str) -> Result<[u8; 32]> {
    let bytes = URL_SAFE_NO_PAD
        .decode(encoded.as_bytes())
        .map_err(|_| StorageError::InvalidKey)?;
    bytes.try_into().map_err(|_| StorageError::InvalidKey)
}

/// Use a durable per-user key file as the primary source of truth.
///
/// Earlier builds could generate a key in Windows Credential Manager and then, if the
/// vault was temporarily unavailable on a later launch, silently generate a DIFFERENT
/// fallback key. That made credential decryption fail and could prevent the whole
/// workspace from loading. The key file is now authoritative and is always written.
/// The OS credential vault remains a best-effort backup/migration source.
fn read_key_file(app: &tauri::AppHandle) -> Result<Option<[u8; 32]>> {
    let path = key_file_path(app)?;
    if !path.exists() {
        return Ok(None);
    }
    let encoded = std::fs::read_to_string(&path)?;
    match decode_key(encoded.trim()) {
        Ok(key) => Ok(Some(key)),
        Err(_) => {
            // A damaged/stale key file must not prevent recovery from Windows
            // Credential Manager. Keep it aside for diagnostics and continue.
            let broken = path.with_extension("key.invalid");
            let _ = std::fs::rename(&path, broken);
            Ok(None)
        }
    }
}

fn read_keyring_key() -> Option<[u8; 32]> {
    let entry = Entry::new(KEYRING_SERVICE, KEYRING_ACCOUNT).ok()?;
    let encoded = entry.get_password().ok()?;
    decode_key(&encoded).ok()
}

fn persist_key(app: &tauri::AppHandle, key: &[u8; 32]) -> Result<()> {
    let path = key_file_path(app)?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let encoded = URL_SAFE_NO_PAD.encode(key);
    std::fs::write(&path, &encoded)?;
    if let Ok(entry) = Entry::new(KEYRING_SERVICE, KEYRING_ACCOUNT) {
        let _ = entry.set_password(&encoded);
    }
    Ok(())
}

fn candidate_keys(app: &tauri::AppHandle) -> Result<Vec<[u8; 32]>> {
    let mut keys: Vec<[u8; 32]> = Vec::new();
    if let Some(key) = read_key_file(app)? {
        keys.push(key);
    }
    if let Some(key) = read_keyring_key() {
        if !keys.iter().any(|k| k == &key) {
            keys.push(key);
        }
    }
    Ok(keys)
}

/// Return the stable encryption key for new writes.
/// Existing installs may have used Windows Credential Manager as the primary source,
/// while later builds introduced an app-data key file. If both exist but differ,
/// load_workspace resolves the key against the encrypted database and synchronizes
/// both stores. For a brand-new workspace, reuse any existing key or create one.
fn encryption_key(app: &tauri::AppHandle) -> Result<[u8; 32]> {
    if let Some(key) = candidate_keys(app)?.into_iter().next() {
        persist_key(app, &key)?;
        return Ok(key);
    }

    let mut key = [0_u8; 32];
    OsRng.fill_bytes(&mut key);
    persist_key(app, &key)?;
    Ok(key)
}

fn encrypt_secret(plaintext: &str, key: &[u8; 32]) -> Result<String> {
    if plaintext.is_empty() || plaintext.starts_with(ENC_PREFIX) {
        return Ok(plaintext.to_string());
    }

    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| StorageError::Encryption)?;
    let mut nonce_bytes = [0_u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);
    let encrypted = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|_| StorageError::Encryption)?;

    Ok(format!(
        "{}{}.{}",
        ENC_PREFIX,
        URL_SAFE_NO_PAD.encode(nonce_bytes),
        URL_SAFE_NO_PAD.encode(encrypted)
    ))
}

fn decrypt_secret(value: &str, key: &[u8; 32]) -> Result<String> {
    if !value.starts_with(ENC_PREFIX) {
        // Supports migration from early development builds. It will be encrypted on next save.
        return Ok(value.to_string());
    }

    let payload = &value[ENC_PREFIX.len()..];
    let (nonce_b64, cipher_b64) = payload.split_once('.').ok_or(StorageError::Encryption)?;
    let nonce_bytes = URL_SAFE_NO_PAD
        .decode(nonce_b64.as_bytes())
        .map_err(|_| StorageError::Encryption)?;
    if nonce_bytes.len() != 12 {
        return Err(StorageError::Encryption);
    }
    let ciphertext = URL_SAFE_NO_PAD
        .decode(cipher_b64.as_bytes())
        .map_err(|_| StorageError::Encryption)?;

    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| StorageError::Encryption)?;
    let plaintext = cipher
        .decrypt(Nonce::from_slice(&nonce_bytes), ciphertext.as_ref())
        .map_err(|_| StorageError::Encryption)?;
    String::from_utf8(plaintext).map_err(|_| StorageError::Encryption)
}


fn resolve_key_for_encrypted_value(app: &tauri::AppHandle, value: &str) -> Result<[u8; 32]> {
    let candidates = candidate_keys(app)?;
    if !value.starts_with(ENC_PREFIX) {
        return encryption_key(app);
    }

    for key in candidates {
        if decrypt_secret(value, &key).is_ok() {
            // Heal older installations: once the correct key is identified, make it
            // authoritative in both the app-data key file and the OS credential vault.
            persist_key(app, &key)?;
            return Ok(key);
        }
    }

    Err(StorageError::Encryption)
}

fn secure_content_for_storage(item: &Item, key: &[u8; 32]) -> Result<Value> {
    let mut content = item.content.clone();
    if item.item_type == "credential" {
        if let Some(password) = content.get("password").and_then(Value::as_str) {
            content["password"] = Value::String(encrypt_secret(password, key)?);
        }
    }
    Ok(content)
}

fn insert_project(tx: &Transaction<'_>, project: &Project) -> Result<()> {
    tx.execute(
        r#"INSERT INTO projects
           (id, name, description, color, stack_json, default_environment, context_json, resume_json, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)"#,
        params![
            project.id,
            project.name,
            project.description,
            project.color,
            serde_json::to_string(&project.stack)?,
            project.default_environment,
            serde_json::to_string(&project.context)?,
            project.resume.as_ref().map(serde_json::to_string).transpose()?,
            project.created_at,
            project.updated_at,
        ],
    )?;
    Ok(())
}

fn insert_item(tx: &Transaction<'_>, item: &Item, key: &[u8; 32]) -> Result<()> {
    let content = secure_content_for_storage(item, key)?;
    tx.execute(
        r#"INSERT INTO items
           (id, project_id, item_type, title, environment, tags_json, pinned, archived, quick_group, quick_order, attachments_json, history_json, content_json, created_at, updated_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)"#,
        params![
            item.id,
            item.project_id,
            item.item_type,
            item.title,
            item.environment,
            serde_json::to_string(&item.tags)?,
            item.pinned as i64,
            item.archived as i64,
            item.quick_group,
            item.quick_order,
            serde_json::to_string(&item.attachments)?,
            serde_json::to_string(&item.history)?,
            serde_json::to_string(&content)?,
            item.created_at,
            item.updated_at,
        ],
    )?;
    Ok(())
}

fn backup_workspace(app: &tauri::AppHandle, conn: &Connection) -> Result<()> {
    use std::time::{SystemTime, UNIX_EPOCH};
    let data_dir = app.path().app_data_dir().map_err(|e| StorageError::AppPath(e.to_string()))?;
    let backup_dir = data_dir.join("backups");
    std::fs::create_dir_all(&backup_dir)?;
    let now = SystemTime::now().duration_since(UNIX_EPOCH).map_err(|e| StorageError::AppPath(e.to_string()))?.as_secs();
    let day = now / 86_400;
    let backup = backup_dir.join(format!("stacknote-day-{}.sqlite3", day));
    if !backup.exists() {
        let _ = conn.execute_batch("PRAGMA wal_checkpoint(FULL);");
        std::fs::copy(db_path(app)?, &backup)?;
        let mut entries: Vec<_> = std::fs::read_dir(&backup_dir)?.filter_map(|e| e.ok()).filter(|e| e.path().extension().and_then(|x| x.to_str()) == Some("sqlite3")).collect();
        entries.sort_by_key(|e| e.metadata().and_then(|m| m.modified()).ok());
        if entries.len() > 15 {
            let remove_count = entries.len() - 15;
            for entry in entries.into_iter().take(remove_count) { let _ = std::fs::remove_file(entry.path()); }
        }
    }
    Ok(())
}

pub fn save_workspace(app: &tauri::AppHandle, workspace: &Workspace) -> Result<()> {
    let key = encryption_key(app)?;
    let mut conn = open(app)?;
    backup_workspace(app, &conn)?;
    let tx = conn.transaction()?;

    // Workspace sizes are intentionally small. A single atomic replace avoids partial state
    // and keeps the React domain model decoupled from SQLite implementation details.
    tx.execute("DELETE FROM items", [])?;
    tx.execute("DELETE FROM projects", [])?;

    for project in &workspace.projects {
        insert_project(&tx, project)?;
    }
    for item in &workspace.items {
        insert_item(&tx, item, &key)?;
    }

    tx.execute(
        "INSERT INTO app_state(key, value_json) VALUES('settings', ?1)\n         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json",
        [serde_json::to_string(&workspace.settings)?],
    )?;

    tx.commit()?;
    Ok(())
}

pub fn load_workspace(app: &tauri::AppHandle) -> Result<Option<Workspace>> {
    let conn = open(app)?;
    let project_count: i64 = conn.query_row("SELECT COUNT(*) FROM projects", [], |row| row.get(0))?;
    let item_count: i64 = conn.query_row("SELECT COUNT(*) FROM items", [], |row| row.get(0))?;
    let settings_json: Option<String> = conn
        .query_row(
            "SELECT value_json FROM app_state WHERE key='settings'",
            [],
            |row| row.get(0),
        )
        .optional()?;

    if project_count == 0 && item_count == 0 && settings_json.is_none() {
        return Ok(None);
    }

    let mut project_stmt = conn.prepare(
        "SELECT id, name, description, color, stack_json, default_environment, context_json, resume_json, created_at, updated_at\n         FROM projects ORDER BY created_at ASC",
    )?;
    // Read by column NAME rather than numeric position. Older Stacknote versions
    // appended migration columns in a different physical SQLite order, so positional
    // reads can accidentally interpret created_at as quick_order, etc.
    let project_rows = project_stmt.query_map([], |row| {
        Ok((
            row.get::<_, String>("id")?,
            row.get::<_, String>("name")?,
            row.get::<_, String>("description")?,
            row.get::<_, String>("color")?,
            row.get::<_, String>("stack_json")?,
            row.get::<_, Option<String>>("default_environment")?,
            row.get::<_, String>("context_json")?,
            row.get::<_, Option<String>>("resume_json")?,
            row.get::<_, String>("created_at")?,
            row.get::<_, String>("updated_at")?,
        ))
    })?;

    let mut projects = Vec::new();
    for row in project_rows {
        let (id, name, description, color, stack_json, default_environment, context_json, resume_json, created_at, updated_at) = row?;
        projects.push(Project {
            id,
            name,
            description,
            color,
            stack: serde_json::from_str(&stack_json)?,
            default_environment,
            context: serde_json::from_str(&context_json)?,
            resume: match resume_json { Some(raw) => Some(serde_json::from_str(&raw)?), None => None },
            created_at,
            updated_at,
        });
    }

    let mut item_stmt = conn.prepare(
        "SELECT id, project_id, item_type, title, environment, tags_json, pinned, archived, quick_group, quick_order, attachments_json, history_json, content_json, created_at, updated_at\n         FROM items ORDER BY updated_at DESC",
    )?;
    let item_rows = item_stmt.query_map([], |row| {
        Ok((
            row.get::<_, String>("id")?,
            row.get::<_, Option<String>>("project_id")?,
            row.get::<_, String>("item_type")?,
            row.get::<_, String>("title")?,
            row.get::<_, Option<String>>("environment")?,
            row.get::<_, String>("tags_json")?,
            row.get::<_, i64>("pinned")?,
            row.get::<_, i64>("archived")?,
            row.get::<_, Option<String>>("quick_group")?,
            row.get::<_, Option<i64>>("quick_order")?,
            row.get::<_, String>("attachments_json")?,
            row.get::<_, String>("history_json")?,
            row.get::<_, String>("content_json")?,
            row.get::<_, String>("created_at")?,
            row.get::<_, String>("updated_at")?,
        ))
    })?;

    let mut items = Vec::new();
    // Resolve the encryption key lazily from the first encrypted credential. This
    // allows automatic recovery from older builds where the key file and Windows
    // Credential Manager could contain different keys.
    let mut resolved_key: Option<[u8; 32]> = None;
    for row in item_rows {
        let (id, project_id, item_type, title, environment, tags_json, pinned, archived, quick_group, quick_order, attachments_json, history_json, content_json, created_at, updated_at) = row?;
        let mut raw_content: Value = serde_json::from_str(&content_json)?;
        if item_type == "credential" {
            if let Some(password) = raw_content.get("password").and_then(Value::as_str) {
                if password.starts_with(ENC_PREFIX) {
                    let key = match resolved_key {
                        Some(key) => key,
                        None => {
                            let key = resolve_key_for_encrypted_value(app, password)?;
                            resolved_key = Some(key);
                            key
                        }
                    };
                    raw_content["password"] = Value::String(decrypt_secret(password, &key)?);
                }
            }
        }
        let content = raw_content;
        items.push(Item {
            id,
            project_id,
            item_type,
            title,
            environment,
            tags: serde_json::from_str(&tags_json)?,
            pinned: pinned != 0,
            archived: archived != 0,
            quick_group,
            quick_order,
            attachments: serde_json::from_str(&attachments_json).unwrap_or_else(|_| empty_json_array()),
            history: serde_json::from_str(&history_json).unwrap_or_else(|_| empty_json_array()),
            created_at,
            updated_at,
            content,
        });
    }

    let settings = match settings_json {
        Some(raw) => serde_json::from_str(&raw)?,
        None => Settings {
            theme: "dark".to_string(),
            default_environment: Some("PROD".to_string()),
            lock_credentials: true,
            auto_hide_passwords: true,
            sidebar_collapsed: false,
            scratchpad: String::new(),
        },
    };

    Ok(Some(Workspace {
        projects,
        items,
        settings,
    }))
}

pub fn backend_info(app: &tauri::AppHandle) -> Result<BackendInfo> {
    Ok(BackendInfo {
        mode: "native",
        database_path: db_path(app)?.display().to_string(),
        encryption: "AES-256-GCM; durable per-user key file with OS vault backup",
    })
}
