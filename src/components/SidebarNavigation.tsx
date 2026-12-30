import {
  ActivityPulseIcon,
  DashboardGridIcon,
  FolderIcon,
  QueueIcon,
  ShieldIcon,
  SlidersIcon,
} from "./Icons";

interface SidebarNavigationProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

const menuItems = [
  { label: "Dashboard", Icon: DashboardGridIcon },
  { label: "Alert Queue", Icon: QueueIcon },
  { label: "Cases", Icon: FolderIcon },
  { label: "Settings", Icon: SlidersIcon },
];

function SidebarNavigation({
  activePage,
  onNavigate,
}: SidebarNavigationProps) {
  return (
    <nav className="sidebar-navigation" aria-label="Main navigation">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <ShieldIcon width={18} height={18} />
        </div>
        <div className="sidebar-brand-text">
          <h2>SENTINEL</h2>
          <span>SECURITY OPERATIONS</span>
        </div>
      </div>

      <div className="sidebar-section-label">WORKSPACE</div>

      <div className="sidebar-menu">
        {menuItems.map(({ label, Icon }) => {
          const isActive = activePage === label;
          return (
            <button
              key={label}
              type="button"
              className={`sidebar-nav-item ${isActive ? "active" : ""}`}
              onClick={() => onNavigate(label)}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon width={16} height={16} className="sidebar-nav-icon" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-status-card" aria-label="Pipeline status">
        <div className="sidebar-status-row">
          <ActivityPulseIcon width={14} height={14} className="sidebar-status-icon" />
          <span className="sidebar-status-text">Pipeline healthy</span>
        </div>
        <div className="sidebar-status-meta">SOC-01 / UTC</div>
      </div>
    </nav>
  );
}

export default SidebarNavigation;
