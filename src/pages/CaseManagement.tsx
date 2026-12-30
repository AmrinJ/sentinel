import { useEffect, useId, useMemo, useState } from "react";
import ConsoleTopBar from "../components/ConsoleTopBar";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterBarsIcon,
  SearchIcon,
} from "../components/Icons";
import Modal from "../components/Modal";
import { getAlerts } from "../services/alertService";
import {
  createCase,
  getCases,
  updateCaseAssignee,
  updateCaseStatus,
} from "../services/caseService";
import type { Case } from "../services/caseService";

interface AlertItem {
  id: string;
  title: string;
  category: string;
  severity: string;
  source: string;
  status: string;
  assignedTo: string;
  hostname: string;
  timestamp: string;
}

interface CaseNote {
  id: string;
  author: string;
  timeLabel: string;
  text: string;
}

interface CaseManagementProps {
  initialCaseId?: string;
  onViewAlert?: (alertId: string) => void;
}

const ANALYSTS = [
  "Maya Chen",
  "Ravi Shah",
  "Nora Ellis",
  "Luis Ortiz",
  "Sarah Chen",
  "Alex Morgan",
  "James Wilson",
  "Priya Kumar",
];

function formatCaseDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T14:41:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const month = parsed.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const year = parsed.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

function formatShortCaseDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T14:41:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const month = parsed.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  return `${day} ${month}`;
}

