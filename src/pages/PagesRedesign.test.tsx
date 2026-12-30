import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Dashboard from "./Dashboard";
import CaseManagement from "./CaseManagement";
import Settings from "./Settings";
import * as alertService from "../services/alertService";
import * as caseService from "../services/caseService";

const sampleAlerts = [
  {
    id: "ALT-4921",
    title: "Suspicious PowerShell activity",
    category: "Endpoint",
    description: "PowerShell alert",
    severity: "Critical",
    source: "Defender XDR",
    status: "Investigating",
    assignedTo: "Maya Chen",
    hostname: "FIN-WS-014",
    sourceIp: "10.24.8.14",
    destinationIp: "198.51.100.27",
    timestamp: "2026-12-23T14:32:00.000Z",
  },
  {
    id: "ALT-4915",
    title: "Outbound traffic spike",
    category: "Network",
    description: "Traffic spike",
    severity: "High",
    source: "Palo Alto NGFW",
    status: "Open",
    assignedTo: "Unassigned",
    hostname: "FIN-WS-014",
    sourceIp: "10.24.8.14",
    destinationIp: "203.0.113.5",
    timestamp: "2026-12-23T14:08:00.000Z",
  },
  {
    id: "ALT-4899",
    title: "New endpoint registration",
    category: "Endpoint",
    description: "New host",
    severity: "Low",
    source: "CrowdStrike",
    status: "Resolved",
    assignedTo: "Nora Ellis",
    hostname: "WS-009",
    sourceIp: "10.24.8.90",
    destinationIp: "198.51.100.1",
    timestamp: "2026-12-23T13:15:00.000Z",
  },
];

const sampleCases = [
  {
    id: "CASE-0198",
    title: "Finance workstation investigation",
    severity: "Critical" as const,
    status: "Investigating" as const,
    analyst: "Maya Chen",
    date: "2026-12-23",
  },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("Dashboard Page", () => {
  it("renders Shift Dashboard KPIs, charts, recent incidents, and workload", async () => {
    vi.spyOn(alertService, "getAlerts").mockResolvedValue(sampleAlerts);
    const onViewAlert = vi.fn();
    const onNavigateToQueue = vi.fn();

    render(
      <Dashboard
        onNavigateToQueue={onNavigateToQueue}
        onViewAlert={onViewAlert}
      />
    );

    expect(await screen.findByText("Shift Dashboard")).toBeTruthy();
    expect(screen.getByText("Alert volume trend")).toBeTruthy();
    expect(screen.getByText("Severity distribution")).toBeTruthy();
    expect(screen.getByText("Analyst workload")).toBeTruthy();
    expect(screen.getByText("Suspicious PowerShell activity")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /View alert queue/i }));
    expect(onNavigateToQueue).toHaveBeenCalled();

    fireEvent.click(screen.getByText("Suspicious PowerShell activity"));
    expect(onViewAlert).toHaveBeenCalledWith("ALT-4921");
  });
});

describe("CaseManagement Page", () => {
  it("renders case detail view when clicking a case and supports status/summary updates", async () => {
    vi.spyOn(caseService, "getCases").mockResolvedValue(sampleCases);
    vi.spyOn(alertService, "getAlerts").mockResolvedValue(sampleAlerts);
    const updateSpy = vi
      .spyOn(caseService, "updateCaseStatus")
      .mockResolvedValue({ ...sampleCases[0], status: "Resolved" });

    render(<CaseManagement />);

    expect(await screen.findByText("Case Management")).toBeTruthy();
    fireEvent.click(screen.getByText("Finance workstation investigation"));

    expect(await screen.findByText("Grouped alerts")).toBeTruthy();
    expect(screen.getByText("Activity timeline")).toBeTruthy();
    expect(screen.getByText("Resolution summary")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Update status" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Case status"), {
      target: { value: "Resolved" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Apply status" }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith("CASE-0198", "Resolved");
    });
  });
});

describe("Settings Page", () => {
  it("renders preferences and persists changes on Save changes", () => {
    render(<Settings />);

    expect(screen.getByText("Console preferences")).toBeTruthy();
    expect(screen.getByText("Analyst profile")).toBeTruthy();
    expect(screen.getByText("Account security")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Time zone"), {
      target: { value: "Asia/Kolkata" },
    });
    fireEvent.click(screen.getByLabelText("Email digest notifications"));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByText("Preferences saved to your account.")).toBeTruthy();
    const stored = JSON.parse(
      window.localStorage.getItem("sentinel:user-preferences") || "{}"
    );
    expect(stored.timeZone).toBe("Asia/Kolkata");
    expect(stored.notifyEmailDigest).toBe(true);
  });
});
