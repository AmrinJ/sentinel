
import type { Meta, StoryObj } from "@storybook/react-vite";
import AlertCheckbox from "./AlertCheckbox";

const meta = {
  title: "SENTINEL/AlertCheckbox",
  component: AlertCheckbox,
  tags: ["autodocs"],
} satisfies Meta<typeof AlertCheckbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    checked: false,
    label: "Select ALT-001",
    onChange: (checked) => console.log("Selected:", checked),
  },
};

export const Selected: Story = {
  args: {
    checked: true,
    label: "Select ALT-002",
    onChange: (checked) => console.log("Selected:", checked),
  },
};
