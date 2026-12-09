
use rusqlite::Connection;

pub fn run_migrations(conn: &Connection) -> Result<(), String> {
    let version: i32 = conn
        .query_row("PRAGMA user_version", [], |row| row.get(0))
        .map_err(|e| e.to_string())?;

    if version < 1 {
        conn.execute_batch(
            "
            -- ==========================================================
            -- MI PUNTO POS - DISPOSITIVOS LOCALES
            -- ==========================================================

            CREATE TABLE IF NOT EXISTS tipo_dispositivo (
                id INTEGER PRIMARY KEY,
                nombre TEXT NOT NULL UNIQUE
            );

            INSERT OR IGNORE INTO tipo_dispositivo (id, nombre)
            VALUES
                (1, 'impresora'),
                (2, 'balanza');

            CREATE TABLE IF NOT EXISTS dispositivo (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                id_tipo_dispositivo INTEGER NOT NULL UNIQUE,
                nombre TEXT NOT NULL,
                configuracion TEXT NOT NULL,
                estado INTEGER NOT NULL DEFAULT 1,
                fecha TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                hora TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

                FOREIGN KEY (id_tipo_dispositivo)
                    REFERENCES tipo_dispositivo(id)
            );

            CREATE INDEX IF NOT EXISTS idx_dispositivo_tipo
            ON dispositivo(id_tipo_dispositivo);

            CREATE INDEX IF NOT EXISTS idx_dispositivo_estado
            ON dispositivo(estado);

            -- Evita que existan dos tipo de dispositivos 
            CREATE UNIQUE INDEX IF NOT EXISTS idx_dispositivo_tipo
            ON dispositivo(id_tipo_dispositivo);

            PRAGMA user_version = 1;
            ",
        )
        .map_err(|e| e.to_string())?;
    }

    Ok(())
}
