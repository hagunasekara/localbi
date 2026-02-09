export function pivotData(data, dimension) {
  const map = {};

  data.forEach((row) => {
    if (!map[row[dimension]]) {
      map[row[dimension]] = { [dimension]: row[dimension] };
    }
    map[row[dimension]][row.legend] = row.value;
  });

  return Object.values(map);
}
