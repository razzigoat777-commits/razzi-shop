
import {
  Package,
  RefreshCw,
  ShoppingBag,
  Palette,
  Images,
  Trophy,
} from "lucide-react";
import type { AdminSection } from "../../adminTypes";

type AdminOverviewProps = {
  productCount: number;
  onChangeSection: (section: AdminSection) => void;
};

export default function AdminOverview({
  productCount,
  onChangeSection,
}: AdminOverviewProps) {
  return (
    <section className="admin-section">
      <div className="admin-welcome">
        <div>
          <p className="admin-eyebrow">CONTROL CENTER</p>
          <h1>
            ADMIN <span>DASHBOARD.</span>
          </h1>
          <p>Manage your football shop from one place.</p>
        </div>

        <div className="admin-icon">
          <Package size={30} />
        </div>
      </div>

      <div className="admin-section-heading">
        <div>
          <p className="admin-eyebrow">STORE SUMMARY</p>
          <h2>OVERVIEW</h2>
        </div>

        <span className="admin-section-caption">
          YOUR SHOP AT A GLANCE
        </span>
      </div>

      <div className="admin-stats">
        <div className="admin-stat-card">
          <Package size={22} />
          <span>TOTAL PRODUCTS</span>
          <strong>{productCount}</strong>
        </div>

        <div className="admin-stat-card">
          <RefreshCw size={22} />
          <span>DATABASE</span>
          <strong>SUPABASE</strong>
        </div>
      </div>

      <div className="admin-overview-grid">
        <button
          type="button"
          onClick={() => onChangeSection("products")}
          className="admin-overview-card"
        >
          <ShoppingBag size={24} />
          <strong>Manage Products</strong>
          <span>Add, edit and delete products</span>
          <b>OPEN SECTION →</b>
        </button>

        <button
          type="button"
          onClick={() => onChangeSection("website")}
          className="admin-overview-card"
        >
          <Palette size={24} />
          <strong>Website Control</strong>
          <span>Control branding and appearance</span>
          <b>OPEN SECTION →</b>
        </button>

        <button
          type="button"
          onClick={() => onChangeSection("images")}
          className="admin-overview-card"
        >
          <Images size={24} />
          <strong>Site Images</strong>
          <span>Manage website images</span>
          <b>OPEN SECTION →</b>
        </button>

        <button
          type="button"
          onClick={() => onChangeSection("competitions")}
          className="admin-overview-card"
        >
          <Trophy size={24} />
          <strong>Competitions</strong>
          <span>Manage clubs and championships</span>
          <b>OPEN SECTION →</b>
        </button>
      </div>
    </section>
  );
}
