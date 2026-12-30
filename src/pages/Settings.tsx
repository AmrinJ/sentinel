import { useId, useState } from "react";
import ConsoleTopBar from "../components/ConsoleTopBar";

export interface UserPreferences {
  landingPage: "Dashboard" | "Alert Queue" | "Cases";
  timeZone: string;
  refreshInterval: string;
  notifyCritical: boolean;
  notifyCaseAssignments: boolean;
  notifyShiftHandoff: boolean;
  notifyEmailDigest: boolean;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  landingPage: "Dashboard",
  timeZone: "UTC",
  refreshInterval: "30",
  notifyCritical: true,
  notifyCaseAssignments: true,
  notifyShiftHandoff: true,
  notifyEmailDigest: false,
};

const STORAGE_KEY = "sentinel:user-preferences";

function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function Settings() {
  const [savedPrefs, setSavedPrefs] = useState<UserPreferences>(loadPreferences);
  const [draft, setDraft] = useState<UserPreferences>(savedPrefs);
  const [statusMessage, setStatusMessage] = useState("");

  const landingId = useId();
  const tzId = useId();
  const refreshId = useId();

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
    setSavedPrefs(draft);
    setStatusMessage("Preferences saved to your account.");
  };

  const handleCancel = () => {
    setDraft(savedPrefs);
    setStatusMessage("Unsaved changes discarded.");
  };

  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedPrefs);

  return (
    <div className="aq-shell">
      <ConsoleTopBar />

      <div className="aq-content">
        <div className="aq-page-header">
          <div>
            <div className="aq-eyebrow">WORKSPACE / PREFERENCES</div>
            <h1 className="aq-title">Settings</h1>
            <p className="aq-subtitle">
              Manage your analyst profile, console preferences, and alert notifications.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="ad-grid">
            <div className="ad-main-col">
              <section className="ad-card" aria-labelledby="st-console-heading">
                <h2 id="st-console-heading" className="ad-card-title">
                  Console preferences
                </h2>
                <p className="ad-card-subtitle">
                  Customize how the console opens and displays information.
                </p>

                <div className="st-rows">
                  <div className="st-row">
                    <div>
                      <label htmlFor={landingId} className="st-row-label">
                        Default landing page
                      </label>
                      <p className="st-row-desc">
                        Choose the screen you see when you open Sentinel.
                      </p>
                    </div>
                    <select
                      id={landingId}
                      className="st-select"
                      value={draft.landingPage}
                      onChange={(e) => {
                        setStatusMessage("");
                        setDraft({
                          ...draft,
                          landingPage: e.target.value as UserPreferences["landingPage"],
                        });
                      }}
                    >
                      <option value="Dashboard">Shift Dashboard</option>
                      <option value="Alert Queue">Alert Queue</option>
                      <option value="Cases">Cases</option>
                    </select>
                  </div>

                  <div className="st-row">
                    <div>
                      <label htmlFor={tzId} className="st-row-label">
                        Time zone
                      </label>
                      <p className="st-row-desc">
                        Applies to alert, case, and timeline timestamps.
                      </p>
                    </div>
                    <select
                      id={tzId}
                      className="st-select"
                      value={draft.timeZone}
                      onChange={(e) => {
                        setStatusMessage("");
                        setDraft({ ...draft, timeZone: e.target.value });
                      }}
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">America/New_York (EST)</option>
                      <option value="Europe/London">Europe/London (GMT)</option>
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    </select>
                  </div>

                  <div className="st-row">
                    <div>
                      <label htmlFor={refreshId} className="st-row-label">
                        Alert queue refresh
                      </label>
                      <p className="st-row-desc">
                        Set how often the alert list checks for new activity.
                      </p>
                    </div>
                    <select
                      id={refreshId}
                      className="st-select"
                      value={draft.refreshInterval}
                      onChange={(e) => {
                        setStatusMessage("");
                        setDraft({ ...draft, refreshInterval: e.target.value });
                      }}
                    >
                      <option value="15">Every 15 seconds</option>
                      <option value="30">Every 30 seconds</option>
                      <option value="60">Every 60 seconds</option>
                      <option value="manual">Manual only</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className="ad-card" aria-labelledby="st-notif-heading">
                <h2 id="st-notif-heading" className="ad-card-title">
                  Notifications
                </h2>
                <p className="ad-card-subtitle">
                  Choose which updates you receive while working in Sentinel.
                </p>

                <div className="st-rows">
                  <div className="st-row">
                    <div>
                      <div className="st-row-label">Critical alerts</div>
                      <p className="st-row-desc">
                        Notify me when a new critical alert enters the queue.
                      </p>
                    </div>
                    <label className="st-switch">
                      <input
                        type="checkbox"
                        aria-label="Critical alerts notifications"
                        checked={draft.notifyCritical}
                        onChange={(e) => {
                          setStatusMessage("");
                          setDraft({ ...draft, notifyCritical: e.target.checked });
                        }}
                      />
                      <span className="st-switch-slider" />
                    </label>
                  </div>

                  <div className="st-row">
                    <div>
                      <div className="st-row-label">Case assignments</div>
                      <p className="st-row-desc">
                        Notify me when a case is assigned or reassigned to me.
                      </p>
                    </div>
                    <label className="st-switch">
                      <input
                        type="checkbox"
                        aria-label="Case assignments notifications"
                        checked={draft.notifyCaseAssignments}
                        onChange={(e) => {
                          setStatusMessage("");
                          setDraft({
                            ...draft,
                            notifyCaseAssignments: e.target.checked,
                          });
                        }}
                      />
                      <span className="st-switch-slider" />
                    </label>
                  </div>

                  <div className="st-row">
                    <div>
                      <div className="st-row-label">Shift handoff reminders</div>
                      <p className="st-row-desc">
                        Remind me to review open work before my shift ends.
                      </p>
                    </div>
                    <label className="st-switch">
                      <input
                        type="checkbox"
                        aria-label="Shift handoff reminders"
                        checked={draft.notifyShiftHandoff}
                        onChange={(e) => {
                          setStatusMessage("");
                          setDraft({
                            ...draft,
                            notifyShiftHandoff: e.target.checked,
                          });
                        }}
                      />
                      <span className="st-switch-slider" />
                    </label>
                  </div>

                  <div className="st-row">
                    <div>
                      <div className="st-row-label">Email digest</div>
                      <p className="st-row-desc">
                        Send me a daily summary of assigned alerts and cases.
                      </p>
                    </div>
                    <label className="st-switch">
                      <input
                        type="checkbox"
                        aria-label="Email digest notifications"
                        checked={draft.notifyEmailDigest}
                        onChange={(e) => {
                          setStatusMessage("");
                          setDraft({
                            ...draft,
                            notifyEmailDigest: e.target.checked,
                          });
                        }}
                      />
                      <span className="st-switch-slider" />
                    </label>
                  </div>
                </div>
              </section>
            </div>

            <div className="ad-side-col">
              <section className="ad-card" aria-labelledby="st-profile-heading">
                <h2 id="st-profile-heading" className="ad-card-title">
                  Analyst profile
                </h2>
                <p className="ad-card-subtitle">
                  Your identity in this workspace.
                </p>

                <div className="st-kv-list">
                  <div className="st-kv-row">
                    <span className="st-kv-key">Name</span>
                    <span className="st-kv-val">Maya Chen</span>
                  </div>
                  <div className="st-kv-row">
                    <span className="st-kv-key">Role</span>
                    <span className="st-kv-val">Tier 2 analyst</span>
                  </div>
                  <div className="st-kv-row">
                    <span className="st-kv-key">Workspace</span>
                    <span className="st-kv-val">SOC-01</span>
                  </div>
                </div>

                <p className="st-profile-note">
                  Contact your workspace administrator to update your role or
                  workspace.
                </p>
              </section>

              <section className="ad-card" aria-labelledby="st-security-heading">
                <h2 id="st-security-heading" className="ad-card-title">
                  Account security
                </h2>
                <p className="ad-card-subtitle">
                  Sign-in settings managed by your organization.
                </p>

                <div className="st-kv-list">
                  <div className="st-kv-row">
                    <span className="st-kv-key">Sign-in method</span>
                    <span className="st-kv-val">Organization SSO</span>
                  </div>
                  <div className="st-kv-row">
                    <span className="st-kv-key">Session timeout</span>
                    <span className="st-kv-val">30 minutes of inactivity</span>
                  </div>
                </div>
              </section>
            </div>
          </div>

          <div className="st-footer">
            <span className="st-footer-hint" role="status">
              {statusMessage || "Preferences apply only to your account."}
            </span>

            <div className="st-footer-actions">
              <button
                type="button"
                className="aq-btn aq-btn-secondary"
                onClick={handleCancel}
                disabled={!isDirty && !statusMessage}
              >
                Cancel
              </button>
              <button type="submit" className="aq-btn aq-btn-primary">
                Save changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Settings;
