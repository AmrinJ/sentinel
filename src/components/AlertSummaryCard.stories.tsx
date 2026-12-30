
import type { Meta, StoryObj } from "@storybook/react-vite";
import AlertSummaryCard from "./AlertSummaryCard";

const meta = {
  title: "SENTINEL/AlertSummaryCard",
  component: AlertSummaryCard,
  tags: ["autodocs"],
} satisfies Meta<typeof AlertSummaryCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TotalAlerts: Story = {
  args: {
    title: "Total Alerts",
    count: 500,
  },
};

export const CriticalAlerts: Story = {
  args: {
    title: "Critical Alerts",
    count: 25,
  },
};

export const OpenAlerts: Story = {
  args: {
    title: "Open Alerts",
    count: 120,
  },
};
