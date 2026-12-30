
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import Modal from "./Modal";
import PrimaryButton from "./PrimaryButton";

const meta = {
  title: "SENTINEL/Modal",
  component: Modal,
  tags: ["autodocs"],
} satisfies Meta<typeof Modal>;

export default meta;

type Story = StoryObj<typeof meta>;

function ModalDemo() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <PrimaryButton
        label="Open Modal"
        onClick={() => setIsOpen(true)}
      />

      <Modal
        title="Alert Details"
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        Review alert information and investigation evidence.
      </Modal>
    </>
  );
}

export const Default: Story = {
  args: {
    title: "Alert Details",
    isOpen: true,
    onClose: () => {},
    children: "Review alert information and investigation evidence.",
  },
  render: () => <ModalDemo />,
};

export const Closed: Story = {
  args: {
    title: "Alert Details",
    isOpen: false,
    onClose: () => {},
    children: "Review alert information and investigation evidence.",
  },
};
