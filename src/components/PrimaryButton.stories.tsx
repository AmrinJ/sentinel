
import type { Meta, StoryObj } from "@storybook/react-vite";
import PrimaryButton from "./PrimaryButton";

const meta = {
  title: "SENTINEL/PrimaryButton",
  component: PrimaryButton,
  tags: ["autodocs"],
} satisfies Meta<typeof PrimaryButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: "Investigate Alert",
    onClick: () => alert("Investigation started"),
  },
};

export const Disabled: Story = {
  args: {
    label: "Resolve Alert",
    disabled: true,
    onClick: () => alert("Alert resolved"),
  },
};
