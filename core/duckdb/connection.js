import duckdb from "duckdb";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db = null;
let connection = null;

const STORAGE_DIR = path.join(__dirname, "../../storage");
const DB_PATH = path.join(STORAGE_DIR, "analytics.duckdb");

export async function initDatabase() {
  return new Promise((resolve, reject) => {
    try {
      if (!fs.existsSync(STORAGE_DIR)) {
        fs.mkdirSync(STORAGE_DIR, { recursive: true });
        console.log("Created storage directory");
      }

      db = new duckdb.Database(DB_PATH, (err) => {
        if (err) {
          reject(new Error(`Failed to initialize DuckDB: ${err.message}`));
          return;
        }

        console.log(`DuckDB initialized at: ${DB_PATH}`);

        connection = db.connect();

        connection.all(
          `
          CREATE TABLE IF NOT EXISTS _metadata_datasets (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            table_name TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            row_count INTEGER,
            column_count INTEGER,
            file_size_bytes INTEGER
          )
        `,
          (err) => {
            if (err) {
              reject(
                new Error(`Failed to create metadata table: ${err.message}`),
              );
              return;
            }

            console.log("Metadata table ready");

            // Test query
            connection.all("SELECT 42 as test", (err, result) => {
              if (err) {
                reject(new Error(`Test query failed: ${err.message}`));
                return;
              }

              console.log("DuckDB test query successful:", result);
              resolve();
            });
          },
        );
      });
    } catch (error) {
      reject(error);
    }
  });
}

export function getConnection() {
  if (!connection) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return connection;
}

export function executeQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    const conn = getConnection();
    conn.all(sql, ...params, (err, result) => {
      if (err) {
        reject(err);
      } else {
        resolve(result);
      }
    });
  });
}

export function executeQuerySingle(sql, params = []) {
  return new Promise((resolve, reject) => {
    const conn = getConnection();
    conn.all(sql, ...params, (err, result) => {
      if (err) {
        reject(err);
      } else {
        resolve(result && result.length > 0 ? result[0] : null);
      }
    });
  });
}

export async function closeDatabase() {
  return new Promise((resolve) => {
    if (connection) {
      connection.close(() => {
        if (db) {
          db.close(() => {
            console.log("DuckDB connection closed");
            resolve();
          });
        } else {
          resolve();
        }
      });
    } else {
      resolve();
    }
  });
}
