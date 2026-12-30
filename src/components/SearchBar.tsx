
interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <input
      type="search"
      className="search-input"
      placeholder="Search alerts by ID or keyword..."
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label="Search security alerts"
    />
  );
}

export default SearchBar;
