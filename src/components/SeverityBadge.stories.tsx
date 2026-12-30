
import type { Meta, StoryObj } from "@storybook/react-vite";
import SeverityBadge from "./SeverityBadge";

const meta = {
  title: "SENTINEL/SeverityBadge",
  component: SeverityBadge,
  tags: ["autodocs"],
} satisfies Meta<typeof SeverityBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Critical: Story = {
  args: {
    severity: "Critical",
  },
};

export const High: Story = {
  args: {
    severity: "High",
  },
};

export const Medium: Story = {
  args: {
    severity: "Medium",
  },
};

export const Low: Story = {
  args: {
    severity: "Low",
  },
};
