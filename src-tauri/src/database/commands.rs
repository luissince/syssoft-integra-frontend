// src/commands/commands.rs
// ==============================================================================
// FINANZA PRO - TAURI V2 RUST COMMAND HANDLERS TEMPLATE
// ==============================================================================
// Este archivo contiene la plantilla de handlers de comandos #[tauri::command]
// que espera el cliente frontend en SQLiteProvider y sync.ts.
//
// Puedes copiar estas funciones directamente en tu `src-tauri/src/commands.rs`
// y registrarlas en `tauri::Builder::default().invoke_handler(...)`.
// ==============================================================================

use base64::{engine::general_purpose::STANDARD, Engine};
use rusqlite::{
    params, params_from_iter,
    types::{Value as SqlValue, ValueRef},
};
use serde_json::Value as JsonValue;
use tauri::command;
use tauri::State;

use crate::database::state::AppState;
use crate::utils::{is_valid_identifier, json_to_sql};

#[command]
pub async fn sqlite_get_all(
    state: State<'_, AppState>,
    table: String,
) -> Result<Vec<JsonValue>, String> {
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    println!("[Tauri IPC] sqlite_get_all for table: {}", table);

    if !is_valid_identifier(&table) {
        return Err("Invalid table name".into());
    }

    let sql = format!("SELECT * FROM \"{}\"", table);

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;

    let columns: Vec<String> = stmt.column_names().map(|name| name.to_string()).collect();

    let rows = stmt
        .query_map([], |row| {
            let mut object = serde_json::Map::new();

            for (index, column) in columns.iter().enumerate() {
                let value: rusqlite::types::Value = row.get(index)?;

                let json_value = match value {
                    rusqlite::types::Value::Null => JsonValue::Null,
                    rusqlite::types::Value::Integer(v) => JsonValue::from(v),
                    rusqlite::types::Value::Real(v) => JsonValue::from(v),
                    rusqlite::types::Value::Text(v) => JsonValue::from(v),
                    rusqlite::types::Value::Blob(v) => {
                        JsonValue::Array(v.into_iter().map(JsonValue::from).collect())
                    }
                };

                object.insert(column.clone(), json_value);
            }

            Ok(JsonValue::Object(object))
        })
        .map_err(|e| e.to_string())?;

    let mut result = Vec::new();

    for row in rows {
        result.push(row.map_err(|e| e.to_string())?);
    }

    println!("[LIST]: {:?}", result);

    Ok(result)
}

#[command]
pub async fn sqlite_get_by_id(
    state: State<'_, AppState>,
    table: String,
    id: String,
) -> Result<Option<JsonValue>, String> {
    println!(
        "[Tauri IPC] sqlite_get_by_id for table: {}, id: {}",
        table, id
    );

    // Validar nombre de tabla
    if !is_valid_identifier(&table) {
        return Err("Invalid table name".to_string());
    }

    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // Obtener la clave primaria de la tabla
    let primary_key: String = conn
        .query_row(
            "SELECT name
             FROM pragma_table_info(?1)
             WHERE pk > 0
             ORDER BY pk
             LIMIT 1",
            [&table],
            |row| row.get(0),
        )
        .map_err(|e| format!("Could not find primary key: {}", e))?;

    let sql = format!(
        "SELECT * FROM \"{}\" WHERE \"{}\" = ?1 LIMIT 1",
        table, primary_key
    );

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;

    let column_names: Vec<String> = stmt.column_names().into_iter().map(String::from).collect();

    let mut rows = stmt.query(params![id]).map_err(|e| e.to_string())?;

    match rows.next().map_err(|e| e.to_string())? {
        Some(row) => {
            let mut item = serde_json::Map::new();

            for (index, column) in column_names.iter().enumerate() {
                let value = match row.get_ref(index).map_err(|e| e.to_string())? {
                    rusqlite::types::ValueRef::Null => JsonValue::Null,
                    rusqlite::types::ValueRef::Integer(v) => JsonValue::Number(v.into()),
                    rusqlite::types::ValueRef::Real(v) => serde_json::Number::from_f64(v)
                        .map(JsonValue::Number)
                        .unwrap_or(JsonValue::Null),
                    rusqlite::types::ValueRef::Text(v) => {
                        JsonValue::String(String::from_utf8_lossy(v).to_string())
                    }
                    rusqlite::types::ValueRef::Blob(v) => JsonValue::String(
                        base64::Engine::encode(&base64::engine::general_purpose::STANDARD, v),
                    ),
                };

                item.insert(column.clone(), value);
            }

            Ok(Some(JsonValue::Object(item)))
        }
        None => Ok(None),
    }
}

