export function aggregateData(data, dimension, measure, agg, legend) {
  const map = {};

  data.forEach((row) => {
    const dimVal = row[dimension];
    const legVal = legend ? row[legend] : "__single__";
    const key = `${dimVal}__${legVal}`;

    if (!map[key]) {
      map[key] = {
        [dimension]: dimVal,
        legend: legVal,
        sum: 0,
        count: 0,
      };
    }

    map[key].sum += Number(row[measure] || 0);
    map[key].count += 1;
  });

  return Object.values(map).map((r) => ({
    [dimension]: r[dimension],
    legend: r.legend,
    value: agg === "avg" ? r.sum / r.count : agg === "count" ? r.count : r.sum,
  }));
}
