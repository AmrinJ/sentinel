
import type { Meta, StoryObj } from "@storybook/react-vite";
import ErrorMessage from "./ErrorMessage";

const meta = {
  title: "SENTINEL/ErrorMessage",
  component: ErrorMessage,
  tags: ["autodocs"],
} satisfies Meta<typeof ErrorMessage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    message: "Unable to load alerts. Please try again.",
    onRetry: () => alert("Retry clicked"),
  },
};

export const ServerError: Story = {
  args: {
    message: "Server connection failed. Check that the mock API is running.",
    onRetry: () => alert("Retry clicked"),
  },
};
