import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

function pivotData(data, dimensionField, legendField) {
  const map = {};
  data.forEach((d) => {
    if (!map[d[dimensionField]]) {
      map[d[dimensionField]] = { [dimensionField]: d[dimensionField] };
    }
    map[d[dimensionField]][d[legendField]] = d.value;
  });
  return Object.values(map);
}

export default function LineChartComponent({
  data,
  dimensionField,
  legendField,
  legendColors,
  xLabel,
  yLabel,
}) {
  const legendValues = legendField
    ? [...new Set(data.map((d) => d[legendField]))]
    : [];

  const chartData = legendField
    ? pivotData(data, dimensionField, legendField)
    : data;

  return (
    <ResponsiveContainer width="100%" height={420}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey={dimensionField} />
        <YAxis />
        <Tooltip />
        <Legend />
        {legendField ? (
          legendValues.map((l) => (
            <Line
              key={l}
              dataKey={l}
              stroke={legendColors[l] || "#3b82f6"}
              strokeWidth={2}
            />
          ))
        ) : (
          <Line dataKey="value" stroke="#3b82f6" strokeWidth={2} />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}
