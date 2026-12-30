
import { writeFileSync, mkdirSync } from "node:fs";

const severities = ["Critical", "High", "Medium", "Low"];
const statuses = ["Open", "Investigating", "Resolved"];
const analysts = ["Alex Morgan", "Sarah Chen", "James Wilson", "Priya Kumar"];

const templates = [
  {
    title: "Multiple Failed Login Attempts",
    category: "Authentication",
    source: "Firewall",
  },
  {
    title: "Suspicious Network Traffic",
    category: "Network",
    source: "Network IDS",
  },
  {
    title: "Unusual File Access",
    category: "Endpoint",
    source: "Endpoint",
  },
  {
    title: "Malware Detection",
    category: "Malware",
    source: "Antivirus",
  },
  {
    title: "Privilege Escalation Attempt",
    category: "Access Control",
    source: "SIEM",
  },
  {
    title: "Unusual Data Transfer",
    category: "Data Security",
    source: "DLP Monitor",
  },
  {
    title: "Suspicious PowerShell Activity",
    category: "Endpoint",
    source: "EDR",
  },
  {
    title: "Potential Phishing Email",
    category: "Email Security",
    source: "Email Gateway",
  },
];

const alerts = [];

for (let i = 1; i <= 500; i++) {
  const template = templates[(i - 1) % templates.length];
  const severity = severities[i % severities.length];
  const status = statuses[i % statuses.length];

  const day = 18 + (i % 7);
  const hour = 8 + (i % 12);
  const minute = i % 60;

  const timestamp = new Date(
    Date.UTC(2026, 11, day, hour, minute)
  ).toISOString();

  alerts.push({
    id: `ALT-${String(i).padStart(3, "0")}`,
    title: template.title,
    category: template.category,
    description: `${template.title} detected by ${template.source}. Requires analyst review.`,
    severity,
    source: template.source,
    status,
    assignedTo:
      status === "Open"
        ? "Unassigned"
        : analysts[i % analysts.length],
    hostname: `WORKSTATION-${String((i % 50) + 1).padStart(3, "0")}`,
    sourceIp: `192.0.2.${(i % 254) + 1}`,
    destinationIp: `198.51.100.${(i % 254) + 1}`,
    timestamp,
  });
}

mkdirSync("src/data", { recursive: true });

writeFileSync(
  "src/data/alerts.json",
  JSON.stringify(alerts, null, 2)
);

console.log(`Successfully generated ${alerts.length} synthetic alerts.`);
