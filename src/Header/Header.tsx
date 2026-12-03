
import { useState } from "react";
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  UserRound,
  ShieldCheck,
  LogOut,
  Sun,
  Moon,
} from "lucide-react";
import "./Header.css";

type BrandDisplayMode = "logo" | "name" | "both";

type HeaderProps = {
  search: string;
  onSearchChange: (value: string) => void;
  cartCount: number;
  onCartClick: () => void;
  onLoginClick: () => void;
  isAdmin: boolean;
  isLoggedIn: boolean;
  onLogoutClick: () => void;
  brandWord1?: string;
  brandWord2?: string;
  brandWord1Color?: string;
  brandWord2Color?: string;
  logoUrl?: string;
  brandDisplayMode?: BrandDisplayMode;
  theme?: "dark" | "light";
  allowThemeSwitch?: boolean;
  onThemeToggle?: () => void;
};

export default function Header({
  search,
  onSearchChange,
  cartCount,
  onCartClick,
  onLoginClick,
  isAdmin,
  isLoggedIn,
  onLogoutClick,
  brandWord1 = "RAZZI",
  brandWord2 = "SHOP.",
  brandWord1Color = "#ffffff",
  brandWord2Color = "#e32636",
  logoUrl = "",
  brandDisplayMode = "both",
  theme = "dark",
  allowThemeSwitch = false,
  onThemeToggle,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="top-strip">
        LIVRAISON PARTOUT AU MAROC 🇲🇦 — COMMANDEZ MAINTENANT
      </div>

      <header className="header">
        <button
          type="button"
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        <a href="#home" className="logo" onClick={closeMenu}>
          {brandDisplayMode !== "name" &&
            (logoUrl ? (
              <img
                className="header-brand-image"
                src={logoUrl}
                alt="RAZZI SHOP Logo"
              />
            ) : (
              <span className="header-logo-fallback">RS</span>
            ))}

          {brandDisplayMode !== "logo" && (
            <>
              <span
                className="logo-word-one"
                style={{ color: brandWord1Color }}
              >
                {brandWord1}
              </span>

              <span
                className="logo-word-two"
                style={{ color: brandWord2Color }}
              >
                {brandWord2}
              </span>
            </>
          )}
        </a>

        <nav className={menuOpen ? "nav nav-open" : "nav"}>
          <a href="#home" onClick={closeMenu}>Accueil</a>
          <a href="#products" onClick={closeMenu}>Maillots</a>
          <a href="#clubs" onClick={closeMenu}>Clubs</a>
          <a href="#offers" onClick={closeMenu}>Promotions</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
        </nav>

        <div className="header-actions">
          {allowThemeSwitch && onThemeToggle && (
            <button
              type="button"
              className="theme-toggle-button"
              onClick={onThemeToggle}
              aria-label={
                theme === "dark"
                  ? "Switch to white mode"
                  : "Switch to dark mode"
              }
              title={theme === "dark" ? "White Mode" : "Dark Mode"}
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          )}

          {isAdmin && (
            <div className="admin-header-logo" title="RAZZI ADMIN">
              <ShieldCheck size={19} />
            </div>
          )}

          <div className="search-box">
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Rechercher..."
              aria-label="Rechercher un maillot"
            />
            <Search size={20} />
          </div>

          <button
            type="button"
            className="login-button"
            onClick={isLoggedIn ? onLogoutClick : onLoginClick}
            aria-label={isLoggedIn ? "Logout" : "Login"}
            title={isLoggedIn ? "Logout" : "Login"}
          >
            {isLoggedIn ? <LogOut size={20} /> : <UserRound size={20} />}
          </button>

          <button
            type="button"
            className="cart-button"
            onClick={onCartClick}
            aria-label={`Panier, ${cartCount} articles`}
            title="Panier"
          >
            <ShoppingBag size={20} />
            <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </header>
    </>
  );
}
