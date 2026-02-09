export default function DataTableComponent({ data }) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr>
          {Object.keys(data[0] || {}).map((h) => (
            <th key={h} style={{ borderBottom: "1px solid #ddd" }}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((r, i) => (
          <tr key={i}>
            {Object.values(r).map((v, j) => (
              <td key={j}>{v}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
