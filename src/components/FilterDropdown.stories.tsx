
import type { Meta, StoryObj } from "@storybook/react-vite";
import FilterDropdown from "./FilterDropdown";

const meta = {
  title: "SENTINEL/FilterDropdown",
  component: FilterDropdown,
  tags: ["autodocs"],
} satisfies Meta<typeof FilterDropdown>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SeverityFilter: Story = {
  args: {
    label: "Filter by severity",
    value: "All",
    options: ["All", "Critical", "High", "Medium", "Low"],
    onChange: (value) => console.log("Severity:", value),
  },
};

export const StatusFilter: Story = {
  args: {
    label: "Filter by status",
    value: "All",
    options: ["All", "Open", "Investigating", "Resolved", "Closed"],
    onChange: (value) => console.log("Status:", value),
  },
};
