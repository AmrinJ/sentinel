
import type { Meta, StoryObj } from "@storybook/react-vite";
import EmptyState from "./EmptyState";

const meta = {
  title: "SENTINEL/EmptyState",
  component: EmptyState,
  tags: ["autodocs"],
} satisfies Meta<typeof EmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoAlerts: Story = {
  args: {
    title: "No alerts found",
    message: "There are no alerts matching your current filters.",
  },
};

export const NoCases: Story = {
  args: {
    title: "No cases available",
    message: "Create a case to start an investigation.",
  },
};
