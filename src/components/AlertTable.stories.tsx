
import type { Meta, StoryObj } from "@storybook/react-vite";
import AlertTable from "./AlertTable";

const meta = {
  title: "SENTINEL/AlertTable",
  component: AlertTable,
  tags: ["autodocs"],
} satisfies Meta<typeof AlertTable>;

export default meta;

type Story = StoryObj<typeof meta>;

const sampleAlerts = [
  {
    id: "ALT-001",
    title: "Suspicious Login Activity",
    severity: "Critical" as const,
    status: "Open",
    source: "Authentication",
  },
  {
    id: "ALT-002",
    title: "Unusual Network Traffic",
    severity: "High" as const,
    status: "Investigating",
    source: "Firewall",
  },
  {
    id: "ALT-003",
    title: "Multiple Failed Logins",
    severity: "Medium" as const,
    status: "Resolved",
    source: "Identity Provider",
  },
];

export const Default: Story = {
  args: {
    alerts: sampleAlerts,
    selectedAlerts: [],
    onSelect: (id) => console.log("Selected:", id),
  },
};

