
interface AlertStatusBadgeProps {
  status: "Open" | "Investigating" | "Resolved" | "Closed";
}

function AlertStatusBadge({ status }: AlertStatusBadgeProps) {
  return (
    <span className={`status-badge ${status.toLowerCase()}`}>
      {status}
    </span>
  );
}

export default AlertStatusBadge;
