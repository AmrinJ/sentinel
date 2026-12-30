
interface Case {
  id: string;
  title: string;
  severity: string;
  status: string;
  analyst: string;
  date: string;
}

const cases: Case[] = [
  {
    id: "CASE-001",
    title: "Suspicious PowerShell Activity",
    severity: "Critical",
    status: "Investigating",
    analyst: "John Smith",
    date: "2026-12-24",
  },
  {
    id: "CASE-002",
    title: "Multiple Failed Login Attempts",
    severity: "High",
    status: "Open",
    analyst: "Sarah Wilson",
    date: "2026-12-23",
  },
  {
    id: "CASE-003",
    title: "Unusual Network Traffic",
    severity: "Medium",
    status: "Resolved",
    analyst: "David Lee",
    date: "2026-12-22",
  },
];

function CaseManagement() {
  return (
    <div className="case-page">
      <h1>Case Management</h1>
      <p>Track and manage security investigations.</p>

      <div className="case-stats">
        <div className="case-card">
          <span>Total Cases</span>
          <h2>{cases.length}</h2>
        </div>
        <div className="case-card">
          <span>Investigating</span>
          <h2>1</h2>
        </div>
        <div className="case-card">
          <span>Open</span>
          <h2>1</h2>
        </div>
        <div className="case-card">
          <span>Resolved</span>
          <h2>1</h2>
        </div>
      </div>

      <div className="case-table-container">
        <h2>Security Cases</h2>
        <table className="case-table">
          <thead>
            <tr>
              <th>Case ID</th>
              <th>Title</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Assigned Analyst</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((item) => (
              <tr key={item.id}>
                <td>{item.id}</td>
                <td>{item.title}</td>
                <td>{item.severity}</td>
                <td>{item.status}</td>
                <td>{item.analyst}</td>
                <td>{item.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CaseManagement;
