
import type { Meta, StoryObj } from "@storybook/react-vite";
import PageHeader from "./PageHeader";

const meta = {
  title: "SENTINEL/PageHeader",
  component: PageHeader,
  tags: ["autodocs"],
} satisfies Meta<typeof PageHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AlertQueue: Story = {
  args: {
    title: "Security Alerts",
    description: "Monitor, investigate, and manage security alerts.",
  },
};

export const CaseManagement: Story = {
  args: {
    title: "Case Management",
    description: "Track investigations and manage security incidents.",
  },
};

