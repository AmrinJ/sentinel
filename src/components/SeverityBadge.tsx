
interface SeverityBadgeProps {
  severity: "Critical" | "High" | "Medium" | "Low";
}

function SeverityBadge({ severity }: SeverityBadgeProps) {
  return (
    <span className={`severity ${severity.toLowerCase()}`}>
      {severity}
    </span>
  );
}

export default SeverityBadge;
