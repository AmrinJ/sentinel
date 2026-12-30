import { useEffect, useId, useRef, useState } from "react";
import { BellIcon, SearchIcon, UserIcon } from "./Icons";

export interface NotificationItem {
  id: string;
  title: string;
}

interface ConsoleTopBarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: (value: string) => void;
  notifications?: NotificationItem[];
  onSelectNotification?: (id: string) => void;
}

function ConsoleTopBar({
  searchValue,
  onSearchChange,
  onSearchSubmit,
  notifications = [],
  onSelectNotification,
}: ConsoleTopBarProps) {
  const [localSearch, setLocalSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const consoleSearchRef = useRef<HTMLInputElement>(null);
  const consoleSearchId = useId();

  const currentSearch = searchValue !== undefined ? searchValue : localSearch;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        consoleSearchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleInputChange = (value: string) => {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearch(value);
    }
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (onSearchSubmit && currentSearch.trim()) {
      onSearchSubmit(currentSearch.trim());
    }
  };

  return (
    <header className="aq-topbar">
      <div className="aq-breadcrumb" aria-label="Breadcrumb">
        <span className="aq-breadcrumb-parent">Security operations</span>
        <span className="aq-breadcrumb-sep">/</span>
        <span className="aq-breadcrumb-current">Triage console</span>
      </div>

      <div className="aq-topbar-actions">
        <form className="aq-console-search" onSubmit={handleFormSubmit}>
          <SearchIcon width={14} height={14} className="aq-input-icon" />
          <label htmlFor={consoleSearchId} className="sr-only">
            Search console
          </label>
          <input
            ref={consoleSearchRef}
            id={consoleSearchId}
            type="search"
            placeholder="Search console..."
            value={currentSearch}
            onChange={(e) => handleInputChange(e.target.value)}
          />
        </form>

        <kbd className="aq-kbd-badge">Ctrl K</kbd>

        <div className="aq-notification-wrap">
          <button
            type="button"
            className="aq-icon-btn"
            aria-label="Notifications"
            aria-expanded={showNotifications}
            onClick={() => setShowNotifications((prev) => !prev)}
          >
            <BellIcon width={16} height={16} />
            {notifications.length > 0 && <span className="aq-notif-dot" />}
          </button>

          {showNotifications && (
            <div
              className="aq-notif-popover"
              role="region"
              aria-label="Alert notifications"
            >
              <div className="aq-notif-header">
                <span>Critical detections</span>
                <span>{notifications.length}</span>
              </div>
              <div className="aq-notif-list">
                {notifications.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="aq-notif-item"
                    onClick={() => {
                      setShowNotifications(false);
                      onSelectNotification?.(item.id);
                    }}
                  >
                    <span className="aq-notif-id">{item.id}</span>
                    <span className="aq-notif-title">{item.title}</span>
                  </button>
                ))}
                {notifications.length === 0 && (
                  <p className="aq-notif-empty">No critical notifications.</p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="aq-user-pill">
          <span className="aq-user-avatar">
            <UserIcon width={14} height={14} />
          </span>
          <div className="aq-user-meta">
            <span className="aq-user-name">Maya Chen</span>
            <span className="aq-user-role">Tier 2 analyst</span>
          </div>
        </div>
      </div>
    </header>
  );
}

export default ConsoleTopBar;
