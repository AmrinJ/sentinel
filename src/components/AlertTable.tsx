
interface Alert {
  id: string;
  title: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  status: string;
  source: string;
}

interface AlertTableProps {
  alerts: Alert[];
  selectedAlerts: string[];
  onSelect: (id: string) => void;
}

function AlertTable({
  alerts,
  selectedAlerts,
  onSelect,
}: AlertTableProps) {
  return (
    <div className="alert-table-container">
      <table>
        <thead>
          <tr>
            <th scope="col">Select</th>
            <th scope="col">Alert ID</th>
            <th scope="col">Title</th>
            <th scope="col">Severity</th>
            <th scope="col">Status</th>
            <th scope="col">Source</th>
          </tr>
        </thead>

        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id}>
              <td>
                <input
                  type="checkbox"
                  aria-label={`Select ${alert.id}`}
                  checked={selectedAlerts.includes(alert.id)}
                  onChange={() => onSelect(alert.id)}
                />
              </td>
              <td>{alert.id}</td>
              <td>{alert.title}</td>
              <td>
                <span className={`severity ${alert.severity.toLowerCase()}`}>
                  {alert.severity}
                </span>
              </td>
              <td>{alert.status}</td>
              <td>{alert.source}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AlertTable;
