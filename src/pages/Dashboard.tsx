import { useEffect, useId, useMemo, useState } from "react";
import ConsoleTopBar from "../components/ConsoleTopBar";
import {
  ActivityPulseIcon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "../components/Icons";
import { getAlerts } from "../services/alertService";

interface Alert {
  id: string;
  title: string;
  severity: string;
  status: string;
  source: string;
  assignedTo: string;
  timestamp: string;
}

interface DashboardProps {
  onNavigateToQueue?: () => void;
  onViewAlert?: (alertId: string) => void;
}

interface HourlyPoint {
  hourLabel: string;
  total: number;
  unresolved: number;
}

function formatUtcHm(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "--:--";
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function formatDateLabel(isoDay: string): string {
  const date = new Date(`${isoDay}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return isoDay;
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = date.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  return `${day} ${month} ${date.getUTCFullYear()}`;
}

function Dashboard({ onNavigateToQueue, onViewAlert }: DashboardProps) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedShift, setSelectedShift] = useState("all");
  const [refreshTick, setRefreshTick] = useState(0);
  const [lastRefreshed, setLastRefreshed] = useState(() => {
    const now = new Date();
    return `${String(now.getUTCHours()).padStart(2, "0")}:${String(
      now.getUTCMinutes()
    ).padStart(2, "0")} UTC`;
  });

  const shiftSelectId = useId();

  useEffect(() => {
    let active = true;
    getAlerts()
      .then((alertData: Alert[]) => {
        if (!active) return;
        setAlerts(alertData);
        setLoading(false);
        const now = new Date();
        setLastRefreshed(
          `${String(now.getUTCHours()).padStart(2, "0")}:${String(
            now.getUTCMinutes()
          ).padStart(2, "0")} UTC`
        );
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to load dashboard data. Check JSON Server.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    alerts.forEach((a) => {
      if (a.timestamp && a.timestamp.length >= 10) {
        dates.add(a.timestamp.slice(0, 10));
      }
    });
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [alerts]);

  const scopedAlerts = useMemo(() => {
    if (selectedShift === "all") return alerts;
    return alerts.filter((a) => a.timestamp.startsWith(selectedShift));
  }, [alerts, selectedShift]);

  const totalCount = scopedAlerts.length;
  const criticalCount = scopedAlerts.filter((a) => a.severity === "Critical").length;
  const highCount = scopedAlerts.filter((a) => a.severity === "High").length;
  const mediumCount = scopedAlerts.filter((a) => a.severity === "Medium").length;
  const lowCount = scopedAlerts.filter((a) => a.severity === "Low").length;

  const resolvedCount = scopedAlerts.filter(
    (a) => a.status === "Resolved" || a.status === "Closed"
  ).length;
  const openCount = scopedAlerts.filter((a) => a.status === "Open").length;
  const investigatingCount = scopedAlerts.filter(
    (a) => a.status === "Investigating" || a.status === "Escalated"
  ).length;
  const unresolvedCount = totalCount - resolvedCount;

  const pct = (count: number) =>
    totalCount === 0 ? 0 : Math.round((count / totalCount) * 100);

  // Hourly trend computed from real alert timestamps
  const hourlySeries = useMemo<HourlyPoint[]>(() => {
    const buckets = new Map<number, { total: number; unresolved: number }>();
    scopedAlerts.forEach((a) => {
      const d = new Date(a.timestamp);
      if (Number.isNaN(d.getTime())) return;
      const hour = d.getUTCHours();
      const entry = buckets.get(hour) || { total: 0, unresolved: 0 };
      entry.total += 1;
      if (a.status !== "Resolved" && a.status !== "Closed") {
        entry.unresolved += 1;
      }
      buckets.set(hour, entry);
    });

    const sortedHours = Array.from(buckets.keys()).sort((a, b) => a - b);
    if (sortedHours.length === 0) {
      return [
        { hourLabel: "07:00", total: 0, unresolved: 0 },
        { hourLabel: "08:00", total: 0, unresolved: 0 },
        { hourLabel: "09:00", total: 0, unresolved: 0 },
        { hourLabel: "10:00", total: 0, unresolved: 0 },
      ];
    }

    return sortedHours.slice(0, 8).map((h) => {
      const val = buckets.get(h)!;
      return {
        hourLabel: `${String(h).padStart(2, "0")}:00`,
        total: val.total,
        unresolved: val.unresolved,
      };
    });
  }, [scopedAlerts]);

  const recentIncidents = useMemo(() => {
    return [...scopedAlerts]
      .filter((a) => a.severity === "Critical" || a.severity === "High")
      .sort((a, b) => {
        if (a.severity !== b.severity) {
          return a.severity === "Critical" ? -1 : 1;
        }
        return b.timestamp.localeCompare(a.timestamp);
      })
      .slice(0, 3);
  }, [scopedAlerts]);

  const analystWorkload = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedAlerts
      .filter((a) => a.status !== "Resolved" && a.status !== "Closed")
      .forEach((a) => {
        const name = a.assignedTo || "Unassigned";
        counts[name] = (counts[name] || 0) + 1;
      });

    const unassignedTotal = counts["Unassigned"] || 0;
    const assigned = Object.entries(counts)
      .filter(([name]) => name !== "Unassigned")
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const rows = assigned.map(([name, total]) => ({
      name,
      total,
      isUnassigned: false,
    }));

    if (unassignedTotal > 0 || rows.length === 0) {
      rows.push({
        name: "Unassigned",
        total: unassignedTotal,
        isUnassigned: true,
      });
    }

    const maxVal = Math.max(1, ...rows.map((r) => r.total));
    return { rows, maxVal };
  }, [scopedAlerts]);

  // SVG chart coordinate calculations
  const chartWidth = 600;
  const chartHeight = 190;
  const padLeft = 38;
  const padRight = 18;
  const padTop = 14;
  const padBottom = 28;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const rawMax = Math.max(4, ...hourlySeries.map((p) => p.total));
  const yMax = Math.ceil(rawMax / 4) * 4;
  const yTicks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax].map((v) =>
    Math.round(v)
  );

  const getX = (index: number) => {
    if (hourlySeries.length <= 1) return padLeft + plotW / 2;
    return padLeft + (index / (hourlySeries.length - 1)) * plotW;
  };
  const getY = (value: number) => padTop + plotH - (value / yMax) * plotH;

  const totalLinePoints = hourlySeries
    .map((pt, i) => `${getX(i)},${getY(pt.total)}`)
    .join(" ");
  const unresolvedLinePoints = hourlySeries
    .map((pt, i) => `${getX(i)},${getY(pt.unresolved)}`)
    .join(" ");
  const areaPoints =
    hourlySeries.length > 0
      ? `${getX(0)},${padTop + plotH} ${totalLinePoints} ${getX(
          hourlySeries.length - 1
        )},${padTop + plotH}`
      : "";

  const severityRows = [
    { label: "Critical", count: criticalCount, cls: "critical" },
    { label: "High", count: highCount, cls: "high" },
    { label: "Medium", count: mediumCount, cls: "medium" },
    { label: "Low", count: lowCount, cls: "low" },
  ];

  return (
    <div className="aq-shell">
      <ConsoleTopBar
        notifications={alerts
          .filter((a) => a.severity === "Critical")
          .map((a) => ({ id: a.id, title: a.title }))}
        onSelectNotification={onViewAlert}
      />

      <div className="aq-content">
        <div className="aq-page-header">
          <div>
            <div className="aq-eyebrow">OPERATIONS / SHIFT MONITOR</div>
            <h1 className="aq-title">Shift Dashboard</h1>
            <p className="aq-subtitle">
              Day shift · 07:00–15:00 UTC · SOC-01
            </p>
          </div>

          <div className="aq-header-actions">
            <button
              type="button"
              className="sd-refresh-btn"
              onClick={() => setRefreshTick((t) => t + 1)}
              title="Refresh shift metrics"
            >
              <span className="aq-live-dot" />
              <span>Refresh {lastRefreshed}</span>
            </button>

            <div className="aq-select-pill">
              <CalendarIcon width={14} height={14} className="aq-pill-icon" />
              <label htmlFor={shiftSelectId} className="sr-only">
                Select shift date
              </label>
              <select
                id={shiftSelectId}
                value={selectedShift}
                onChange={(e) => setSelectedShift(e.target.value)}
              >
                <option value="all">
                  {availableDates[0]
                    ? `${formatDateLabel(availableDates[0])} (All)`
                    : "Current shift"}
                </option>
                {availableDates.map((dateStr) => (
                  <option key={dateStr} value={dateStr}>
                    {formatDateLabel(dateStr)}
                  </option>
                ))}
              </select>
              <ChevronDownIcon
                width={13}
                height={13}
                className="aq-pill-chevron"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="aq-panel aq-state-box">
            <div className="loading-spinner" />
            <p>Loading shift dashboard...</p>
          </div>
        ) : error ? (
          <div className="aq-panel aq-state-box">
            <p className="aq-error-text">{error}</p>
          </div>
        ) : (
          <>
            <section className="aq-kpi-grid" aria-label="Shift summary metrics">
              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Total alerts</span>
                  <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
                </div>
                <div className="aq-kpi-value">{totalCount}</div>
                <div className="aq-kpi-caption">All severities this shift</div>
              </div>

              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Critical alerts</span>
                  <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
                </div>
                <div className="aq-kpi-value">{criticalCount}</div>
                <div className="aq-kpi-caption">
                  {pct(criticalCount)}% of incoming alerts
                </div>
              </div>

              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Resolved</span>
                  <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
                </div>
                <div className="aq-kpi-value">{resolvedCount}</div>
                <div className="aq-kpi-caption">
                  {pct(resolvedCount)}% of shift volume
                </div>
              </div>

              <div className="aq-kpi-card">
                <div className="aq-kpi-top">
                  <span className="aq-kpi-label">Unresolved</span>
                  <ActivityPulseIcon width={15} height={15} className="aq-kpi-icon" />
                </div>
                <div className="aq-kpi-value">{unresolvedCount}</div>
                <div className="aq-kpi-caption">
                  {openCount} open · {investigatingCount} in progress
                </div>
              </div>
            </section>

            <div className="sd-row-grid">
              <section className="ad-card" aria-labelledby="sd-trend-heading">
                <div className="ad-card-header-row">
                  <div>
                    <h2 id="sd-trend-heading" className="ad-card-title">
                      Alert volume trend
                    </h2>
                    <p className="ad-card-subtitle">
                      Hourly detections by current resolution state
                    </p>
                  </div>

                  <div className="sd-legend">
                    <span className="sd-legend-item">
                      <span className="sd-legend-line is-total" />
                      All alerts
                    </span>
                    <span className="sd-legend-item">
                      <span className="sd-legend-line is-unresolved" />
                      Unresolved
                    </span>
                  </div>
                </div>

                <div className="sd-chart-wrap">
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="sd-chart-svg"
                    role="img"
                    aria-label="Hourly alert volume trend chart"
                  >
                    <defs>
                      <linearGradient id="sdAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#818cf8" stopOpacity="0.26" />
                        <stop offset="100%" stopColor="#818cf8" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>

                    {yTicks.map((tick) => {
                      const y = getY(tick);
                      return (
                        <g key={tick}>
                          <line
                            x1={padLeft}
                            y1={y}
                            x2={chartWidth - padRight}
                            y2={y}
                            stroke="rgba(148, 163, 184, 0.1)"
                            strokeWidth="1"
                          />
                          <text
                            x={padLeft - 10}
                            y={y + 4}
                            textAnchor="end"
                            fill="#64748b"
                            fontSize="10"
                          >
                            {tick}
                          </text>
                        </g>
                      );
                    })}

                    {areaPoints && (
                      <polygon points={areaPoints} fill="url(#sdAreaGrad)" />
                    )}

                    {totalLinePoints && (
                      <polyline
                        fill="none"
                        stroke="#a5b4fc"
                        strokeWidth="2"
                        points={totalLinePoints}
                      />
                    )}

                    {unresolvedLinePoints && (
                      <polyline
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        points={unresolvedLinePoints}
                      />
                    )}

                    {hourlySeries.map((pt, i) => {
                      const cx = getX(i);
                      return (
                        <g key={pt.hourLabel}>
                          <circle
                            cx={cx}
                            cy={getY(pt.total)}
                            r="3.2"
                            fill="#c7d2fe"
                          />
                          <circle
                            cx={cx}
                            cy={getY(pt.unresolved)}
                            r="3"
                            fill="#34d399"
                          />
                          <text
                            x={cx}
                            y={chartHeight - 6}
                            textAnchor="middle"
                            fill="#64748b"
                            fontSize="10"
                          >
                            {pt.hourLabel}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </section>

              <section className="ad-card" aria-labelledby="sd-sev-heading">
                <h2 id="sd-sev-heading" className="ad-card-title">
                  Severity distribution
                </h2>
                <p className="ad-card-subtitle">
                  All {totalCount} detections by severity
                </p>

                <div
                  className="sd-stacked-bar"
                  role="img"
                  aria-label="Severity breakdown bar"
                >
                  {severityRows.map((row) =>
                    row.count > 0 ? (
                      <span
                        key={row.cls}
                        className={`sd-seg is-${row.cls}`}
                        style={{ flexGrow: row.count }}
                        title={`${row.label}: ${row.count}`}
                      />
                    ) : null
                  )}
                </div>

                <div className="sd-sev-list">
                  {severityRows.map((row) => (
                    <div key={row.cls} className="sd-sev-row">
                      <div className="sd-sev-left">
                        <span className={`sd-dot is-${row.cls}`} />
                        <span className="sd-sev-name">{row.label}</span>
                      </div>
                      <div className="sd-sev-right">
                        <span className="sd-sev-count">{row.count}</span>
                        <span className="sd-sev-pct">{pct(row.count)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="sd-row-grid">
              <section className="ad-card" aria-labelledby="sd-incidents-heading">
                <div className="ad-card-header-row">
                  <div>
                    <h2 id="sd-incidents-heading" className="ad-card-title">
                      Recent incidents
                    </h2>
                    <p className="ad-card-subtitle">
                      Critical detections and escalations requiring attention
                    </p>
                  </div>

                  <button
                    type="button"
                    className="ad-case-link"
                    onClick={onNavigateToQueue}
                  >
                    <span>View alert queue</span>
                    <ChevronRightIcon width={13} height={13} />
                  </button>
                </div>

                <div className="sd-incidents-list">
                  {recentIncidents.map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      className="sd-incident-row"
                      onClick={() => onViewAlert?.(alert.id)}
                    >
                      <div className="sd-incident-left">
                        <span className="sd-incident-time">
                          {formatUtcHm(alert.timestamp)}
                        </span>
                        <span className="aq-cell-id">{alert.id}</span>
                        <span className="sd-incident-title">{alert.title}</span>
                      </div>
                      <span
                        className={`aq-pill aq-sev-${alert.severity.toLowerCase()}`}
                      >
                        <span className="aq-pill-dot" />
                        {alert.severity}
                      </span>
                    </button>
                  ))}
                  {recentIncidents.length === 0 && (
                    <p className="sd-empty-msg">
                      No critical or high incidents in this scope.
                    </p>
                  )}
                </div>
              </section>

              <section className="ad-card" aria-labelledby="sd-workload-heading">
                <div className="ad-card-header-row">
                  <div>
                    <h2 id="sd-workload-heading" className="ad-card-title">
                      Analyst workload
                    </h2>
                    <p className="ad-card-subtitle">
                      Unresolved alerts · assigned vs. unassigned
                    </p>
                  </div>
                  <span className="ad-card-count">{unresolvedCount} total</span>
                </div>

                <div className="sd-workload-list">
                  {analystWorkload.rows.map((row) => (
                    <div key={row.name} className="sd-workload-row">
                      <span className="sd-workload-name">{row.name}</span>
                      <div className="sd-workload-track">
                        <div
                          className={`sd-workload-fill ${
                            row.isUnassigned ? "is-unassigned" : ""
                          }`}
                          style={{
                            width: `${Math.max(
                              6,
                              Math.round((row.total / analystWorkload.maxVal) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="sd-workload-count">{row.total}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
