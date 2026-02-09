import { executeQuery } from "./connection.js";

export async function renameColumn(tableName, oldName, newName) {
  try {
    await executeQuery(
      `ALTER TABLE "${tableName}" RENAME COLUMN "${oldName}" TO "${newName}"`,
    );
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to rename column: ${error.message}`);
  }
}

export async function addCalculatedColumn(tableName, columnName, expression) {
  try {
    await executeQuery(
      `ALTER TABLE "${tableName}" ADD COLUMN "${columnName}" AS (${expression})`,
    );
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to add calculated column: ${error.message}`);
  }
}

export async function parseDateColumn(
  tableName,
  sourceColumn,
  newColumn,
  format = "YYYY-MM-DD",
) {
  try {
    await executeQuery(`
      ALTER TABLE "${tableName}" 
      ADD COLUMN "${newColumn}" DATE AS (CAST("${sourceColumn}" AS DATE))
    `);
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to parse date: ${error.message}`);
  }
}

export async function removeDuplicates(tableName, columns) {
  try {
    const tempTable = `${tableName}_dedup_${Date.now()}`;
    const columnList = columns.map((c) => `"${c}"`).join(", ");

    // Create temp table with unique rows
    await executeQuery(`
      CREATE TABLE "${tempTable}" AS 
      SELECT DISTINCT * FROM "${tableName}"
    `);

    // Drop original and rename temp
    await executeQuery(`DROP TABLE "${tableName}"`);
    await executeQuery(`ALTER TABLE "${tempTable}" RENAME TO "${tableName}"`);

    return { success: true };
  } catch (error) {
    throw new Error(`Failed to remove duplicates: ${error.message}`);
  }
}

export async function findReplace(tableName, column, findValue, replaceValue) {
  try {
    await executeQuery(`
      UPDATE "${tableName}" 
      SET "${column}" = '${replaceValue}' 
      WHERE "${column}" = '${findValue}'
    `);
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to find/replace: ${error.message}`);
  }
}

export async function fillNulls(tableName, column, fillStrategy = "mean") {
  try {
    let fillValue;

    if (fillStrategy === "mean") {
      const result = await executeQuery(
        `SELECT AVG("${column}") as value FROM "${tableName}"`,
      );
      fillValue = result[0].value;
    } else if (fillStrategy === "median") {
      const result = await executeQuery(
        `SELECT MEDIAN("${column}") as value FROM "${tableName}"`,
      );
      fillValue = result[0].value;
    } else if (fillStrategy === "zero") {
      fillValue = 0;
    } else {
      fillValue = fillStrategy; // Custom value
    }

    await executeQuery(`
      UPDATE "${tableName}" 
      SET "${column}" = ${fillValue} 
      WHERE "${column}" IS NULL
    `);

    return { success: true, fillValue };
  } catch (error) {
    throw new Error(`Failed to fill nulls: ${error.message}`);
  }
}

export async function splitColumn(tableName, column, delimiter, newColumns) {
  try {
    for (let i = 0; i < newColumns.length; i++) {
      await executeQuery(`
        ALTER TABLE "${tableName}" 
        ADD COLUMN "${newColumns[i]}" VARCHAR AS (
          SPLIT_PART("${column}", '${delimiter}', ${i + 1})
        )
      `);
    }
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to split column: ${error.message}`);
  }
}

export async function combineColumns(
  tableName,
  columns,
  newColumn,
  separator = " ",
) {
  try {
    const columnList = columns
      .map((c) => `COALESCE("${c}", '')`)
      .join(` || '${separator}' || `);
    await executeQuery(`
      ALTER TABLE "${tableName}" 
      ADD COLUMN "${newColumn}" VARCHAR AS (${columnList})
    `);
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to combine columns: ${error.message}`);
  }
}

export async function sortData(
  tableName,
  column,
  direction = "ASC",
  limit = 1000,
) {
  try {
    const data = await executeQuery(`
      SELECT * FROM "${tableName}" 
      ORDER BY "${column}" ${direction} 
      LIMIT ${limit}
    `);
    return { success: true, data };
  } catch (error) {
    throw new Error(`Failed to sort data: ${error.message}`);
  }
}

export async function filterData(tableName, filters, limit = 1000) {
  try {
    const whereClause = filters
      .map((f) => {
        if (f.operator === "equals") return `"${f.column}" = '${f.value}'`;
        if (f.operator === "contains")
          return `"${f.column}" LIKE '%${f.value}%'`;
        if (f.operator === "gt") return `"${f.column}" > ${f.value}`;
        if (f.operator === "lt") return `"${f.column}" < ${f.value}`;
        if (f.operator === "is_null") return `"${f.column}" IS NULL`;
        if (f.operator === "is_not_null") return `"${f.column}" IS NOT NULL`;
        return "";
      })
      .filter(Boolean)
      .join(" AND ");

    const data = await executeQuery(`
      SELECT * FROM "${tableName}" 
      ${whereClause ? `WHERE ${whereClause}` : ""}
      LIMIT ${limit}
    `);

    return { success: true, data };
  } catch (error) {
    throw new Error(`Failed to filter data: ${error.message}`);
  }
}

export async function refreshDataset(datasetId, csvPath) {
  try {
    // Get existing table name
    const metadata = await executeQuery(
      "SELECT table_name FROM _metadata_datasets WHERE id = ?",
      [datasetId],
    );

    if (!metadata || metadata.length === 0) {
      throw new Error("Dataset not found");
    }

    const tableName = metadata[0].table_name;

    // Drop existing table
    await executeQuery(`DROP TABLE "${tableName}"`);

    // Reimport (reuse import logic)
    const { importCSV } = await import("./importer.js");
    await importCSV(csvPath, tableName.replace("dataset_", ""));

    // Update metadata timestamp
    await executeQuery(
      "UPDATE _metadata_datasets SET created_at = CURRENT_TIMESTAMP WHERE id = ?",
      [datasetId],
    );

    return { success: true };
  } catch (error) {
    throw new Error(`Failed to refresh dataset: ${error.message}`);
  }
}
