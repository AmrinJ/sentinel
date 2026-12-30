
import type { Meta, StoryObj } from "@storybook/react-vite";
import SidebarNavigation from "./SidebarNavigation";

const meta = {
  title: "SENTINEL/SidebarNavigation",
  component: SidebarNavigation,
  tags: ["autodocs"],
} satisfies Meta<typeof SidebarNavigation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Dashboard: Story = {
  args: {
    activePage: "Dashboard",
    onNavigate: (page) => console.log("Navigate to:", page),
  },
};

export const AlertQueue: Story = {
  args: {
    activePage: "Alert Queue",
    onNavigate: (page) => console.log("Navigate to:", page),
  },
};
