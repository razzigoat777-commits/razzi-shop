
import { X } from "lucide-react";

type AdminHeaderProps = {
  onClose: () => void;
};

export default function AdminHeader({ onClose }: AdminHeaderProps) {
  return (
    <header className="admin-header">
      <div className="admin-brand">
        <span>
          RAZZI<span>SHOP.</span>
        </span>
        <small>ADMIN PANEL</small>
      </div>

      <div className="admin-header-right">
        <span className="admin-online">
          <i />
          CONTROL CENTER
        </span>

        <button
          type="button"
          className="admin-close"
          onClick={onClose}
          aria-label="Close dashboard"
        >
          <X />
        </button>
      </div>
    </header>
  );
}
