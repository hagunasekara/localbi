import {
  BarChart,
  Bar,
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

export default function BarChartComponent({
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
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey={dimensionField}
          label={{ value: xLabel, position: "insideBottom", offset: -5 }}
        />
        <YAxis label={{ value: yLabel, angle: -90, position: "insideLeft" }} />
        <Tooltip />
        <Legend />
        {legendField ? (
          legendValues.map((l) => (
            <Bar key={l} dataKey={l} fill={legendColors[l] || "#3b82f6"} />
          ))
        ) : (
          <Bar dataKey="value" fill="#3b82f6" />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}
