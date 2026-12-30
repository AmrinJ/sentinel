
interface EmptyStateProps {
  title?: string;
  message: string;
}

function EmptyState({
  title = "No alerts found",
  message,
}: EmptyStateProps) {
  return (
    <div className="empty-state" role="status">
      <div className="empty-state-icon" aria-hidden="true">
        !
      </div>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

export default EmptyState;
