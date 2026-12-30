import { useEffect, useMemo, useState } from "react";
import ConsoleTopBar from "../components/ConsoleTopBar";
import { ChevronLeftIcon, ChevronRightIcon } from "../components/Icons";
import Modal from "../components/Modal";
import {
  getAlertById,
  updateAlertAssignee,
  updateAlertStatus,
} from "../services/alertService";
import { createCase, getCases } from "../services/caseService";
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

interface InvestigationNote {
  id: string;
  author: string;
  timeLabel: string;
  text: string;
}

interface AlertDetailProps {
  alertId: string;
  onBack: () => void;
  onNavigateToCases?: (caseId?: string) => void;
}

const ANALYST_OPTIONS = [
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

function formatDetectedFullUtc(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date
    .toLocaleString("en-US", { month: "short", timeZone: "UTC" })
    .toUpperCase();
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `DETECTED ${day} ${month} ${year} · ${hours}:${minutes} UTC`;
}

function formatUtcHms(isoTimestamp: string, offsetSeconds = 0): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "00:00:00";
  const shifted = new Date(date.getTime() + offsetSeconds * 1000);
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  const ss = String(shifted.getUTCSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function formatUtcHm(isoTimestamp: string, offsetSeconds = 0): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "00:00 UTC";
  const shifted = new Date(date.getTime() + offsetSeconds * 1000);
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm} UTC`;
}

function getEventNumber(alertId: string, offset: number): string {
  const digits = alertId.replace(/\D/g, "");
  const base = digits ? parseInt(digits, 10) : 100;
  return `EVT-${88200 + ((base * 13 + offset) % 900)}`;
}

function loadStoredNotes(alertId: string, fallbackAuthor: string, timestamp: string): InvestigationNote[] {
  const defaultNote: InvestigationNote = {
    id: `note-${alertId}-1`,
    author: fallbackAuthor === "Unassigned" ? "Maya Chen" : fallbackAuthor,
    timeLabel: formatUtcHm(timestamp, 360),
    text: "Telemetry validated against host baseline. Monitoring outbound activity and awaiting owner confirmation.",
  };

  try {
    const raw = window.localStorage.getItem(`sentinel:notes:${alertId}`);
    if (!raw) return [defaultNote];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [defaultNote];
  } catch {
    return [defaultNote];
  }
}

function AlertDetail({ alertId, onBack, onNavigateToCases }: AlertDetailProps) {
  const [alertData, setAlertData] = useState<Alert | null>(null);
  const [linkedCase, setLinkedCase] = useState<Case | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [notes, setNotes] = useState<InvestigationNote[]>([]);
  const [noteInput, setNoteInput] = useState("");

  const [activeModal, setActiveModal] = useState<"assign" | "case" | null>(null);
  const [selectedAssignee, setSelectedAssignee] = useState("Maya Chen");
  const [caseTitle, setCaseTitle] = useState("");
  const [caseSeverity, setCaseSeverity] = useState<Case["severity"]>("High");
  const [caseAnalyst, setCaseAnalyst] = useState("Maya Chen");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      getAlertById(alertId),
      getCases().catch(() => [] as Case[]),
    ])
      .then(([data, casesData]: [Alert, Case[]]) => {
        if (!active) return;
        setAlertData(data);
        setSelectedAssignee(data.assignedTo || "Maya Chen");
        setNotes(loadStoredNotes(data.id, data.assignedTo, data.timestamp));

        const matchedCase =
          casesData.find(
            (c) =>
              c.title.toLowerCase().includes(data.id.toLowerCase()) ||
              c.title.toLowerCase().includes(data.title.toLowerCase())
          ) || null;
        setLinkedCase(matchedCase);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load alert details.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [alertId]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const timelineItems = useMemo(() => {
    if (!alertData) return [];
    return [
      {
        time: formatUtcHms(alertData.timestamp, -217),
        title: `${alertData.category} activity started`,
        detail: `${alertData.hostname} · Unusual process or access pattern detected`,
      },
      {
        time: formatUtcHms(alertData.timestamp, -181),
        title: "Outbound connection observed",
        detail: `${alertData.sourceIp} → ${alertData.destinationIp} · Network telemetry`,
      },
      {
        time: formatUtcHms(alertData.timestamp, 0),
        title: "Detection correlated",
        detail: `${alertData.source} · Endpoint and network signals linked`,
      },
    ];
  }, [alertData]);

  const relatedEvents = useMemo(() => {
    if (!alertData) return [];
    return [
      {
        id: getEventNumber(alertData.id, 13),
        title: "Rare outbound connection",
        meta: `Firewall · ${formatUtcHm(alertData.timestamp, -180)}`,
      },
      {
        id: getEventNumber(alertData.id, 46),
        title: "Endpoint network telemetry",
        meta: `${alertData.source} · ${formatUtcHm(alertData.timestamp, -60)}`,
      },
    ];
  }, [alertData]);

  const handleStatusChange = async (newStatus: string) => {
    if (!alertData || alertData.status === newStatus) return;
    try {
      setSubmitting(true);
      const updated = await updateAlertStatus(alertData.id, newStatus);
      setAlertData((prev) => (prev ? { ...prev, status: updated.status } : prev));
      setFeedback({
        type: "success",
        text: `Alert status updated to ${updated.status}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to update alert status. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!alertData) return;
    try {
      setSubmitting(true);
      const updated = await updateAlertAssignee(alertData.id, selectedAssignee);
      setAlertData((prev) =>
        prev ? { ...prev, assignedTo: updated.assignedTo } : prev
      );
      setFeedback({
        type: "success",
        text: `Assigned ${alertData.id} to ${updated.assignedTo}.`,
      });
      setActiveModal(null);
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to assign analyst. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const openCreateCaseModal = () => {
    if (!alertData) return;
    setCaseTitle(`${alertData.id}: ${alertData.title}`);
    setCaseSeverity(
      (["Critical", "High", "Medium", "Low"].includes(alertData.severity)
        ? alertData.severity
        : "Medium") as Case["severity"]
    );
    setCaseAnalyst(
      alertData.assignedTo && alertData.assignedTo !== "Unassigned"
        ? alertData.assignedTo
        : "Maya Chen"
    );
    setActiveModal("case");
  };

  const handleCreateCaseSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!caseTitle.trim()) return;

    try {
      setSubmitting(true);
      const created = await createCase({
        title: caseTitle.trim(),
        severity: caseSeverity,
        status: "Open",
        analyst: caseAnalyst.trim() || "Maya Chen",
        date: new Date().toISOString().slice(0, 10),
      });
      setLinkedCase(created);
      setFeedback({
        type: "success",
        text: `Case ${created.id} created and linked to ${alertId}.`,
      });
      setActiveModal(null);
    } catch {
      setFeedback({
        type: "error",
        text: "Unable to create case. Check API server connection.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddNote = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed || !alertData) return;

    const now = new Date();
    const hh = String(now.getUTCHours()).padStart(2, "0");
    const mm = String(now.getUTCMinutes()).padStart(2, "0");
    const newNote: InvestigationNote = {
      id: `note-${Date.now()}`,
      author: "Maya Chen",
      timeLabel: `${hh}:${mm} UTC`,
      text: trimmed,
    };

    const nextNotes = [newNote, ...notes];
    setNotes(nextNotes);
    setNoteInput("");
    try {
      window.localStorage.setItem(
        `sentinel:notes:${alertData.id}`,
        JSON.stringify(nextNotes)
      );
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="aq-shell">
      <ConsoleTopBar onSearchSubmit={() => onBack()} />

      <div className="aq-content">
        <div className="ad-crumb-bar">
          <button type="button" className="ad-back-link" onClick={onBack}>
            <ChevronLeftIcon width={13} height={13} />
            <span>Alert Queue</span>
          </button>
          <span className="ad-crumb-sep">/</span>
          <span className="ad-crumb-id">{alertData ? alertData.id : alertId}</span>
        </div>

        {loading ? (
          <div className="aq-panel aq-state-box">
            <div className="loading-spinner" />
            <p>Loading alert details...</p>
          </div>
        ) : error || !alertData ? (
          <div className="aq-panel aq-state-box">
            <p className="aq-error-text">{error || "Alert not found."}</p>
            <button type="button" className="aq-btn aq-btn-secondary" onClick={onBack}>
              Back to Alert Queue
            </button>
          </div>
        ) : (
          <>
            <div className="ad-header">
              <div className="ad-header-left">
                <div className="ad-title-row">
                  <h1 className="ad-title">{alertData.title}</h1>
                  <div className="ad-badges">
                    <span className={`aq-pill aq-sev-${alertData.severity.toLowerCase()}`}>
                      <span className="aq-pill-dot" />
                      {alertData.severity}
                    </span>
                    <span className={`aq-pill aq-status-${alertData.status.toLowerCase()}`}>
                      <span className="aq-pill-dot" />
                      {alertData.status}
                    </span>
                  </div>
                </div>
                <div className="ad-meta-line">
                  {alertData.id} · {alertData.source} · {alertData.category}
                </div>
              </div>

              <div className="ad-detected-utc">
                {formatDetectedFullUtc(alertData.timestamp)}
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

            <div className="ad-grid">
              <div className="ad-main-col">
                <section className="ad-card" aria-labelledby="ad-overview-heading">
                  <h2 id="ad-overview-heading" className="ad-card-title">
                    Alert overview
                  </h2>
                  <p className="ad-overview-desc">{alertData.description}</p>

                  <div className="ad-meta-grid">
                    <div className="ad-meta-item">
                      <span className="ad-meta-label">SOURCE IP</span>
                      <span className="ad-meta-value">{alertData.sourceIp}</span>
                    </div>
                    <div className="ad-meta-item">
                      <span className="ad-meta-label">DESTINATION IP</span>
                      <span className="ad-meta-value">{alertData.destinationIp}</span>
                    </div>
                    <div className="ad-meta-item">
                      <span className="ad-meta-label">AFFECTED HOST</span>
                      <span className="ad-meta-value">{alertData.hostname}</span>
                    </div>
                    <div className="ad-meta-item">
                      <span className="ad-meta-label">DETECTION SOURCE</span>
                      <span className="ad-meta-value">{alertData.source}</span>
                    </div>
                  </div>
                </section>

                <section className="ad-card" aria-labelledby="ad-timeline-heading">
                  <div className="ad-card-header-row">
                    <div>
                      <h2 id="ad-timeline-heading" className="ad-card-title">
                        Evidence timeline
                      </h2>
                      <p className="ad-card-subtitle">
                        Detection and correlated endpoint activity
                      </p>
                    </div>
                    <span className="ad-card-tag">UTC · OLDEST FIRST</span>
                  </div>

                  <div className="ad-timeline-list">
                    {timelineItems.map((step) => (
                      <div key={step.title} className="ad-timeline-item">
                        <span className="ad-timeline-time">{step.time}</span>
                        <span className="ad-timeline-dot" aria-hidden="true" />
                        <div className="ad-timeline-body">
                          <div className="ad-timeline-title">{step.title}</div>
                          <div className="ad-timeline-detail">{step.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="ad-card" aria-labelledby="ad-events-heading">
                  <div className="ad-card-header-row">
                    <h2 id="ad-events-heading" className="ad-card-title">
                      Related events
                    </h2>
                    <span className="ad-card-count">{relatedEvents.length} matches</span>
                  </div>

                  <div className="ad-events-list">
                    {relatedEvents.map((evt) => (
                      <div key={evt.id} className="ad-event-row">
                        <div className="ad-event-left">
                          <span className="ad-event-id">{evt.id}</span>
                          <span className="ad-event-title">{evt.title}</span>
                        </div>
                        <span className="ad-event-meta">{evt.meta}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="ad-side-col">
                <section className="ad-card ad-triage-card" aria-labelledby="ad-triage-heading">
                  <h2 id="ad-triage-heading" className="ad-card-title">
                    Triage actions
                  </h2>
                  <p className="ad-card-subtitle">
                    Record every change in the audit trail.
                  </p>

                  <div className="ad-assignee-row">
                    <div>
                      <div className="ad-meta-label">ASSIGNED ANALYST</div>
                      <div className="ad-assignee-name">{alertData.assignedTo}</div>
                    </div>
                    <button
                      type="button"
                      className="aq-btn aq-btn-secondary"
                      onClick={() => setActiveModal("assign")}
                      disabled={submitting}
                    >
                      Assign
                    </button>
                  </div>

                  <div className="ad-triage-actions">
                    <button
                      type="button"
                      className="aq-btn aq-btn-primary"
                      disabled={submitting || alertData.status === "Investigating"}
                      onClick={() => handleStatusChange("Investigating")}
                    >
                      Investigate
                    </button>
                    <button
                      type="button"
                      className="aq-btn aq-btn-secondary"
                      disabled={submitting}
                      onClick={openCreateCaseModal}
                    >
                      Create Case
                    </button>
                    <button
                      type="button"
                      className="aq-btn aq-btn-secondary"
                      disabled={submitting || alertData.status === "Resolved"}
                      onClick={() => handleStatusChange("Resolved")}
                    >
                      Resolve
                    </button>
                  </div>
                </section>

                <section className="ad-card" aria-labelledby="ad-notes-heading">
                  <div className="ad-card-header-row">
                    <h2 id="ad-notes-heading" className="ad-card-title">
                      Investigation notes
                    </h2>
                    <span className="ad-card-count">
                      {notes.length} {notes.length === 1 ? "entry" : "entries"}
                    </span>
                  </div>

                  <div className="ad-notes-list">
                    {notes.map((note) => (
                      <div key={note.id} className="ad-note-item">
                        <div className="ad-note-top">
                          <span className="ad-note-author">{note.author}</span>
                          <span className="ad-note-time">{note.timeLabel}</span>
                        </div>
                        <p className="ad-note-text">{note.text}</p>
                      </div>
                    ))}
                  </div>

                  <form className="ad-note-form" onSubmit={handleAddNote}>
                    <label htmlFor="ad-note-textarea" className="ad-meta-label">
                      ADD AN INVESTIGATION NOTE
                    </label>
                    <textarea
                      id="ad-note-textarea"
                      className="ad-note-textarea"
                      placeholder="Summarize findings or next steps..."
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                    />
                    <div className="ad-note-footer">
                      <span className="ad-note-hint">Visible to SOC analysts</span>
                      <button
                        type="submit"
                        className="aq-btn aq-btn-secondary"
                        disabled={!noteInput.trim()}
                      >
                        Add note
                      </button>
                    </div>
                  </form>
                </section>

                <section className="ad-card" aria-labelledby="ad-case-heading">
                  <div className="ad-card-header-row">
                    <h2 id="ad-case-heading" className="ad-card-title">
                      Linked case
                    </h2>
                    {linkedCase ? (
                      <button
                        type="button"
                        className="ad-case-link"
                        onClick={() => onNavigateToCases?.(linkedCase.id)}
                      >
                        <span>{linkedCase.id}</span>
                        <ChevronRightIcon width={13} height={13} />
                      </button>
                    ) : (
                      <span className="ad-card-count">None linked</span>
                    )}
                  </div>
                  <p className="ad-case-subtitle">
                    {linkedCase
                      ? linkedCase.title
                      : "Create a case from Triage actions to link this investigation."}
                  </p>
                </section>
              </div>
            </div>
          </>
        )}
      </div>

      <Modal
        title="Assign Analyst"
        isOpen={activeModal === "assign"}
        onClose={() => setActiveModal(null)}
      >
        <form className="aq-modal-form" onSubmit={handleAssignSubmit}>
          <p className="aq-modal-desc">
            Assign {alertData?.id} to a SOC analyst for triage.
          </p>
          <label className="aq-modal-field">
            <span>Analyst</span>
            <select
              value={selectedAssignee}
              onChange={(e) => setSelectedAssignee(e.target.value)}
            >
              {ANALYST_OPTIONS.map((analyst) => (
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
              disabled={submitting}
            >
              {submitting ? "Assigning..." : "Confirm assignment"}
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
            Escalate {alertData?.id} into a tracked security case.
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
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create case"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AlertDetail;