#[command]
pub async fn sqlite_get_first(
    state: State<'_, AppState>,
    table: String,
) -> Result<Option<JsonValue>, String> {
    println!("[Tauri IPC] sqlite_get_first for table: {}", table);

    let conn = state.db.lock().map_err(|e| e.to_string())?;

    if !is_valid_identifier(&table) {
        return Err("Invalid table name".into());
    }

    let sql = format!("SELECT * FROM \"{}\" LIMIT 1", table);

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;

    let columns: Vec<String> = stmt.column_names().map(String::from).collect();

    let mut rows = stmt.query([]).map_err(|e| e.to_string())?;

    match rows.next().map_err(|e| e.to_string())? {
        Some(row) => {
            let mut object = serde_json::Map::new();

            for (index, column) in columns.iter().enumerate() {
                let value: rusqlite::types::Value = row.get(index).map_err(|e| e.to_string())?;

                let json_value = match value {
                    rusqlite::types::Value::Null => JsonValue::Null,
                    rusqlite::types::Value::Integer(v) => v.into(),
                    rusqlite::types::Value::Real(v) => JsonValue::from(v),
                    rusqlite::types::Value::Text(v) => v.into(),
                    rusqlite::types::Value::Blob(v) => {
                        JsonValue::Array(v.into_iter().map(JsonValue::from).collect())
                    }
                };

                object.insert(column.clone(), json_value);
            }

            Ok(Some(JsonValue::Object(object)))
        }
        None => Ok(None),
    }
}

