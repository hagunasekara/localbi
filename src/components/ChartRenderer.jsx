import BarChartComponent from "./charts/BarChartComponent";
import LineChartComponent from "./charts/LineChartComponent";
import PieChartComponent from "./charts/PieChartComponent";
import DataTableComponent from "./charts/DataTableComponent";

export default function ChartRenderer({ type, ...props }) {
  switch (type) {
    case "bar":
      return <BarChartComponent {...props} />;
    case "line":
      return <LineChartComponent {...props} />;
    case "pie":
      return <PieChartComponent {...props} />;
    case "table":
      return <DataTableComponent {...props} />;
    default:
      return null;
  }
}
