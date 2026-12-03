
import type { NavigationItem, AdminSection } from "../../adminTypes";
import { X } from "lucide-react";

type AdminSidebarProps = {
  navigation: NavigationItem[];
  activeSection: AdminSection;
  mobileMenuOpen: boolean;
  onChangeSection: (section: AdminSection) => void;
  onClose: () => void;
};

export default function AdminSidebar({
  navigation,
  activeSection,
  mobileMenuOpen,
  onChangeSection,
  onClose,
}: AdminSidebarProps) {
  return (
    <aside
      className={`admin-sidebar ${
        mobileMenuOpen ? "admin-sidebar-open" : ""
      }`}
    >
      <div className="admin-sidebar-label">MAIN MENU</div>

      <nav className="admin-navigation">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <button
              type="button"
              key={item.id}
              className={`admin-nav-item ${
                activeSection === item.id ? "active" : ""
              }`}
              onClick={() => onChangeSection(item.id)}
            >
              <Icon size={19} />

              <span>
                <strong>{item.label}</strong>
                <small>{item.description}</small>
              </span>

              {activeSection === item.id && (
                <i className="admin-nav-indicator" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="admin-sidebar-bottom">
        <div className="admin-sidebar-status">
          <span className="admin-status-dot" />
          <span>
            <strong>System Online</strong>
            <small>Supabase connected</small>
          </span>
        </div>

        <button
          type="button"
          className="admin-sidebar-exit"
          onClick={onClose}
        >
          <X size={17} />
          EXIT DASHBOARD
        </button>
      </div>
    </aside>
  );
}