#[command]
pub async fn sqlite_insert(
    state: State<'_, AppState>,
    table: String,
    item: JsonValue,
) -> Result<String, String> {
    println!("[Tauri IPC] sqlite_insert into {}: {:?}", table, item);

    // 1. Validar nombre de tabla
    if !is_valid_identifier(&table) {
        return Err("Invalid table name".into());
    }

    // 2. Validar objeto JSON
    let object = item.as_object().ok_or("Item must be a JSON object")?;

    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 3. Obtener esquema de la tabla
    let mut stmt = conn
        .prepare(
            "SELECT name, type, pk
             FROM pragma_table_info(?1)
             ORDER BY cid",
        )
        .map_err(|e| e.to_string())?;

    let schema: Vec<(String, String, i32)> = stmt
        .query_map([&table], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    if schema.is_empty() {
        return Err(format!("Table '{}' does not exist", table));
    }

    // 4. Obtener columnas
    let columns: Vec<String> = schema.iter().map(|(name, _, _)| name.clone()).collect();

    // 5. Obtener claves primarias
    let mut primary_keys: Vec<(i32, String)> = schema
        .iter()
        .filter(|(_, _, pk)| *pk > 0)
        .map(|(name, _, pk)| (*pk, name.clone()))
        .collect();

    primary_keys.sort_by_key(|(pk, _)| *pk);

    let primary_keys: Vec<String> = primary_keys.into_iter().map(|(_, name)| name).collect();

    if primary_keys.is_empty() {
        return Err("Table has no primary key".into());
    }

    // 6. Validar columnas recibidas
    for column in object.keys() {
        if !columns.contains(column) {
            return Err(format!("Unknown column: {}", column));
        }
    }

    // 7. Detectar PK autogenerada
    let auto_generated_pk = primary_keys.len() == 1
        && schema.iter().any(|(name, data_type, pk)| {
            name == &primary_keys[0] && *pk == 1 && data_type.trim().eq_ignore_ascii_case("INTEGER")
        });

    // 8. Comprobar si se proporcionaron las PK
    let pk_is_provided = primary_keys.iter().all(|key| {
        object
            .get(key)
            .map(|value| !value.is_null())
            .unwrap_or(false)
    });

    if !pk_is_provided && !auto_generated_pk {
        let missing_keys: Vec<String> = primary_keys
            .iter()
            .filter(|key| {
                object
                    .get(*key)
                    .map(|value| value.is_null())
                    .unwrap_or(true)
            })
            .cloned()
            .collect();

        return Err(format!("Missing primary key: {}", missing_keys.join(", ")));
    }

    // 9. Construir campos
    let fields: Vec<String> = object
        .keys()
        .filter(|field| {
            !(auto_generated_pk && primary_keys.contains(*field) && object[*field].is_null())
        })
        .cloned()
        .collect();

    // 10. Escapar identificadores SQL
    let quote_identifier = |name: &str| format!("\"{}\"", name.replace('"', "\"\""));

    let quoted_table = quote_identifier(&table);

    let quoted_fields: Vec<String> = fields.iter().map(|field| quote_identifier(field)).collect();

    // 11. Construir INSERT
    let sql = if fields.is_empty() {
        format!("INSERT INTO {} DEFAULT VALUES", quoted_table)
    } else {
        let placeholders: Vec<String> = (1..=fields.len()).map(|i| format!("?{}", i)).collect();

        format!(
            "INSERT INTO {} ({})
             VALUES ({})",
            quoted_table,
            quoted_fields.join(", "),
            placeholders.join(", ")
        )
    };

    // 12. Convertir valores JSON a SQLite
    let values: Vec<SqlValue> = fields
        .iter()
        .map(|field| json_to_sql(&object[field]))
        .collect();

    println!("[QUERY]: {:?}", sql);

    // 13. Ejecutar INSERT
    conn.execute(&sql, params_from_iter(values.iter()))
        .map_err(|e| e.to_string())?;

    // 14. Obtener ID
    let id = if pk_is_provided {
        let value = &object[&primary_keys[0]];

        match value {
            JsonValue::String(s) => s.clone(),
            other => other.to_string(),
        }
    } else {
        conn.last_insert_rowid().to_string()
    };

    println!("[RESULT ID]: {}", id);

    Ok(id)
}

#[command]
pub async fn sqlite_upsert(
    state: State<'_, AppState>,
    table: String,
    item: JsonValue,
) -> Result<String, String> {
    println!();
    println!("[Tauri IPC] sqlite_upsert into {}: {:?}", table, item);

    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 1. Validate table name
    if !is_valid_identifier(&table) {
        return Err("Invalid table name".to_string());
    }

    // 2. Ensure item is a JSON object
    let object = item.as_object().ok_or("Item must be a JSON object")?;

    if object.is_empty() {
        return Err("Item cannot be empty".to_string());
    }

    // 3. Get table schema
    let mut stmt = conn
        .prepare(
            "SELECT name, type, pk
             FROM pragma_table_info(?1)
             ORDER BY cid",
        )
        .map_err(|e| e.to_string())?;

    let schema: Vec<(String, String, i32)> = stmt
        .query_map([&table], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    if schema.is_empty() {
        return Err(format!("Table '{}' does not exist", table));
    }

    // 4. Get columns
    let columns: Vec<String> = schema.iter().map(|(name, _, _)| name.clone()).collect();

    // 5. Get primary keys
    let primary_keys: Vec<String> = schema
        .iter()
        .filter(|(_, _, pk)| *pk > 0)
        .map(|(name, _, _)| name.clone())
        .collect();

    if primary_keys.is_empty() {
        return Err("Table has no primary key".to_string());
    }

    // 6. Validate JSON properties against table columns
    for column in object.keys() {
        if !columns.contains(column) {
            return Err(format!("Unknown column: {}", column));
        }
    }

    // 7. Detect auto-generated primary key
    //
    // SQLite automatically generates an ID for a single
    // INTEGER PRIMARY KEY, with or without AUTOINCREMENT.
    //
    // Composite primary keys are not auto-generated.

    let auto_generated_pk = if primary_keys.len() == 1 {
        let pk = &primary_keys[0];

        schema.iter().any(|(name, data_type, pk_order)| {
            name == pk && *pk_order == 1 && data_type.trim().eq_ignore_ascii_case("INTEGER")
        })
    } else {
        false
    };

    println!("[auto_generated_pk]: {}", auto_generated_pk);

    // 8. Check whether primary key was provided
    let pk_is_provided = primary_keys.iter().all(|key| {
        object
            .get(key)
            .map(|value| !value.is_null())
            .unwrap_or(false)
    });

    // If PK is missing, allow only an auto-generated INTEGER PK.
    if !pk_is_provided && !auto_generated_pk {
        let missing_keys: Vec<String> = primary_keys
            .iter()
            .filter(|key| {
                object
                    .get(*key)
                    .map(|value| value.is_null())
                    .unwrap_or(true)
            })
            .cloned()
            .collect();

        return Err(format!("Missing primary key: {}", missing_keys.join(", ")));
    }

    // 9. Build INSERT fields.
    //
    // If the auto-generated PK is missing or null,
    // exclude it so SQLite generates the ID.

    let fields: Vec<String> = object
        .keys()
        .filter(|field| {
            !(auto_generated_pk && primary_keys.contains(field) && object[*field].is_null())
        })
        .cloned()
        .collect();

    // Quote identifiers safely.
    let quote_identifier = |name: &str| format!("\"{}\"", name.replace('"', "\"\""));

    let quoted_table = quote_identifier(&table);

    let quoted_fields: Vec<String> = fields.iter().map(|field| quote_identifier(field)).collect();

    // 10. Build SQL
    let sql = if !pk_is_provided {
        // INSERT: SQLite generates the primary key.

        if fields.is_empty() {
            format!("INSERT INTO {} DEFAULT VALUES", quoted_table)
        } else {
            let placeholders: Vec<String> = (1..=fields.len()).map(|i| format!("?{}", i)).collect();

            format!(
                "INSERT INTO {} ({})
                 VALUES ({})",
                quoted_table,
                quoted_fields.join(", "),
                placeholders.join(", ")
            )
        }
    } else {
        // UPSERT: Primary key was provided.

        let placeholders: Vec<String> = (1..=fields.len()).map(|i| format!("?{}", i)).collect();

        let conflict_fields: Vec<String> = primary_keys
            .iter()
            .map(|key| quote_identifier(key))
            .collect();

        let update_fields: Vec<String> = fields
            .iter()
            .filter(|field| !primary_keys.contains(field))
            .map(|field| {
                let quoted = quote_identifier(field);

                format!("{0} = excluded.{0}", quoted)
            })
            .collect();

        let conflict_action = if update_fields.is_empty() {
            "DO NOTHING".to_string()
        } else {
            format!("DO UPDATE SET {}", update_fields.join(", "))
        };

        format!(
            "INSERT INTO {} ({})
             VALUES ({})
             ON CONFLICT ({}) {}",
            quoted_table,
            quoted_fields.join(", "),
            placeholders.join(", "),
            conflict_fields.join(", "),
            conflict_action
        )
    };

    // 11. Convert JSON values to SQLite values
    let values: Vec<SqlValue> = fields
        .iter()
        .map(|field| json_to_sql(&object[field]))
        .collect();

    println!("[QUERY]: {:?}", sql);

    // 12. Execute
    conn.execute(&sql, params_from_iter(values.iter()))
        .map_err(|e| e.to_string())?;

    // 13. Return primary key
    let id = if pk_is_provided {
        let value = &object[&primary_keys[0]];

        match value {
            JsonValue::String(s) => s.clone(),
            other => other.to_string(),
        }
    } else {
        // SQLite generated the ID.
        conn.last_insert_rowid().to_string()
    };

    println!("[RESULT ID]: {}", id);

    Ok(id)
}

#[command]
pub async fn sqlite_update(
    state: State<'_, AppState>,
    table: String,
    id: JsonValue,
    changes: JsonValue,
) -> Result<i64, String> {
    println!(
        "[Tauri IPC] sqlite_update in {} for id {:?}: {:?}",
        table, id, changes
    );

    // 1. Validar nombre de tabla
    if !is_valid_identifier(&table) {
        return Err("Invalid table name".into());
    }

    // 2. Validar cambios
    let object = changes.as_object().ok_or("Changes must be a JSON object")?;

    if object.is_empty() {
        return Err("Changes cannot be empty".into());
    }

    // 3. Obtener conexión
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 4. Obtener esquema de la tabla
    let mut stmt = conn
        .prepare(
            "SELECT name, pk
             FROM pragma_table_info(?1)
             ORDER BY cid",
        )
        .map_err(|e| e.to_string())?;

    let schema: Vec<(String, i32)> = stmt
        .query_map([&table], |row| Ok((row.get(0)?, row.get(1)?)))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    if schema.is_empty() {
        return Err(format!("Table '{}' does not exist", table));
    }

    let columns: Vec<String> = schema.iter().map(|(name, _)| name.clone()).collect();

    // 5. Obtener claves primarias
    let mut primary_keys: Vec<(i32, String)> = schema
        .iter()
        .filter(|(_, pk)| *pk > 0)
        .map(|(name, pk)| (*pk, name.clone()))
        .collect();

    primary_keys.sort_by_key(|(pk, _)| *pk);

    let primary_keys: Vec<String> = primary_keys.into_iter().map(|(_, name)| name).collect();

    if primary_keys.is_empty() {
        return Err("Table has no primary key".into());
    }

    // 6. Validar columnas recibidas
    for column in object.keys() {
        if !columns.contains(column) {
            return Err(format!("Unknown column: {}", column));
        }

        if primary_keys.contains(column) {
            return Err(format!("Cannot update primary key column: {}", column));
        }
    }

    // 7. Preparar SET
    let fields: Vec<String> = object.keys().cloned().collect();

    let quote_identifier = |name: &str| format!("\"{}\"", name.replace('"', "\"\""));

    let set_clause: Vec<String> = fields
        .iter()
        .enumerate()
        .map(|(index, field)| format!("{} = ?{}", quote_identifier(field), index + 1))
        .collect();

    // 8. Preparar WHERE
    // Para una PK simple, id puede ser un valor:
    // { "id": "123" }
    //
    // Para una PK compuesta, id debe ser un objeto:
    // { "personId": "123", "accountId": "456" }

    let mut where_values: Vec<SqlValue> = Vec::new();
    let mut where_clause: Vec<String> = Vec::new();

    if primary_keys.len() == 1 {
        where_clause.push(format!(
            "{} = ?{}",
            quote_identifier(&primary_keys[0]),
            fields.len() + 1
        ));

        where_values.push(json_to_sql(&id));
    } else {
        let id_object = id
            .as_object()
            .ok_or("Composite primary key requires an object")?;

        for (index, key) in primary_keys.iter().enumerate() {
            let value = id_object
                .get(key)
                .ok_or_else(|| format!("Missing primary key: {}", key))?;

            where_clause.push(format!(
                "{} = ?{}",
                quote_identifier(key),
                fields.len() + index + 1
            ));

            where_values.push(json_to_sql(value));
        }
    }

    // 9. Construir SQL
    let sql = format!(
        "UPDATE {} SET {} WHERE {}",
        quote_identifier(&table),
        set_clause.join(", "),
        where_clause.join(" AND ")
    );

    // 10. Preparar valores
    let mut values: Vec<SqlValue> = fields
        .iter()
        .map(|field| json_to_sql(&object[field]))
        .collect();

    values.extend(where_values);

    println!("[QUERY]: {}", sql);

    // 11. Ejecutar UPDATE
    let affected = conn
        .execute(&sql, params_from_iter(values.iter()))
        .map_err(|e| e.to_string())?;

    println!("[AFFECTED ROWS]: {}", affected);

    Ok(affected as i64)
}

#[command]
pub async fn sqlite_delete(
    state: State<'_, AppState>,
    table: String,
    id: JsonValue,
) -> Result<i64, String> {
    println!("[Tauri IPC] sqlite_delete in {} for id {:?}", table, id);

    // 1. Validar nombre de tabla
    if !is_valid_identifier(&table) {
        return Err("Invalid table name".into());
    }

    // 2. Obtener conexión
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 3. Obtener esquema y claves primarias
    let mut stmt = conn
        .prepare(
            "SELECT name, pk
             FROM pragma_table_info(?1)
             ORDER BY cid",
        )
        .map_err(|e| e.to_string())?;

    let schema: Vec<(String, i32)> = stmt
        .query_map([&table], |row| Ok((row.get(0)?, row.get(1)?)))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    if schema.is_empty() {
        return Err(format!("Table '{}' does not exist", table));
    }

    // 4. Obtener claves primarias respetando su orden
    let mut primary_keys: Vec<(i32, String)> = schema
        .iter()
        .filter(|(_, pk)| *pk > 0)
        .map(|(name, pk)| (*pk, name.clone()))
        .collect();

    primary_keys.sort_by_key(|(pk, _)| *pk);

    let primary_keys: Vec<String> = primary_keys.into_iter().map(|(_, name)| name).collect();

    if primary_keys.is_empty() {
        return Err("Table has no primary key".into());
    }

    // 5. Construir WHERE
    let quote_identifier = |name: &str| format!("\"{}\"", name.replace('"', "\"\""));

    let mut where_clause = Vec::new();
    let mut values: Vec<SqlValue> = Vec::new();

    if primary_keys.len() == 1 {
        // PK simple: id = "person-123"
        where_clause.push(format!("{} = ?1", quote_identifier(&primary_keys[0])));

        values.push(json_to_sql(&id));
    } else {
        // PK compuesta:
        // id = { personId: "...", accountId: "..." }
        let id_object = id
            .as_object()
            .ok_or("Composite primary key requires an object")?;

        for (index, key) in primary_keys.iter().enumerate() {
            let value = id_object
                .get(key)
                .ok_or_else(|| format!("Missing primary key: {}", key))?;

            where_clause.push(format!("{} = ?{}", quote_identifier(key), index + 1));

            values.push(json_to_sql(value));
        }
    }

    // 6. Construir DELETE
    let sql = format!(
        "DELETE FROM {} WHERE {}",
        quote_identifier(&table),
        where_clause.join(" AND ")
    );

    println!("[QUERY]: {}", sql);

    // 7. Ejecutar DELETE
    let affected = conn
        .execute(&sql, params_from_iter(values.iter()))
        .map_err(|e| e.to_string())?;

    println!("[AFFECTED ROWS]: {}", affected);

    Ok(affected as i64)
}

#[command]
pub async fn sqlite_clear(state: State<'_, AppState>, table: String) -> Result<i64, String> {
    println!("[Tauri IPC] sqlite_clear table {}", table);

    // 1. Validar nombre de tabla
    if !is_valid_identifier(&table) {
        return Err("Invalid table name".into());
    }

    // 2. Obtener conexión
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 3. Verificar que la tabla exista
    let exists: bool = conn
        .query_row(
            "SELECT EXISTS(
                SELECT 1
                FROM sqlite_master
                WHERE type = 'table'
                AND name = ?1
            )",
            [&table],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    if !exists {
        return Err(format!("Table '{}' does not exist", table));
    }

    // 4. Ejecutar DELETE
    let sql = format!("DELETE FROM \"{}\"", table.replace('"', "\"\""));

    println!("[QUERY]: {}", sql);

    let affected = conn.execute(&sql, []).map_err(|e| e.to_string())?;

    println!("[AFFECTED ROWS]: {}", affected);

    Ok(affected as i64)
}

#[command]
pub async fn sqlite_bulk_insert(
    state: State<'_, AppState>,
    table: String,
    items: Vec<JsonValue>,
) -> Result<(), String> {
    println!(
        "[Tauri IPC] sqlite_bulk_insert into {} with {} items",
        table,
        items.len()
    );

    // 1. Validar nombre de tabla
    if !is_valid_identifier(&table) {
        return Err("Invalid table name".into());
    }

    // 2. Si no hay registros, no hay nada que insertar
    if items.is_empty() {
        return Ok(());
    }

    // 3. Obtener conexión
    let mut conn = state.db.lock().map_err(|e| e.to_string())?;

    // 4. Obtener esquema de la tabla
    let mut stmt = conn
        .prepare(
            "SELECT name, type, pk
             FROM pragma_table_info(?1)
             ORDER BY cid",
        )
        .map_err(|e| e.to_string())?;

    let schema: Vec<(String, String, i32)> = stmt
        .query_map([&table], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    drop(stmt);

    if schema.is_empty() {
        return Err(format!("Table '{}' does not exist", table));
    }

    // 5. Obtener columnas
    let columns: Vec<String> = schema.iter().map(|(name, _, _)| name.clone()).collect();

    // 6. Obtener claves primarias respetando su orden
    let mut primary_keys: Vec<(i32, String)> = schema
        .iter()
        .filter(|(_, _, pk)| *pk > 0)
        .map(|(name, _, pk)| (*pk, name.clone()))
        .collect();

    primary_keys.sort_by_key(|(pk, _)| *pk);

    let primary_keys: Vec<String> = primary_keys.into_iter().map(|(_, name)| name).collect();

    if primary_keys.is_empty() {
        return Err("Table has no primary key".into());
    }

    // 7. Detectar INTEGER PRIMARY KEY autogenerada
    let auto_generated_pk = primary_keys.len() == 1
        && schema.iter().any(|(name, data_type, pk)| {
            name == &primary_keys[0] && *pk == 1 && data_type.trim().eq_ignore_ascii_case("INTEGER")
        });

    // 8. Preparar identificadores SQL
    let quote_identifier = |name: &str| format!("\"{}\"", name.replace('"', "\"\""));

    let quoted_table = quote_identifier(&table);

    // 9. Iniciar transacción
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    // 10. Insertar registros
    for (index, item) in items.iter().enumerate() {
        let object = item
            .as_object()
            .ok_or_else(|| format!("Item at index {} must be a JSON object", index))?;

        // Validar columnas
        for column in object.keys() {
            if !columns.contains(column) {
                return Err(format!(
                    "Unknown column '{}' at item index {}",
                    column, index
                ));
            }
        }

        // Validar claves primarias
        let pk_is_provided = primary_keys.iter().all(|key| {
            object
                .get(key)
                .map(|value| !value.is_null())
                .unwrap_or(false)
        });

        if !pk_is_provided && !auto_generated_pk {
            let missing_keys: Vec<String> = primary_keys
                .iter()
                .filter(|key| {
                    object
                        .get(*key)
                        .map(|value| value.is_null())
                        .unwrap_or(true)
                })
                .cloned()
                .collect();

            return Err(format!(
                "Missing primary key [{}] at item index {}",
                missing_keys.join(", "),
                index
            ));
        }

        // Obtener campos que se insertarán
        let fields: Vec<String> = object
            .keys()
            .filter(|field| {
                !(auto_generated_pk && primary_keys.contains(*field) && object[*field].is_null())
            })
            .cloned()
            .collect();

        let sql = if fields.is_empty() {
            format!("INSERT INTO {} DEFAULT VALUES", quoted_table)
        } else {
            let quoted_fields: Vec<String> =
                fields.iter().map(|field| quote_identifier(field)).collect();

            let placeholders: Vec<String> = (1..=fields.len()).map(|i| format!("?{}", i)).collect();

            format!(
                "INSERT INTO {} ({})
                 VALUES ({})",
                quoted_table,
                quoted_fields.join(", "),
                placeholders.join(", ")
            )
        };

        // Convertir valores JSON a SQLite
        let values: Vec<SqlValue> = fields
            .iter()
            .map(|field| json_to_sql(&object[field]))
            .collect();

        println!("[QUERY {}]: {}", index, sql);

        // Ejecutar inserción
        tx.execute(&sql, params_from_iter(values.iter()))
            .map_err(|e| format!("Error inserting item at index {}: {}", index, e))?;
    }

    // 11. Confirmar transacción
    tx.commit().map_err(|e| e.to_string())?;

    println!("[SUCCESS] Inserted {} records into {}", items.len(), table);

    Ok(())
}

#[command]
pub async fn sqlite_execute_raw(
    state: State<'_, AppState>,
    sql: String,
    params: Vec<JsonValue>,
) -> Result<JsonValue, String> {
    println!("[Tauri IPC] Raw SQL: {} with params: {:?}", sql, params);

    // 1. Validar SQL
    if sql.trim().is_empty() {
        return Err("SQL statement cannot be empty".into());
    }

    // 2. Obtener conexión
    let conn = state.db.lock().map_err(|e| e.to_string())?;

    // 3. Convertir parámetros JSON a SQLite
    let values: Vec<SqlValue> = params.iter().map(json_to_sql).collect();

    // 4. Preparar sentencia
    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;

    println!("[QUERY]: {}", sql);

    // 5. Determinar si devuelve columnas
    if stmt.column_count() > 0 {
        let column_names: Vec<String> = stmt.column_names().map(|name| name.to_string()).collect();

        let mut query = stmt
            .query(params_from_iter(values.iter()))
            .map_err(|e| e.to_string())?;

        let mut rows: Vec<JsonValue> = Vec::new();

        while let Some(row) = query.next().map_err(|e| e.to_string())? {
            let mut object = serde_json::Map::new();

            for (index, column) in column_names.iter().enumerate() {
                let value = match row.get_ref(index).map_err(|e| e.to_string())? {
                    ValueRef::Null => JsonValue::Null,

                    ValueRef::Integer(value) => JsonValue::Number(value.into()),

                    ValueRef::Real(value) => {
                        serde_json::json!(value)
                    }

                    ValueRef::Text(value) => {
                        JsonValue::String(String::from_utf8_lossy(value).to_string())
                    }

                    ValueRef::Blob(value) => {
                        serde_json::json!({
                            "type": "blob",
                            "base64": STANDARD.encode(value)
                        })
                    }
                };

                object.insert(column.clone(), value);
            }

            rows.push(JsonValue::Object(object));
        }

        let rows_affected = rows.len();

        return Ok(serde_json::json!({
            "rows": rows,
            "rowsAffected": rows_affected
        }));
    }

    // 6. Ejecutar INSERT, UPDATE, DELETE, etc.
    let affected = stmt
        .execute(params_from_iter(values.iter()))
        .map_err(|e| e.to_string())?;

    println!("[AFFECTED ROWS]: {}", affected);

    Ok(serde_json::json!({
        "rowsAffected": affected
    }))
}
