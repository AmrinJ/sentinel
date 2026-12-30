
import type { Meta, StoryObj } from "@storybook/react-vite";
import AlertStatusBadge from "./AlertStatusBadge";

const meta = {
  title: "SENTINEL/AlertStatusBadge",
  component: AlertStatusBadge,
  tags: ["autodocs"],
} satisfies Meta<typeof AlertStatusBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
  args: {
    status: "Open",
  },
};

export const Investigating: Story = {
  args: {
    status: "Investigating",
  },
};

export const Resolved: Story = {
  args: {
    status: "Resolved",
  },
};

export const Closed: Story = {
  args: {
    status: "Closed",
  },
};
