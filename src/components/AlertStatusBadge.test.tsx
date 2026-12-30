
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import AlertStatusBadge from "./AlertStatusBadge";

afterEach(() => {
  cleanup();
});

describe("AlertStatusBadge Component", () => {
  it.each([
    "Open",
    "Investigating",
    "Resolved",
    "Closed",
  ] as const)("renders %s status correctly", (status) => {
    render(<AlertStatusBadge status={status} />);

    expect(screen.getByText(status)).toBeTruthy();
  });

  it.each([
    "Open",
    "Investigating",
    "Resolved",
    "Closed",
  ] as const)("applies the correct CSS class for %s status", (status) => {
    render(<AlertStatusBadge status={status} />);

    const badge = screen.getByText(status);

    expect(badge.className).toBe(
      `status-badge ${status.toLowerCase()}`
    );
  });
});
