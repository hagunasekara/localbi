export function detectSchema(data, columns) {
  const schema = {
    fields: [],
  };

  for (const column of columns) {
    const fieldInfo = analyzeColumn(data, column);
    schema.fields.push(fieldInfo);
  }

  return schema;
}

function analyzeColumn(data, columnName) {
  const values = data
    .map((row) => row[columnName])
    .filter((v) => v !== null && v !== undefined && v !== "");

  if (values.length === 0) {
    return { name: columnName, type: "dimension", dataType: "string" };
  }

  if (isNumericColumn(values)) {
    return {
      name: columnName,
      type: "measure",
      dataType: "number",
      aggregations: ["sum", "avg", "min", "max", "count"],
    };
  }

  // Default to dimension
  const uniqueValues = new Set(values);
  return {
    name: columnName,
    type: "dimension",
    dataType: "string",
    cardinality: uniqueValues.size,
  };
}

function isNumericColumn(values) {
  const sample = values.slice(0, Math.min(100, values.length));
  const numericCount = sample.filter((v) => {
    if (typeof v === "number") return true;
    if (typeof v === "string") {
      const cleaned = v.replace(/[,$%]/g, "");
      return !isNaN(parseFloat(cleaned)) && isFinite(cleaned);
    }
    return false;
  }).length;

  return numericCount / sample.length > 0.8; // 80% threshold
}

function isDateColumn(values) {
  const sample = values.filter((v) => v !== null && v !== "").slice(0, 50);

  if (sample.length === 0) return false;

  const dateCount = sample.filter((v) => {
    if (v instanceof Date && !isNaN(v)) return true;
    if (typeof v !== "string") return false;
    return parseDateStrict(v) !== null;
  }).length;

  return dateCount / sample.length > 0.7;
}

function parseDateStrict(v) {
  v = v.trim();
  let y, m, d;

  if (/^\d{4}[-\/]\d{1,2}[-\/]\d{1,2}$/.test(v)) {
    const parts = v.split(/[-\/]/);
    [y, m, d] = parts;
  } else if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/.test(v)) {
    const parts = v.split(/[-\/]/);
    [m, d, y] = parts; // assume US-style M/D/YYYY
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
