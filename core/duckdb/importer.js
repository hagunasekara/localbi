import Papa from "papaparse";
import fs from "fs";
import { executeQuery, executeQuerySingle } from "./connection.js";
import { detectSchema } from "../schema/detector.js";

export async function previewCSV(filePath, maxRows = 10) {
  return new Promise((resolve, reject) => {
    const fileContent = fs.readFileSync(filePath, "utf8");

    Papa.parse(fileContent, {
      header: true,
      preview: maxRows,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0) {
          reject(new Error(`CSV parse errors: ${results.errors[0].message}`));
          return;
        }

        const preview = {
          columns: results.meta.fields,
          rows: results.data,
          totalRows: results.data.length,
        };

        resolve(preview);
      },
      error: (error) => {
        reject(new Error(`Failed to parse CSV: ${error.message}`));
      },
    });
  });
}

export async function importCSV(filePath, datasetName) {
  try {
    console.log(`Starting import: ${datasetName}`);

    // Generate unique table name
    const tableName = `dataset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const datasetId = tableName;

    // Read and parse CSV
    const fileContent = fs.readFileSync(filePath, "utf8");
    const parseResult = await new Promise((resolve, reject) => {
      Papa.parse(fileContent, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        complete: resolve,
        error: reject,
      });
    });

    if (parseResult.errors.length > 0) {
      throw new Error(`CSV parsing failed: ${parseResult.errors[0].message}`);
    }

    const { data, meta } = parseResult;
    const columns = meta.fields;

    if (!columns || columns.length === 0) {
      throw new Error("No columns found in CSV");
    }

    if (data.length === 0) {
      throw new Error("CSV file is empty");
    }

    console.log(`Parsed ${data.length} rows, ${columns.length} columns`);

    // Detect schema (measures, dimensions, dates)
    const schema = detectSchema(data, columns);
    console.log(`Schema detected:`, schema);

    // Create table with inferred types
    const columnDefs = columns
      .map((col) => {
        const cleanCol = sanitizeColumnName(col);
        const fieldType = schema.fields.find((f) => f.name === col);

        let sqlType = "VARCHAR";
        if (fieldType) {
          if (fieldType.type === "measure") sqlType = "DOUBLE";
          else if (fieldType.type === "date") sqlType = "DATE";
        }

        return `"${cleanCol}" ${sqlType}`;
      })
      .join(", ");

    await executeQuery(`CREATE TABLE "${tableName}" (${columnDefs})`);
    console.log(`Table created: ${tableName}`);

    // Insert data in batches
    const batchSize = 1000;
    let insertedRows = 0;

    for (let i = 0; i < data.length; i += batchSize) {
      const batch = data.slice(i, i + batchSize);

      const placeholders = columns.map(() => "?").join(", ");
      const insertSQL = `INSERT INTO "${tableName}" VALUES (${placeholders})`;

      for (const row of batch) {
        const values = columns.map((col) => {
          const fieldType = schema.fields.find((f) => f.name === col);
          let val = row[col];

          if (val === null || val === undefined || val === "") {
            return null;
          }

          if (fieldType?.type === "date") {
            return normalizeDateToISO(val);
          }

          if (fieldType?.type === "measure") {
            return Number(val);
          }

          return val;
        });

        await executeQuery(insertSQL, values);
        insertedRows++;
      }

      console.log(`Inserted ${insertedRows}/${data.length} rows`);
    }

    // Save metadata
    const fileStats = fs.statSync(filePath);

    await executeQuery(
      `
      INSERT INTO _metadata_datasets (id, name, table_name, row_count, column_count, file_size_bytes)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
      [
        datasetId,
        datasetName,
        tableName,
        insertedRows,
        columns.length,
        fileStats.size,
      ],
    );

    console.log(`Import complete: ${insertedRows} rows`);

    return {
      id: datasetId,
      name: datasetName,
      tableName: tableName,
      rowCount: insertedRows,
      columnCount: columns.length,
      schema: schema,
    };
  } catch (error) {
    console.error("Import failed:", error);
    throw new Error(`Import failed: ${error.message}`);
  }
}

function sanitizeColumnName(name) {
  return name
    .replace(/[^a-zA-Z0-9_]/g, "_")
    .replace(/^[0-9]/, "_$&")
    .toLowerCase();
}

export async function getDatasetSchema(tableName) {
  try {
    const columns = await executeQuery(
      `
      SELECT 
        column_name,
        data_type
      FROM information_schema.columns
      WHERE table_name = ?
      ORDER BY ordinal_position
    `,
      [tableName],
    );

    return columns;
  } catch (error) {
    throw new Error(`Failed to get schema: ${error.message}`);
  }
}

function normalizeDateToISO(value) {
  // Handle JS Date objects
  if (value instanceof Date && !isNaN(value)) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // Handle string values
  if (typeof value === "string") {
    const v = value.trim();
    if (!v) return null;

    const d = parseDateStrict(v);
    if (d) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
  }

  // If not a date, return as-is
  return value;
}

function parseDateStrict(v) {
  v = v.trim();
  let y, m, d;

  // YYYY-MM-DD or YYYY/M/D
  if (/^\d{4}[-\/]\d{1,2}[-\/]\d{1,2}$/.test(v)) {
    [y, m, d] = v.split(/[-\/]/);
  }
  // M/D/YYYY or D/M/YYYY (US-style assumption)
  else if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/.test(v)) {
    const parts = v.split(/[-\/]/);
    [m, d, y] = parts;
  } else {
    return null;
  }

  y = +y;
  m = +m;
  d = +d;

  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
    ? date
    : null;
}
