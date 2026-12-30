
interface AlertCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

function AlertCheckbox({
  checked,
  onChange,
  label,
}: AlertCheckboxProps) {
  return (
    <label className="alert-checkbox">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export default AlertCheckbox;
