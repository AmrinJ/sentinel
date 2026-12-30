import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import AlertDetail from "./AlertDetail";
import * as alertService from "../services/alertService";
import * as caseService from "../services/caseService";

const sampleAlert = {
  id: "ALT-4921",
  title: "Suspicious PowerShell activity",
  category: "Endpoint execution",
  description:
    "Defender XDR flagged an unusual PowerShell process on FIN-WS-014 followed by an outbound connection.",
  severity: "Critical",
  source: "Defender XDR",
  status: "Open",
  assignedTo: "Maya Chen",
  hostname: "FIN-WS-014",
  sourceIp: "10.24.8.14",
  destinationIp: "198.51.100.27",
  timestamp: "2026-12-23T14:32:00.000Z",
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("AlertDetail Page", () => {
  it("renders alert overview, timeline, related events, triage actions, and notes", async () => {
    vi.spyOn(alertService, "getAlertById").mockResolvedValue(sampleAlert);
    vi.spyOn(caseService, "getCases").mockResolvedValue([
      {
        id: "CASE-0198",
        title: "ALT-4921: Finance workstation investigation",
        severity: "Critical",
        status: "Open",
        analyst: "Maya Chen",
        date: "2026-12-23",
      },
    ]);

    render(<AlertDetail alertId="ALT-4921" onBack={vi.fn()} />);

    expect(await screen.findByText("Suspicious PowerShell activity")).toBeTruthy();
    expect(screen.getByText("10.24.8.14")).toBeTruthy();
    expect(screen.getByText("198.51.100.27")).toBeTruthy();
    expect(screen.getByText("FIN-WS-014")).toBeTruthy();
    expect(screen.getByText("Evidence timeline")).toBeTruthy();
    expect(screen.getByText("Related events")).toBeTruthy();
    expect(screen.getByText("CASE-0198")).toBeTruthy();
  });

  it("supports status transitions, adding notes, and creating a linked case", async () => {
    vi.spyOn(alertService, "getAlertById").mockResolvedValue(sampleAlert);
    vi.spyOn(caseService, "getCases").mockResolvedValue([]);
    const statusSpy = vi
      .spyOn(alertService, "updateAlertStatus")
      .mockResolvedValue({ ...sampleAlert, status: "Investigating" });
    const createCaseSpy = vi.spyOn(caseService, "createCase").mockResolvedValue({
      id: "CASE-0201",
      title: "ALT-4921: Suspicious PowerShell activity",
      severity: "Critical",
      status: "Open",
      analyst: "Maya Chen",
      date: "2026-12-28",
    });

    render(<AlertDetail alertId="ALT-4921" onBack={vi.fn()} />);
    await screen.findByText("Suspicious PowerShell activity");

    // Investigate button
    fireEvent.click(screen.getByRole("button", { name: "Investigate" }));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith("ALT-4921", "Investigating");
    });

    // Add investigation note
    fireEvent.change(screen.getByPlaceholderText("Summarize findings or next steps..."), {
      target: { value: "Isolated host FIN-WS-014 for triage." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));
    expect(screen.getByText("Isolated host FIN-WS-014 for triage.")).toBeTruthy();
    expect(screen.getByText("2 entries")).toBeTruthy();

    // Create linked case
    fireEvent.click(screen.getByRole("button", { name: "Create Case" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Create case" }));

    await waitFor(() => {
      expect(createCaseSpy).toHaveBeenCalled();
    });
    expect(await screen.findByText("CASE-0201")).toBeTruthy();
  });

  it("navigates back to Alert Queue when breadcrumb is clicked", async () => {
    vi.spyOn(alertService, "getAlertById").mockResolvedValue(sampleAlert);
    vi.spyOn(caseService, "getCases").mockResolvedValue([]);
    const onBack = vi.fn();

    render(<AlertDetail alertId="ALT-4921" onBack={onBack} />);
    await screen.findByText("Suspicious PowerShell activity");

    fireEvent.click(screen.getByRole("button", { name: "Alert Queue" }));
    expect(onBack).toHaveBeenCalled();
  });
});
