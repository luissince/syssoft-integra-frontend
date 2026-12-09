use rusqlite::types::Value as SqlValue;
use serde_json::Value as JsonValue;

pub fn is_valid_identifier(value: &str) -> bool {
    let mut chars = value.chars();

    match chars.next() {
        Some(c) if c.is_ascii_alphabetic() || c == '_' => {}
        _ => return false,
    }

    chars.all(|c| c.is_ascii_alphanumeric() || c == '_')
}

pub fn json_to_sql(value: &JsonValue) -> SqlValue {
    match value {
        JsonValue::Null => SqlValue::Null,

        JsonValue::Bool(v) => SqlValue::Integer(*v as i64),

        JsonValue::Number(v) => {
            if let Some(n) = v.as_i64() {
                SqlValue::Integer(n)
            } else if let Some(n) = v.as_u64() {
                if n <= i64::MAX as u64 {
                    SqlValue::Integer(n as i64)
                } else {
                    SqlValue::Text(n.to_string())
                }
            } else {
                SqlValue::Real(v.as_f64().unwrap_or(0.0))
            }
        }

        JsonValue::String(v) => SqlValue::Text(v.clone()),

        // Arrays and objects are stored as JSON strings.
        JsonValue::Array(_) | JsonValue::Object(_) => {
            SqlValue::Text(value.to_string())
        }
    }
}