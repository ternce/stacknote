# Stacknote local backend — v0.5.0

Stacknote has no HTTP backend. React talks directly to the Rust/Tauri layer and SQLite.

## Persistence
- SQLite remains authoritative in desktop mode.
- Credentials are encrypted with AES-256-GCM before being stored.
- Attachments are stored under Stacknote app-data; SQLite stores metadata/path.
- Item version history is stored in `items.history_json`.
- Credential items are intentionally excluded from Version History so historical passwords are not duplicated as plaintext snapshots.

## Backups
Before the first workspace write of each UTC day, Stacknote checkpoints SQLite and copies the database into the app-data `backups` directory. Up to 15 daily `.sqlite3` backups are retained.

## Migration
Startup runs additive migrations. v0.5 adds:
```sql
ALTER TABLE items ADD COLUMN history_json TEXT NOT NULL DEFAULT '[]';
```
Older databases remain compatible.
