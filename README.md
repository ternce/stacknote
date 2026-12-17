# Stacknote v0.6.0 — Tactical UI

Local-first developer workspace built with React + Tauri + SQLite.

## v0.6.0

- New tactical / intelligence-console visual language inspired by OSIRIS: near-black graphite surfaces, mint/cyan system accent, tighter panel geometry, subtle grid/scanline texture, monospace system labels and restrained motion.
- Existing productivity/storage behavior from v0.5.0 is preserved.
- Release Windows executable now uses the Windows GUI subsystem, so opening `stacknote.exe` no longer spawns a separate console window.
- Reduced-motion OS preference is respected.

## Run

```bat
npm install
npm run desktop:dev
```

## Build Windows executable

```bat
npm run desktop:build
```

The release executable is generated under:

`src-tauri\\target\\release\\stacknote.exe`

Local data remains in the Tauri app-data directory (`app.stacknote.desktop`) and is not stored inside the project folder.

## v0.6.1 visual polish
- Rebalanced tactical UI toward OSIRIS-like black/navy/gold styling.
- Gold is now a sparse accent instead of a full-interface neon fill.
- Blue-gray borders and data surfaces improve hierarchy and reduce eye strain.
- Primary buttons use subtle outlined treatment; code remains cool blue for scanability.
- Existing persistence, history, backup, scratchpad, and Tauri behavior are unchanged.

## v0.7.0 — SSH Connections

Stacknote now has a dedicated **SSH Connections** screen.

1. Open or create a Credential.
2. Enable **Use this credential for SSH Connections**.
3. Set SSH port (default `22`).
4. Optional but recommended: provide an existing private-key path, or use **Generate key** from SSH Connections.
5. Click **Connect** to open Windows Terminal directly into `ssh user@host`.

### Passwordless login

Stacknote intentionally does not pass saved passwords on the process command line. For true one-click login, use SSH public-key authentication. **Generate key** creates a dedicated Ed25519 key under Stacknote app-data and shows the public key plus a one-time install command. Connect with the password once, run that install command on the server, then future **Connect** actions use the private key and require no password.

Windows OpenSSH (`ssh.exe` and `ssh-keygen.exe`) is required. Stacknote prefers Windows Terminal (`wt.exe`) and falls back to `cmd.exe` for SSH terminal launch.


## SSH Connections v0.7.1
- Password credentials can be upgraded with **Enable one-click SSH**.
- Stacknote generates an Ed25519 key, installs the public key using the saved password once, verifies key login, then stores the private key path in the credential.
- Favorites and recent SSH connections are shown on the SSH screen.
- The saved password is not passed on the ssh.exe command line.
