import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function PieChartComponent({
  data,
  dimensionField,
  valueField,
  legendColors,
}) {
  return (
    <ResponsiveContainer width="100%" height={420}>
      <PieChart>
        <Pie
          data={data}
          dataKey={valueField}
          nameKey={dimensionField}
          outerRadius={150}
          label
        >
          {data.map((d, i) => (
            <Cell key={i} fill={legendColors[d[dimensionField]] || "#3b82f6"} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
