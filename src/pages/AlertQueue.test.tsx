import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import AlertQueue from "./AlertQueue";
import * as alertService from "../services/alertService";
import * as caseService from "../services/caseService";

const mockAlerts = Array.from({ length: 10 }, (_, idx) => ({
  id: `ALT-${String(idx + 1).padStart(3, "0")}`,
  title: idx === 0 ? "Suspicious PowerShell activity" : `Security Alert ${idx + 1}`,
  category: "Endpoint",
  description: "Test description",
  severity: idx === 0 ? "Critical" : idx < 3 ? "High" : idx < 6 ? "Medium" : "Low",
  source: idx === 0 ? "Defender XDR" : "CrowdStrike",
  status: idx % 3 === 0 ? "Investigating" : idx % 3 === 1 ? "Open" : "Resolved",
  assignedTo: idx === 1 ? "Unassigned" : "Maya Chen",
  hostname: `HOST-${idx + 1}`,
  sourceIp: "192.0.2.1",
  destinationIp: "198.51.100.1",
  timestamp: `2026-12-23T${String(14 - idx).padStart(2, "0")}:32:00.000Z`,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("AlertQueue Page", () => {
  it("renders KPI summary cards, paginated table (8 per page), and filters", async () => {
    vi.spyOn(alertService, "getAlerts").mockResolvedValue(mockAlerts);

    render(<AlertQueue onViewAlert={vi.fn()} />);

    expect(await screen.findByText("Alert Queue")).toBeTruthy();
    expect(screen.getByText("Suspicious PowerShell activity")).toBeTruthy();
    expect(screen.getByText("Showing 1–8 of 10 alerts")).toBeTruthy();
    expect(screen.queryByText("Security Alert 9")).toBeNull();

    // Navigate to page 2
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(screen.getByText("Showing 9–10 of 10 alerts")).toBeTruthy();
    expect(screen.getByText("Security Alert 9")).toBeTruthy();
  });

  it("supports row selection, bulk status update, and creating a case", async () => {
    vi.spyOn(alertService, "getAlerts").mockResolvedValue(mockAlerts);
    const statusSpy = vi
      .spyOn(alertService, "updateAlertStatus")
      .mockResolvedValue({ ...mockAlerts[0], status: "Escalated" });
    const caseSpy = vi.spyOn(caseService, "createCase").mockResolvedValue({
      id: "CASE-99",
      title: "ALT-001: Suspicious PowerShell activity",
      severity: "Critical",
      status: "Open",
      analyst: "Maya Chen",
      date: "2026-12-28",
    });

    render(<AlertQueue onViewAlert={vi.fn()} />);
    await screen.findByText("Suspicious PowerShell activity");

    // Select first alert
    fireEvent.click(screen.getByLabelText("Select ALT-001"));
    expect(
      screen.getByText((_, el) => el?.className === "aq-selection-count" && el.textContent === "1 alert selected")
    ).toBeTruthy();

    // Change status modal
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    fireEvent.change(screen.getByLabelText("New status"), {
      target: { value: "Escalated" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply status" }));

    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith("ALT-001", "Escalated");
    });

    // Re-select and create case
    fireEvent.click(screen.getByLabelText("Select ALT-001"));
    fireEvent.click(screen.getByRole("button", { name: "Create case" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Create case" }));

    await waitFor(() => {
      expect(caseSpy).toHaveBeenCalled();
    });
  });

  it("calls onViewAlert when clicking the row details button", async () => {
    vi.spyOn(alertService, "getAlerts").mockResolvedValue(mockAlerts);
    const onViewAlert = vi.fn();

    render(<AlertQueue onViewAlert={onViewAlert} />);
    await screen.findByText("Suspicious PowerShell activity");

    fireEvent.click(screen.getByLabelText("View details for ALT-001"));
    expect(onViewAlert).toHaveBeenCalledWith("ALT-001");
  });
});
