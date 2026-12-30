
import type { Meta, StoryObj } from "@storybook/react-vite";
import SecondaryButton from "./SecondaryButton";

const meta = {
  title: "SENTINEL/SecondaryButton",
  component: SecondaryButton,
  tags: ["autodocs"],
} satisfies Meta<typeof SecondaryButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: "View Details",
    onClick: () => alert("Opening alert details"),
  },
};

export const Disabled: Story = {
  args: {
    label: "Cancel",
    disabled: true,
    onClick: () => alert("Cancelled"),
  },
};
