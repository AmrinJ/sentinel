
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import SearchBar from "./SearchBar";

afterEach(() => {
  cleanup();
});

describe("SearchBar Component", () => {
  it("renders the search input", () => {
    render(<SearchBar value="" onChange={() => {}} />);

    expect(screen.getByRole("searchbox")).toBeTruthy();
  });

  it("displays the correct placeholder", () => {
    render(<SearchBar value="" onChange={() => {}} />);

    expect(
      screen.getByPlaceholderText("Search alerts by ID or keyword...")
    ).toBeTruthy();
  });

  it("has an accessible label", () => {
    render(<SearchBar value="" onChange={() => {}} />);

    expect(
      screen.getByRole("searchbox", {
        name: "Search security alerts",
      })
    ).toBeTruthy();
  });

  it("displays the supplied search value", () => {
    render(<SearchBar value="ALERT-001" onChange={() => {}} />);

    expect(screen.getByRole("searchbox").getAttribute("value")).toBe(
      "ALERT-001"
    );
  });

  it("calls onChange when the user types", () => {
    const handleChange = vi.fn();

    render(<SearchBar value="" onChange={handleChange} />);

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "ALERT-002" },
    });

    expect(handleChange).toHaveBeenCalledWith("ALERT-002");
  });
});
