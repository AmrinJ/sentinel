import { useEffect, useId, useMemo, useRef, useState } from "react";
import ConsoleTopBar from "../components/ConsoleTopBar";
import Modal from "../components/Modal";
import {
  ActivityPulseIcon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterBarsIcon,
  SearchIcon,
} from "../components/Icons";
import {
  getAlerts,
  updateAlertAssignee,
  updateAlertStatus,
} from "../services/alertService";
import { createCase } from "../services/caseService";
import type { Case } from "../services/caseService";

export interface Alert {
  id: string;
  title: string;
  category: string;
  description: string;
  severity: string;
  source: string;
  status: string;
  assignedTo: string;
  hostname: string;
  sourceIp: string;
  destinationIp: string;
  timestamp: string;
}

interface AlertQueueProps {
  onViewAlert: (alertId: string) => void;
}

const DEFAULT_ANALYSTS = [
  "Maya Chen",
  "Ravi Shah",
  "Nora Ellis",
  "Luis Ortiz",
  "Sarah Chen",
  "Alex Morgan",
  "James Wilson",
  "Priya Kumar",
  "Unassigned",
];

const SEVERITY_PRIORITY = ["Critical", "High", "Medium", "Low"];
const PAGE_SIZE = 8;

function formatDetectedTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day} ${month}, ${hours}:${minutes}`;
}

function getPaginationRange(current: number, totalPages: number): number[] {
  if (totalPages <= 3) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (current <= 2) {
    return [1, 2, 3];
  }
  if (current >= totalPages - 1) {
    return [totalPages - 2, totalPages - 1, totalPages];
  }
  return [current - 1, current, current + 1];
}

function AlertQueue({ onViewAlert }: AlertQueueProps) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortOption, setSortOption] = useState<"time-desc" | "time-asc" | "severity" | "id">("time-desc");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Bulk action modals
  const [activeModal, setActiveModal] = useState<"assign" | "status" | "case" | null>(null);
  const [bulkAssignee, setBulkAssignee] = useState("Maya Chen");
  const [bulkStatus, setBulkStatus] = useState("Investigating");
  const [caseTitle, setCaseTitle] = useState("");
  const [caseSeverity, setCaseSeverity] = useState<Case["severity"]>("High");
  const [caseAnalyst, setCaseAnalyst] = useState("Maya Chen");
  const [submittingBulk, setSubmittingBulk] = useState(false);

  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  const severityId = useId();
  const statusId = useId();
  const sortId = useId();
  const searchId = useId();

  const loadAlerts = () => {
    setLoading(true);
    setError("");
    getAlerts()
      .then((data: Alert[]) => {
        setAlerts(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Unable to load alerts. Check whether JSON Server is running.");
        setLoading(false);
      });
  };

  useEffect(() => {
    let active = true;
    getAlerts()
      .then((data: Alert[]) => {
        if (!active) return;
        setAlerts(data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load alerts. Check whether JSON Server is running.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const analystOptions = useMemo(() => {
    const fromData = alerts.map((a) => a.assignedTo).filter(Boolean);
    return Array.from(new Set([...DEFAULT_ANALYSTS, ...fromData]));
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return alerts.filter((alert) => {
      const matchesSearch =
        query === "" ||
        `${alert.id} ${alert.title} ${alert.source} ${alert.assignedTo}`
          .toLowerCase()
          .includes(query);

      const matchesSeverity =
        severityFilter === "All" || alert.severity === severityFilter;

      const matchesStatus =
        statusFilter === "All" || alert.status === statusFilter;

      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [alerts, search, severityFilter, statusFilter]);

  const sortedAlerts = useMemo(() => {
    return [...filteredAlerts].sort((a, b) => {
      if (sortOption === "severity") {
        const diff =
          SEVERITY_PRIORITY.indexOf(a.severity) -
          SEVERITY_PRIORITY.indexOf(b.severity);
        return diff !== 0 ? diff : b.timestamp.localeCompare(a.timestamp);
      }
      if (sortOption === "id") {
        return a.id.localeCompare(b.id);
      }
      if (sortOption === "time-asc") {
        return a.timestamp.localeCompare(b.timestamp);
      }
      // Default: time-desc (current shift, newest detections first)
      return b.timestamp.localeCompare(a.timestamp);
    });
  }, [filteredAlerts, sortOption]);

  const totalPages = Math.max(1, Math.ceil(sortedAlerts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedAlerts = sortedAlerts.slice(
    pageStartIndex,
    pageStartIndex + PAGE_SIZE
  );

  // Reset to page 1 when filters/search change
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleSeverityChange = (value: string) => {
    setSeverityFilter(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const visibleIds = paginatedAlerts.map((alert) => alert.id);
  const allVisibleSelected =
    visibleIds.length > 0 &&
    visibleIds.every((id) => selectedAlerts.includes(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedAlerts.includes(id)) && !allVisibleSelected;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const toggleAlert = (id: string) => {
    setSelectedAlerts((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const toggleAllVisible = () => {
    setSelectedAlerts((previous) =>
      allVisibleSelected
        ? previous.filter((id) => !visibleIds.includes(id))
        : [...new Set([...previous, ...visibleIds])]
    );
  };

  const toggleTimeSort = () => {
    setSortOption((prev) => (prev === "time-desc" ? "time-asc" : "time-desc"));
    setCurrentPage(1);
  };

  const openCreateCaseModal = () => {
    const selectedObjects = alerts.filter((a) => selectedAlerts.includes(a.id));
    if (selectedObjects.length === 1) {
      setCaseTitle(`${selectedObjects[0].id}: ${selectedObjects[0].title}`);
    } else if (selectedObjects.length > 1) {
      setCaseTitle(
        `Correlated Triage (${selectedObjects.length} alerts): ${selectedObjects[0].title}`
      );
    } else {
      setCaseTitle("");
    }

    const highestSeverity = selectedObjects.reduce<Case["severity"]>(
      (best, item) => {
        const currentIdx = SEVERITY_PRIORITY.indexOf(item.severity);
        const bestIdx = SEVERITY_PRIORITY.indexOf(best);
        if (currentIdx !== -1 && currentIdx < bestIdx) {
          return item.severity as Case["severity"];
        }
        return best;
      },
      "Medium"
    );
    setCaseSeverity(highestSeverity);
    setCaseAnalyst("Maya Chen");
    setActiveModal("case");
  };

  const handleBulkAssign = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedAlerts.length === 0) return;

    try {
      setSubmittingBulk(true);
      const updated = await Promise.all(
        selectedAlerts.map((id) => updateAlertAssignee(id, bulkAssignee))
      );
      setAlerts((previous) =>
        previous.map((alert) => {
          const changed = updated.find((item: Alert) => item.id === alert.id);
          return changed ? { ...alert, assignedTo: changed.assignedTo } : alert;
        })
      );
      setFeedback({
        type: "success",
        text: `Assigned ${selectedAlerts.length} alert${selectedAlerts.length === 1 ? "" : "s"} to ${bulkAssignee}.`,
      });
      setSelectedAlerts([]);
      setActiveModal(null);
    } catch {
      setFeedback({
        type: "error",
        text: "Unable to assign selected alerts. Please try again.",
      });
    } finally {
      setSubmittingBulk(false);
    }
  };

  const handleBulkStatusUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedAlerts.length === 0) return;

    try {
      setSubmittingBulk(true);
      const updated = await Promise.all(
        selectedAlerts.map((id) => updateAlertStatus(id, bulkStatus))
      );
      setAlerts((previous) =>
        previous.map((alert) => {
          const changed = updated.find((item: Alert) => item.id === alert.id);
          return changed ? { ...alert, status: changed.status } : alert;
        })
      );
      setFeedback({
        type: "success",
        text: `Updated ${selectedAlerts.length} alert${selectedAlerts.length === 1 ? "" : "s"} to ${bulkStatus}.`,
      });
      setSelectedAlerts([]);
      setActiveModal(null);
    } catch {
      setFeedback({
        type: "error",
        text: "Unable to update alert status. Please try again.",
      });
    } finally {
      setSubmittingBulk(false);
    }
  };

  const handleCreateCaseSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!caseTitle.trim()) return;

    try {
      setSubmittingBulk(true);
      const created = await createCase({
        title: caseTitle.trim(),
        severity: caseSeverity,
        status: "Open",
        analyst: caseAnalyst.trim() || "Maya Chen",
        date: new Date().toISOString().slice(0, 10),
      });
      setFeedback({
        type: "success",
        text: `Created case ${created.id} from ${selectedAlerts.length} alert${selectedAlerts.length === 1 ? "" : "s"}.`,
      });
      setSelectedAlerts([]);
      setActiveModal(null);
    } catch {
      setFeedback({
        type: "error",
        text: "Unable to create case. Check API server connection.",
      });
    } finally {
      setSubmittingBulk(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Alert ID",
      "Alert name",
      "Severity",
      "Source",
      "Detected time (UTC)",
      "Assigned analyst",
      "Status",
    ];
    const escapeCsv = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = sortedAlerts.map((alert) =>
      [
        alert.id,
        alert.title,
        alert.severity,
        alert.source,
        formatDetectedTime(alert.timestamp),
        alert.assignedTo,
        alert.status,
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csvContent = [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sentinel-alert-queue.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback({
      type: "success",
      text: `Exported ${sortedAlerts.length} alerts to CSV.`,
    });
  };

  const criticalAlerts = alerts.filter((a) => a.severity === "Critical");
  const highCount = alerts.filter((a) => a.severity === "High").length;
  const openCount = alerts.filter((a) => a.status === "Open").length;

  const startItem = sortedAlerts.length === 0 ? 0 : pageStartIndex + 1;
  const endItem = Math.min(pageStartIndex + PAGE_SIZE, sortedAlerts.length);
  const pageNumbers = getPaginationRange(safePage, totalPages);

  return (
    <div className="aq-shell">
      <ConsoleTopBar
        searchValue={search}
        onSearchChange={handleSearchChange}
        notifications={criticalAlerts.map((item) => ({
          id: item.id,
          title: item.title,
        }))}
        onSelectNotification={onViewAlert}
      />

      <div className="aq-content">
        <div className="aq-page-header">
          <div>
            <div className="aq-eyebrow">TRIAGE / INTAKE</div>
            <h1 className="aq-title">Alert Queue</h1>
            <p className="aq-subtitle">
              Prioritize new detections, assign ownership, and track investigations.
            </p>
          </div>

          <div className="aq-header-actions">
            <span className="aq-live-pill">
              <span className="aq-live-dot" />
              Live intake
            </span>
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={handleExportCsv}
              disabled={loading || sortedAlerts.length === 0}
            >
              Export CSV
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`aq-toast ${feedback.type === "error" ? "is-error" : "is-success"}`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        <section className="aq-kpi-grid" aria-label="Alert summary">
          <div className="aq-kpi-card">
            <div className="aq-kpi-top">
              <span className="aq-kpi-label">Total alerts</span>
              <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
            </div>
            <div className="aq-kpi-value">{alerts.length}</div>
            <div className="aq-kpi-caption">Across all connected sources</div>
          </div>

          <div className="aq-kpi-card">
            <div className="aq-kpi-top">
              <span className="aq-kpi-label">Critical</span>
              <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
            </div>
            <div className="aq-kpi-value">{criticalAlerts.length}</div>
            <div className="aq-kpi-caption">Immediate review required</div>
          </div>

          <div className="aq-kpi-card">
            <div className="aq-kpi-top">
              <span className="aq-kpi-label">High</span>
              <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
            </div>
            <div className="aq-kpi-value">{highCount}</div>
            <div className="aq-kpi-caption">Priority review</div>
          </div>

          <div className="aq-kpi-card">
            <div className="aq-kpi-top">
              <span className="aq-kpi-label">Open</span>
              <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
            </div>
            <div className="aq-kpi-value">{openCount}</div>
            <div className="aq-kpi-caption">Awaiting triage</div>
          </div>
        </section>

        {loading ? (
          <div className="aq-panel aq-state-box">
            <div className="loading-spinner" />
            <p>Loading alert queue...</p>
          </div>
        ) : error ? (
          <div className="aq-panel aq-state-box">
            <p className="aq-error-text">{error}</p>
            <button type="button" className="aq-btn aq-btn-primary" onClick={loadAlerts}>
              Retry connection
            </button>
          </div>
        ) : (
          <section className="aq-panel" aria-label="Alerts table panel">
            <div className="aq-toolbar">
              <div className="aq-toolbar-left">
                <h2 className="aq-panel-title">All alerts</h2>
                <div className="aq-table-search">
                  <SearchIcon width={14} height={14} className="aq-input-icon" />
                  <label htmlFor={searchId} className="sr-only">
                    Search alerts by ID, name or source
                  </label>
                  <input
                    id={searchId}
                    type="search"
                    placeholder="Search by ID, name or source..."
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                  />
                </div>
              </div>

              <div className="aq-toolbar-right">
                <div className="aq-select-pill">
                  <FilterBarsIcon width={14} height={14} className="aq-pill-icon" />
                  <label htmlFor={severityId} className="sr-only">
                    Filter by severity
                  </label>
                  <select
                    id={severityId}
                    value={severityFilter}
                    onChange={(e) => handleSeverityChange(e.target.value)}
                  >
                    <option value="All">Severity: All</option>
                    <option value="Critical">Severity: Critical</option>
                    <option value="High">Severity: High</option>
                    <option value="Medium">Severity: Medium</option>
                    <option value="Low">Severity: Low</option>
                  </select>
                  <ChevronDownIcon width={13} height={13} className="aq-pill-chevron" />
                </div>

                <div className="aq-select-pill">
                  <FilterBarsIcon width={14} height={14} className="aq-pill-icon" />
                  <label htmlFor={statusId} className="sr-only">
                    Filter by status
                  </label>
                  <select
                    id={statusId}
                    value={statusFilter}
                    onChange={(e) => handleStatusChange(e.target.value)}
                  >
                    <option value="All">Status: All</option>
                    <option value="Open">Status: Open</option>
                    <option value="Investigating">Status: Investigating</option>
                    <option value="Escalated">Status: Escalated</option>
                    <option value="Resolved">Status: Resolved</option>
                  </select>
                  <ChevronDownIcon width={13} height={13} className="aq-pill-chevron" />
                </div>

                <div className="aq-select-pill">
                  <CalendarIcon width={14} height={14} className="aq-pill-icon" />
                  <label htmlFor={sortId} className="sr-only">
                    Sort alerts
                  </label>
                  <select
                    id={sortId}
                    value={sortOption}
                    onChange={(e) => {
                      setSortOption(
                        e.target.value as "time-desc" | "time-asc" | "severity" | "id"
                      );
                      setCurrentPage(1);
                    }}
                  >
                    <option value="time-desc">Current shift</option>
                    <option value="severity">Severity priority</option>
                    <option value="id">Alert ID (A–Z)</option>
                    <option value="time-asc">Oldest first</option>
                  </select>
                  <ChevronDownIcon width={13} height={13} className="aq-pill-chevron" />
                </div>
              </div>
            </div>

            <div className="aq-bulk-bar">
              <div className="aq-bulk-left">
                <span className="aq-selection-count">
                  <strong>{selectedAlerts.length}</strong>{" "}
                  {selectedAlerts.length === 1 ? "alert" : "alerts"} selected
                </span>
                <button
                  type="button"
                  className="aq-clear-btn"
                  onClick={() => setSelectedAlerts([])}
                  disabled={selectedAlerts.length === 0}
                >
                  Clear selection
                </button>
              </div>

              <div className="aq-bulk-actions">
                <button
                  type="button"
                  className="aq-btn aq-btn-secondary"
                  disabled={selectedAlerts.length === 0}
                  onClick={() => setActiveModal("assign")}
                >
                  Assign
                </button>
                <button
                  type="button"
                  className="aq-btn aq-btn-secondary"
                  disabled={selectedAlerts.length === 0}
                  onClick={() => setActiveModal("status")}
                >
                  Change status
                </button>
                <button
                  type="button"
                  className="aq-btn aq-btn-primary"
                  disabled={selectedAlerts.length === 0}
                  onClick={openCreateCaseModal}
                >
                  Create case
                </button>
              </div>
            </div>

            <div className="aq-table-wrap">
              <table className="aq-table">
                <thead>
                  <tr>
                    <th className="aq-col-check" scope="col">
                      <input
                        ref={headerCheckboxRef}
                        type="checkbox"
                        className="aq-checkbox"
                        aria-label="Select all visible alerts"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                      />
                    </th>
                    <th scope="col">Alert ID</th>
                    <th scope="col">Alert name</th>
                    <th scope="col">Severity</th>
                    <th scope="col">Source</th>
                    <th scope="col">
                      <button
                        type="button"
                        className="aq-sort-header"
                        onClick={toggleTimeSort}
                      >
                        Detected time{" "}
                        <span aria-hidden="true">
                          {sortOption === "time-asc" ? "↑" : "↓"}
                        </span>
                      </button>
                    </th>
                    <th scope="col">Assigned analyst</th>
                    <th scope="col">Status</th>
                    <th className="aq-col-action" scope="col">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAlerts.map((alert) => {
                    const isSelected = selectedAlerts.includes(alert.id);
                    const sevClass = alert.severity.toLowerCase();
                    const statusClass = alert.status.toLowerCase();
                    return (
                      <tr
                        key={alert.id}
                        className={`aq-row ${isSelected ? "is-selected" : ""}`}
                        onClick={() => onViewAlert(alert.id)}
                      >
                        <td
                          className="aq-col-check"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            className="aq-checkbox"
                            aria-label={`Select ${alert.id}`}
                            checked={isSelected}
                            onChange={() => toggleAlert(alert.id)}
                          />
                        </td>
                        <td className="aq-cell-id">{alert.id}</td>
                        <td className="aq-cell-name">{alert.title}</td>
                        <td>
                          <span className={`aq-pill aq-sev-${sevClass}`}>
                            <span className="aq-pill-dot" />
                            {alert.severity}
                          </span>
                        </td>
                        <td className="aq-cell-muted">{alert.source}</td>
                        <td className="aq-cell-time">
                          {formatDetectedTime(alert.timestamp)}
                        </td>
                        <td
                          className={
                            alert.assignedTo === "Unassigned"
                              ? "aq-cell-unassigned"
                              : "aq-cell-analyst"
                          }
                        >
                          {alert.assignedTo}
                        </td>
                        <td>
                          <span className={`aq-pill aq-status-${statusClass}`}>
                            <span className="aq-pill-dot" />
                            {alert.status}
                          </span>
                        </td>
                        <td
                          className="aq-col-action"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="aq-row-chevron"
                            onClick={() => onViewAlert(alert.id)}
                            aria-label={`View details for ${alert.id}`}
                          >
                            <ChevronRightIcon width={15} height={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {paginatedAlerts.length === 0 && (
                    <tr>
                      <td colSpan={9} className="aq-empty-row">
                        No alerts match the current search or filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="aq-pagination-footer">
              <div className="aq-pagination-info">
                {sortedAlerts.length === 0
                  ? "Showing 0 of 0 alerts"
                  : `Showing ${startItem}–${endItem} of ${sortedAlerts.length} alerts`}
              </div>

              <div className="aq-pagination-controls">
                <span className="aq-per-page">{PAGE_SIZE} per page</span>

                <div className="aq-page-buttons" role="navigation" aria-label="Pagination">
                  <button
                    type="button"
                    className="aq-page-btn"
                    aria-label="Previous page"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeftIcon width={14} height={14} />
                  </button>

                  {pageNumbers.map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`aq-page-btn ${pageNum === safePage ? "active" : ""}`}
                      aria-current={pageNum === safePage ? "page" : undefined}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="aq-page-btn"
                    aria-label="Next page"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    <ChevronRightIcon width={14} height={14} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      <Modal
        title="Assign Alerts"
        isOpen={activeModal === "assign"}
        onClose={() => setActiveModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleBulkAssign}>
          <p className="aq-modal-desc">
            Assign {selectedAlerts.length} selected alert
            {selectedAlerts.length === 1 ? "" : "s"} to a SOC analyst.
          </p>
          <label className="aq-modal-field">
            <span>Analyst</span>
            <select
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
            >
              {analystOptions.map((analyst) => (
                <option key={analyst} value={analyst}>
                  {analyst}
                </option>
              ))}
            </select>
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setActiveModal(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="aq-btn aq-btn-primary"
              disabled={submittingBulk}
            >
              {submittingBulk ? "Assigning..." : "Confirm assignment"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Change Alert Status"
        isOpen={activeModal === "status"}
        onClose={() => setActiveModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleBulkStatusUpdate}>
          <p className="aq-modal-desc">
            Update triage status for {selectedAlerts.length} selected alert
            {selectedAlerts.length === 1 ? "" : "s"}.
          </p>
          <label className="aq-modal-field">
            <span>New status</span>
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
            >
              <option value="Open">Open</option>
              <option value="Investigating">Investigating</option>
              <option value="Escalated">Escalated</option>
              <option value="Resolved">Resolved</option>
            </select>
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setActiveModal(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="aq-btn aq-btn-primary"
              disabled={submittingBulk}
            >
              {submittingBulk ? "Updating..." : "Apply status"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Create Investigation Case"
        isOpen={activeModal === "case"}
        onClose={() => setActiveModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleCreateCaseSubmit}>
          <p className="aq-modal-desc">
            Escalate {selectedAlerts.length} selected alert
            {selectedAlerts.length === 1 ? "" : "s"} into a tracked security case.
          </p>
          <label className="aq-modal-field">
            <span>Case title</span>
            <input
              type="text"
              value={caseTitle}
              onChange={(e) => setCaseTitle(e.target.value)}
              required
            />
          </label>
          <label className="aq-modal-field">
            <span>Severity</span>
            <select
              value={caseSeverity}
              onChange={(e) =>
                setCaseSeverity(e.target.value as Case["severity"])
              }
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
          <label className="aq-modal-field">
            <span>Lead analyst</span>
            <input
              type="text"
              value={caseAnalyst}
              onChange={(e) => setCaseAnalyst(e.target.value)}
              required
            />
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setActiveModal(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="aq-btn aq-btn-primary"
              disabled={submittingBulk}
            >
              {submittingBulk ? "Creating..." : "Create case"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AlertQueue;