function loadCaseNotes(caseItem: Case, linkedAlertIds: string[]): CaseNote[] {
  const fallback: CaseNote[] = [
    {
      id: `cn-${caseItem.id}-1`,
      author: caseItem.analyst || "Maya Chen",
      timeLabel: "14:46 UTC",
      text:
        linkedAlertIds.length > 0
          ? `Initial review ties ${linkedAlertIds.join(" and ")} to this investigation. Endpoint and network telemetry are attached.`
          : "Initial triage completed. Endpoint and network telemetry attached to the case for review.",
    },
    {
      id: `cn-${caseItem.id}-2`,
      author: "Ravi Shah",
      timeLabel: "15:04 UTC",
      text: "Confirmed the activity pattern against host baseline. Host owner validation is pending.",
    },
  ];
  try {
    const raw = window.localStorage.getItem(`sentinel:case-notes:${caseItem.id}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function loadCaseSummary(caseItem: Case): string {
  const fallback =
    "Preliminary finding: suspicious endpoint activity is under review. No final disposition has been recorded.";
  try {
    return (
      window.localStorage.getItem(`sentinel:case-summary:${caseItem.id}`) ||
      fallback
    );
  } catch {
    return fallback;
  }
}

function loadExtraLinkedAlerts(caseId: string): string[] {
  try {
    const raw = window.localStorage.getItem(`sentinel:case-links:${caseId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function CaseManagement({ initialCaseId = "", onViewAlert }: CaseManagementProps) {
  const [cases, setCases] = useState<Case[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(initialCaseId);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Create Case modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSeverity, setNewSeverity] = useState<Case["severity"]>("Medium");
  const [newAnalyst, setNewAnalyst] = useState("Maya Chen");
  const [submitting, setSubmitting] = useState(false);

  // Case detail modals & editors
  const [detailModal, setDetailModal] = useState<
    "reassign" | "status" | "link-alert" | "add-note" | "edit-summary" | null
  >(null);
  const [modalAnalyst, setModalAnalyst] = useState("Maya Chen");
  const [modalStatus, setModalStatus] = useState<Case["status"]>("Investigating");
  const [alertSearch, setAlertSearch] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [summaryDraft, setSummaryDraft] = useState("");
  const [notesVersion, setNotesVersion] = useState(0);

  const searchId = useId();
  const statusId = useId();

  useEffect(() => {
    let active = true;
    Promise.all([getCases(), getAlerts().catch(() => [] as AlertItem[])])
      .then(([caseData, alertData]) => {
        if (!active) return;
        setCases(caseData);
        setAlerts(alertData);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load cases. Please check the API server.");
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

  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();
    return cases.filter((item) => {
      const matchesSearch =
        query === "" ||
        item.id.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.analyst.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [cases, search, statusFilter]);

  const activeCase = useMemo(
    () => cases.find((item) => item.id === selectedCaseId) || null,
    [cases, selectedCaseId]
  );

  const linkedAlerts = useMemo(() => {
    if (!activeCase) return [];
    const extraIds = loadExtraLinkedAlerts(activeCase.id);
    const matched = alerts.filter((alert) => {
      if (extraIds.includes(alert.id)) return true;
      const titleLower = activeCase.title.toLowerCase();
      return (
        titleLower.includes(alert.id.toLowerCase()) ||
        titleLower.includes(alert.title.toLowerCase())
      );
    });
    if (matched.length > 0) return matched.slice(0, 6);
    return alerts.slice(0, 2);
  }, [activeCase, alerts, notesVersion]);

  const caseNotes = useMemo(() => {
    if (!activeCase) return [];
    void notesVersion;
    return loadCaseNotes(
      activeCase,
      linkedAlerts.map((a) => a.id)
    );
  }, [activeCase, linkedAlerts, notesVersion]);

  const caseSummary = useMemo(() => {
    if (!activeCase) return "";
    void notesVersion;
    return loadCaseSummary(activeCase);
  }, [activeCase, notesVersion]);

  async function handleCreateCase(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setSubmitting(true);
      const savedCase = await createCase({
        title: newTitle.trim(),
        severity: newSeverity,
        status: "Open",
        analyst: newAnalyst.trim() || "Maya Chen",
        date: new Date().toISOString().slice(0, 10),
      });
      setCases((previous) => [savedCase, ...previous]);
      setNewTitle("");
      setNewAnalyst("Maya Chen");
      setNewSeverity("Medium");
      setShowCreateModal(false);
      setSelectedCaseId(savedCase.id);
      setFeedback({ type: "success", text: `Created case ${savedCase.id}.` });
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to create case. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReassignSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      setSubmitting(true);
      const updated = await updateCaseAssignee(activeCase.id, modalAnalyst);
      setCases((prev) =>
        prev.map((c) => (c.id === activeCase.id ? updated : c))
      );
      setDetailModal(null);
      setFeedback({
        type: "success",
        text: `Reassigned ${activeCase.id} to ${updated.analyst}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to reassign case. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeCase) return;
    try {
      setSubmitting(true);
      const updated = await updateCaseStatus(activeCase.id, modalStatus);
      setCases((prev) =>
        prev.map((c) => (c.id === activeCase.id ? updated : c))
      );
      setDetailModal(null);
      setFeedback({
        type: "success",
        text: `Updated ${activeCase.id} status to ${updated.status}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to update case status. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleLinkAlert(alertId: string) {
    if (!activeCase) return;
    const existing = loadExtraLinkedAlerts(activeCase.id);
    if (!existing.includes(alertId)) {
      try {
        window.localStorage.setItem(
          `sentinel:case-links:${activeCase.id}`,
          JSON.stringify([...existing, alertId])
        );
      } catch {
        // ignore
      }
    }
    setNotesVersion((v) => v + 1);
    setDetailModal(null);
    setFeedback({
      type: "success",
      text: `Linked ${alertId} to ${activeCase.id}.`,
    });
  }

  function handleAddNoteSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeCase || !noteDraft.trim()) return;
    const now = new Date();
    const hh = String(now.getUTCHours()).padStart(2, "0");
    const mm = String(now.getUTCMinutes()).padStart(2, "0");
    const next: CaseNote[] = [
      ...caseNotes,
      {
        id: `cn-${Date.now()}`,
        author: "Maya Chen",
        timeLabel: `${hh}:${mm} UTC`,
        text: noteDraft.trim(),
      },
    ];
    try {
      window.localStorage.setItem(
        `sentinel:case-notes:${activeCase.id}`,
        JSON.stringify(next)
      );
    } catch {
      // ignore
    }
    setNoteDraft("");
    setNotesVersion((v) => v + 1);
    setDetailModal(null);
  }

  function handleSaveSummarySubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!activeCase || !summaryDraft.trim()) return;
    try {
      window.localStorage.setItem(
        `sentinel:case-summary:${activeCase.id}`,
        summaryDraft.trim()
      );
    } catch {
      // ignore
    }
    setNotesVersion((v) => v + 1);
    setDetailModal(null);
    setFeedback({ type: "success", text: "Resolution summary updated." });
  }

  const candidateAlerts = useMemo(() => {
    const q = alertSearch.trim().toLowerCase();
    const linkedIds = new Set(linkedAlerts.map((a) => a.id));
    return alerts
      .filter((a) => !linkedIds.has(a.id))
      .filter(
        (a) =>
          q === "" ||
          a.id.toLowerCase().includes(q) ||
          a.title.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [alerts, alertSearch, linkedAlerts]);

  const primaryAsset = linkedAlerts[0]?.hostname || "FIN-WS-014";
  const primaryQueue = linkedAlerts[0]?.category
    ? `${linkedAlerts[0].category} Response`
    : "Endpoint Response";

  return (
    <div className="aq-shell">
      <ConsoleTopBar
        searchValue={activeCase ? undefined : search}
        onSearchChange={activeCase ? undefined : setSearch}
      />

      <div className="aq-content">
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

        {loading ? (
          <div className="aq-panel aq-state-box">
            <div className="loading-spinner" />
            <p>Loading cases...</p>
          </div>
        ) : error ? (
          <div className="aq-panel aq-state-box">
            <p className="aq-error-text">{error}</p>
          </div>
        ) : activeCase ? (
          <>
            <div className="ad-crumb-bar">
              <button
                type="button"
                className="ad-back-link"
                onClick={() => setSelectedCaseId("")}
              >
                <ChevronLeftIcon width={13} height={13} />
                <span>Cases</span>
              </button>
              <span className="ad-crumb-sep">/</span>
              <span className="ad-crumb-id">{activeCase.id}</span>
            </div>

            <div className="ad-header">
              <div className="ad-header-left">
                <div className="ad-title-row">
                  <h1 className="ad-title">{activeCase.title}</h1>
                  <div className="ad-badges">
                    <span
                      className={`aq-pill aq-sev-${activeCase.severity.toLowerCase()}`}
                    >
                      <span className="aq-pill-dot" />
                      {activeCase.severity}
                    </span>
                    <span
                      className={`aq-pill aq-status-${activeCase.status.toLowerCase()}`}
                    >
                      <span className="aq-pill-dot" />
                      {activeCase.status}
                    </span>
                  </div>
                </div>
                <div className="ad-meta-line">
                  {activeCase.id} · Endpoint investigation · Opened{" "}
                  {formatCaseDate(activeCase.date)}, 14:41 UTC
                </div>
              </div>

              <div className="aq-header-actions">
                <button
                  type="button"
                  className="aq-btn aq-btn-secondary"
                  onClick={() => {
                    setModalAnalyst(activeCase.analyst);
                    setDetailModal("reassign");
                  }}
                >
                  Reassign
                </button>
                <button
                  type="button"
                  className="aq-btn aq-btn-primary"
                  onClick={() => {
                    setModalStatus(activeCase.status);
                    setDetailModal("status");
                  }}
                >
                  Update status
                </button>
              </div>
            </div>

            <section className="cm-banner-card" aria-label="Case metadata">
              <div className="cm-banner-item">
                <span className="ad-meta-label">ASSIGNED ANALYST</span>
                <span className="cm-banner-value">
                  {activeCase.analyst} · Tier 2
                </span>
              </div>
              <div className="cm-banner-item">
                <span className="ad-meta-label">PRIMARY ASSET</span>
                <span className="cm-banner-value">{primaryAsset}</span>
              </div>
              <div className="cm-banner-item">
                <span className="ad-meta-label">QUEUE</span>
                <span className="cm-banner-value">{primaryQueue}</span>
              </div>
              <div className="cm-banner-item">
                <span className="ad-meta-label">LAST UPDATED</span>
                <span className="cm-banner-value">
                  {formatShortCaseDate(activeCase.date)} · 15:04 UTC
                </span>
              </div>
            </section>

            <div className="ad-grid">
              <div className="ad-main-col">
                <section className="ad-card" aria-labelledby="cm-grouped-heading">
                  <div className="ad-card-header-row">
                    <div>
                      <h2 id="cm-grouped-heading" className="ad-card-title">
                        Grouped alerts
                      </h2>
                      <p className="ad-card-subtitle">
                        {linkedAlerts.length} alert
                        {linkedAlerts.length === 1 ? "" : "s"} linked by host and
                        observation window
                      </p>
                    </div>
                    <button
                      type="button"
                      className="aq-btn aq-btn-secondary"
                      onClick={() => {
                        setAlertSearch("");
                        setDetailModal("link-alert");
                      }}
                    >
                      Link alert
                    </button>
                  </div>

                  <div className="cm-grouped-table-wrap">
                    <table className="cm-grouped-table">
                      <thead>
                        <tr>
                          <th scope="col">Alert ID</th>
                          <th scope="col">Alert name</th>
                          <th scope="col">Severity</th>
                          <th scope="col">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {linkedAlerts.map((alert) => (
                          <tr
                            key={alert.id}
                            className="cm-grouped-row"
                            onClick={() => onViewAlert?.(alert.id)}
                          >
                            <td className="aq-cell-id">{alert.id}</td>
                            <td className="aq-cell-name">{alert.title}</td>
                            <td>
                              <span
                                className={`aq-pill aq-sev-${alert.severity.toLowerCase()}`}
                              >
                                <span className="aq-pill-dot" />
                                {alert.severity}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`aq-pill aq-status-${alert.status.toLowerCase()}`}
                              >
                                <span className="aq-pill-dot" />
                                {alert.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {linkedAlerts.length === 0 && (
                          <tr>
                            <td colSpan={4} className="aq-empty-row">
                              No alerts linked yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="ad-card" aria-labelledby="cm-notes-heading">
                  <div className="ad-card-header-row">
                    <div>
                      <h2 id="cm-notes-heading" className="ad-card-title">
                        Investigation notes
                      </h2>
                      <p className="ad-card-subtitle">
                        Shared findings for the next analyst
                      </p>
                    </div>
                    <button
                      type="button"
                      className="aq-btn aq-btn-secondary"
                      onClick={() => setDetailModal("add-note")}
                    >
                      Add note
                    </button>
                  </div>

                  <div className="ad-notes-list cm-notes-list">
                    {caseNotes.map((note) => (
                      <div key={note.id} className="ad-note-item">
                        <div className="ad-note-top">
                          <span className="ad-note-author">{note.author}</span>
                          <span className="ad-note-time">{note.timeLabel}</span>
                        </div>
                        <p className="ad-note-text">{note.text}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="ad-side-col">
                <section className="ad-card" aria-labelledby="cm-timeline-heading">
                  <div className="ad-card-header-row">
                    <h2 id="cm-timeline-heading" className="ad-card-title">
                      Activity timeline
                    </h2>
                    <span className="ad-card-tag">
                      {formatShortCaseDate(activeCase.date).toUpperCase()} · UTC
                    </span>
                  </div>

                  <div className="ad-timeline-list">
                    <div className="ad-timeline-item">
                      <span className="ad-timeline-time">14:41</span>
                      <span className="ad-timeline-dot" aria-hidden="true" />
                      <div className="ad-timeline-body">
                        <div className="ad-timeline-title">Case opened</div>
                        <div className="ad-timeline-detail">
                          {activeCase.analyst} · Created from{" "}
                          {linkedAlerts[0]?.id || "triage"}
                        </div>
                      </div>
                    </div>

                    <div className="ad-timeline-item">
                      <span className="ad-timeline-time">14:45</span>
                      <span className="ad-timeline-dot" aria-hidden="true" />
                      <div className="ad-timeline-body">
                        <div className="ad-timeline-title">
                          Related alert linked
                        </div>
                        <div className="ad-timeline-detail">
                          {activeCase.analyst} · Added{" "}
                          {linkedAlerts[1]?.id || linkedAlerts[0]?.id || "telemetry"}
                        </div>
                      </div>
                    </div>

                    <div className="ad-timeline-item">
                      <span className="ad-timeline-time">15:04</span>
                      <span className="ad-timeline-dot" aria-hidden="true" />
                      <div className="ad-timeline-body">
                        <div className="ad-timeline-title">
                          Analyst note added
                        </div>
                        <div className="ad-timeline-detail">
                          {caseNotes[caseNotes.length - 1]?.author || "Ravi Shah"} ·
                          Updated investigation findings
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="ad-card" aria-labelledby="cm-resolution-heading">
                  <div className="ad-card-header-row">
                    <h2 id="cm-resolution-heading" className="ad-card-title">
                      Resolution summary
                    </h2>
                    <span
                      className={`cm-draft-badge ${
                        activeCase.status === "Resolved" ? "is-final" : ""
                      }`}
                    >
                      {activeCase.status === "Resolved" ? "FINAL" : "DRAFT"}
                    </span>
                  </div>

                  <p className="cm-summary-body">{caseSummary}</p>

                  <div className="cm-before-closing">
                    <div className="ad-meta-label">BEFORE CLOSING</div>
                    <p className="cm-closing-text">
                      Confirm activity with the device owner and document the final
                      disposition and any containment actions.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="aq-btn aq-btn-secondary"
                    onClick={() => {
                      setSummaryDraft(caseSummary);
                      setDetailModal("edit-summary");
                    }}
                  >
                    Edit summary
                  </button>
                </section>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="aq-page-header">
              <div>
                <div className="aq-eyebrow">CASES / INVESTIGATIONS</div>
                <h1 className="aq-title">Case Management</h1>
                <p className="aq-subtitle">
                  Track correlated incidents, assign leads, and document resolution
                  summaries.
                </p>
              </div>

              <div className="aq-header-actions">
                <button
                  type="button"
                  className="aq-btn aq-btn-primary"
                  onClick={() => setShowCreateModal(true)}
                >
                  + Create Case
                </button>
              </div>
            </div>

            <section className="aq-kpi-grid" aria-label="Case summary">
              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Total cases</span>
                </div>
                <div className="aq-kpi-value">{cases.length}</div>
                <div className="aq-kpi-caption">Active &amp; archived</div>
              </div>

              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Investigating</span>
                </div>
                <div className="aq-kpi-value">
                  {cases.filter((c) => c.status === "Investigating").length}
                </div>
                <div className="aq-kpi-caption">Under active analysis</div>
              </div>

              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Open</span>
                </div>
                <div className="aq-kpi-value">
                  {cases.filter((c) => c.status === "Open").length}
                </div>
                <div className="aq-kpi-caption">Awaiting assignment</div>
              </div>

              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Resolved</span>
                </div>
                <div className="aq-kpi-value">
                  {cases.filter((c) => c.status === "Resolved").length}
                </div>
                <div className="aq-kpi-caption">Completed investigations</div>
              </div>
            </section>

            <section className="aq-panel" aria-label="Cases table panel">
              <div className="aq-toolbar">
                <div className="aq-toolbar-left">
                  <h2 className="aq-panel-title">Security cases</h2>
                  <div className="aq-table-search">
                    <SearchIcon width={14} height={14} className="aq-input-icon" />
                    <label htmlFor={searchId} className="sr-only">
                      Search cases
                    </label>
                    <input
                      id={searchId}
                      type="search"
                      placeholder="Search by case ID, title or analyst..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="aq-toolbar-right">
                  <div className="aq-select-pill">
                    <FilterBarsIcon
                      width={14}
                      height={14}
                      className="aq-pill-icon"
                    />
                    <label htmlFor={statusId} className="sr-only">
                      Filter cases by status
                    </label>
                    <select
                      id={statusId}
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="All">Status: All</option>
                      <option value="Open">Status: Open</option>
                      <option value="Investigating">Status: Investigating</option>
                      <option value="Resolved">Status: Resolved</option>
                    </select>
                    <ChevronDownIcon
                      width={13}
                      height={13}
                      className="aq-pill-chevron"
                    />
                  </div>
                </div>
              </div>

              <div className="aq-table-wrap">
                <table className="aq-table">
                  <thead>
                    <tr>
                      <th scope="col">Case ID</th>
                      <th scope="col">Title</th>
                      <th scope="col">Severity</th>
                      <th scope="col">Status</th>
                      <th scope="col">Assigned analyst</th>
                      <th scope="col">Opened</th>
                      <th className="aq-col-action" scope="col">
                        <span className="sr-only">Open case</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCases.map((item) => (
                      <tr
                        key={item.id}
                        className="aq-row"
                        onClick={() => setSelectedCaseId(item.id)}
                      >
                        <td className="aq-cell-id">{item.id}</td>
                        <td className="aq-cell-name">{item.title}</td>
                        <td>
                          <span
                            className={`aq-pill aq-sev-${item.severity.toLowerCase()}`}
                          >
                            <span className="aq-pill-dot" />
                            {item.severity}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`aq-pill aq-status-${item.status.toLowerCase()}`}
                          >
                            <span className="aq-pill-dot" />
                            {item.status}
                          </span>
                        </td>
                        <td className="aq-cell-analyst">{item.analyst}</td>
                        <td className="aq-cell-time">
                          {formatShortCaseDate(item.date)}
                        </td>
                        <td
                          className="aq-col-action"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="aq-row-chevron"
                            aria-label={`Open case ${item.id}`}
                            onClick={() => setSelectedCaseId(item.id)}
                          >
                            <ChevronRightIcon width={15} height={15} />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredCases.length === 0 && (
                      <tr>
                        <td colSpan={7} className="aq-empty-row">
                          No cases found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>

      <Modal
        title="Create New Case"
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      >
        <form className="aq-modal-form" onSubmit={handleCreateCase}>
          <label className="aq-modal-field">
            <span>Case title</span>
            <input
              type="text"
              placeholder="e.g. Finance workstation investigation"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
          </label>
          <label className="aq-modal-field">
            <span>Severity</span>
            <select
              value={newSeverity}
              onChange={(e) =>
                setNewSeverity(e.target.value as Case["severity"])
              }
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
          <label className="aq-modal-field">
            <span>Assigned analyst</span>
            <input
              type="text"
              value={newAnalyst}
              onChange={(e) => setNewAnalyst(e.target.value)}
              required
            />
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setShowCreateModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="aq-btn aq-btn-primary"
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Save case"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Reassign Case"
        isOpen={detailModal === "reassign"}
        onClose={() => setDetailModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleReassignSubmit}>
          <label className="aq-modal-field">
            <span>Lead analyst</span>
            <select
              value={modalAnalyst}
              onChange={(e) => setModalAnalyst(e.target.value)}
            >
              {ANALYSTS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setDetailModal(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="aq-btn aq-btn-primary"
              disabled={submitting}
            >
              Confirm reassignment
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Update Case Status"
        isOpen={detailModal === "status"}
        onClose={() => setDetailModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleStatusSubmit}>
          <label className="aq-modal-field">
            <span>Case status</span>
            <select
              value={modalStatus}
              onChange={(e) =>
                setModalStatus(e.target.value as Case["status"])
              }
            >
              <option value="Open">Open</option>
              <option value="Investigating">Investigating</option>
              <option value="Resolved">Resolved</option>
            </select>
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setDetailModal(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="aq-btn aq-btn-primary"
              disabled={submitting}
            >
              Apply status
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Link Alert to Case"
        isOpen={detailModal === "link-alert"}
        onClose={() => setDetailModal(null)}
      >
        <div className="aq-modal-form">
          <label className="aq-modal-field">
            <span>Search alerts</span>
            <input
              type="search"
              placeholder="Filter by alert ID or title..."
              value={alertSearch}
              onChange={(e) => setAlertSearch(e.target.value)}
            />
          </label>
          <div className="cm-link-list">
            {candidateAlerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                className="cm-link-item"
                onClick={() => handleLinkAlert(alert.id)}
              >
                <span className="aq-cell-id">{alert.id}</span>
                <span className="cm-link-title">{alert.title}</span>
                <span className="cm-link-action">Link</span>
              </button>
            ))}
            {candidateAlerts.length === 0 && (
              <p className="aq-modal-desc">No matching unlinked alerts.</p>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        title="Add Investigation Note"
        isOpen={detailModal === "add-note"}
        onClose={() => setDetailModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleAddNoteSubmit}>
          <label className="aq-modal-field">
            <span>Note</span>
            <textarea
              className="ad-note-textarea"
              placeholder="Share findings for the next analyst..."
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              required
            />
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setDetailModal(null)}
            >
              Cancel
            </button>
            <button type="submit" className="aq-btn aq-btn-primary">
              Add note
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        title="Edit Resolution Summary"
        isOpen={detailModal === "edit-summary"}
        onClose={() => setDetailModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleSaveSummarySubmit}>
          <label className="aq-modal-field">
            <span>Summary</span>
            <textarea
              className="ad-note-textarea"
              value={summaryDraft}
              onChange={(e) => setSummaryDraft(e.target.value)}
              required
            />
          </label>
          <div className="aq-modal-actions">
            <button
              type="button"
              className="aq-btn aq-btn-secondary"
              onClick={() => setDetailModal(null)}
            >
              Cancel
            </button>
            <button type="submit" className="aq-btn aq-btn-primary">
              Save summary
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default CaseManagement;
