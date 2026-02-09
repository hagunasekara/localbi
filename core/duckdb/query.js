import { executeQuery } from "./connection.js";

const ALLOWED_KEYWORDS = [
  "SELECT",
  "FROM",
  "WHERE",
  "GROUP BY",
  "ORDER BY",
  "LIMIT",
  "JOIN",
  "INNER JOIN",
  "LEFT JOIN",
  "RIGHT JOIN",
  "AS",
  "AND",
  "OR",
  "NOT",
  "IN",
  "BETWEEN",
  "LIKE",
  "COUNT",
  "SUM",
  "AVG",
  "MIN",
  "MAX",
  "DISTINCT",
  "HAVING",
  "ASC",
  "DESC",
  "DATE_TRUNC",
  "EXTRACT",
  "CAST",
];

const BLOCKED_KEYWORDS = [
  "DROP",
  "DELETE",
  "UPDATE",
  "INSERT",
  "CREATE",
  "ALTER",
  "TRUNCATE",
  "REPLACE",
  "MERGE",
  "PRAGMA",
  "ATTACH",
  "DETACH",
  "VACUUM",
  "GRANT",
  "REVOKE",
];

export function validateSQL(sql) {
  const errors = [];
  const upperSQL = sql.toUpperCase().trim();

  // Must start with SELECT
  if (!upperSQL.startsWith("SELECT")) {
    errors.push("Query must start with SELECT");
  }

  // Check for blocked keywords
  for (const keyword of BLOCKED_KEYWORDS) {
    const regex = new RegExp(`\\b${keyword}\\b`, "i");
    if (regex.test(sql)) {
      errors.push(`Keyword '${keyword}' is not allowed`);
    }
  }

  // Check for semicolons (prevent multiple statements)
  const semicolonCount = (sql.match(/;/g) || []).length;
  if (semicolonCount > 1) {
    errors.push("Multiple statements not allowed");
  }

  // Check for comments (security)
  if (sql.includes("--") || sql.includes("/*")) {
    errors.push("Comments are not allowed in queries");
  }

  return {
    valid: errors.length === 0,
    errors: errors,
  };
}

export async function executeValidatedQuery(sql) {
  try {
    // Remove trailing semicolon if present
    const cleanSQL = sql.trim().replace(/;$/, "");

    // Validate
    const validation = validateSQL(cleanSQL);
    if (!validation.valid) {
      return {
        success: false,
        error: `Validation failed: ${validation.errors.join(", ")}`,
        errors: validation.errors,
      };
    }

    // Execute
    const startTime = Date.now();
    const results = await executeQuery(cleanSQL);
    const executionTime = Date.now() - startTime;

    return {
      success: true,
      data: results,
      rowCount: results.length,
      executionTime: executionTime,
    };
  } catch (error) {
    console.error("Query execution error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function getSuggestedQueries(tableName) {
  return [
    {
      name: "View all data",
      sql: `SELECT * FROM "${tableName}" LIMIT 100`,
    },
    {
      name: "Count rows",
      sql: `SELECT COUNT(*) as total_rows FROM "${tableName}"`,
    },
    {
      name: "Get column summary",
      sql: `SELECT * FROM "${tableName}" LIMIT 10`,
    },
  ];
}
