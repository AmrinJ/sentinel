
interface AlertSummaryCardProps {
  title: string;
  count: number;
}

function AlertSummaryCard({ title, count }: AlertSummaryCardProps) {
  return (
    <div className="summary-card">
      <p>{title}</p>
      <h2>{count}</h2>
    </div>
  );
}

export default AlertSummaryCard;
