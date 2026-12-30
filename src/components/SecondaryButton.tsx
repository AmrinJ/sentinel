
interface SecondaryButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

function SecondaryButton({
  label,
  onClick,
  disabled = false,
}: SecondaryButtonProps) {
  return (
    <button
      className="secondary-button"
      type="button"
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}

export default SecondaryButton;
