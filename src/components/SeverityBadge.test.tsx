
import { describe, it, expect } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import SeverityBadge from "./SeverityBadge";

afterEach(() => {
  cleanup();
});

describe("SeverityBadge Component", () => {
  it.each([
    "Critical",
    "High",
    "Medium",
    "Low",
  ] as const)("renders %s severity correctly", (severity) => {
    render(<SeverityBadge severity={severity} />);

    expect(screen.getByText(severity)).toBeTruthy();
  });

  it("applies the correct CSS class for Critical severity", () => {
    render(<SeverityBadge severity="Critical" />);

    const badge = screen.getByText("Critical");

    expect(badge.className).toBe("severity critical");
  });

  it("applies the correct CSS class for High severity", () => {
    render(<SeverityBadge severity="High" />);

    const badge = screen.getByText("High");

    expect(badge.className).toBe("severity high");
  });

  it("applies the correct CSS class for Medium severity", () => {
    render(<SeverityBadge severity="Medium" />);

    const badge = screen.getByText("Medium");

    expect(badge.className).toBe("severity medium");
  });

  it("applies the correct CSS class for Low severity", () => {
    render(<SeverityBadge severity="Low" />);

    const badge = screen.getByText("Low");

    expect(badge.className).toBe("severity low");
  });
});
