
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { User } from "@supabase/supabase-js";

import {
  ChevronRight,
  Truck,
  ShieldCheck,
  RotateCcw,
  Plus,
  Settings,
  ArrowRight,
} from "lucide-react";

import Auth from "../Auth/Auth";
import { supabase } from "../supabase";
import type { Product, CartItem } from "../types";

import Cart from "../Cart/Cart";
import Checkout from "../Checkout/Checkout";
import ProductModal from "../ProductModal/ProductModal";
import Header from "../Header/Header";
import AdminDashboard from "../AdminDashboard/AdminDashboard";
import ChampionshipBrowser from "../ChampionshipBrowser/ChampionshipBrowser";

import "./App.css";
import "./Hero.css";
import "./Products.css";
import "./CategoryNav.css";
import "./Account.css";
import "./Benefits.css";
import "./OfferBanner.css";
import "./Footer.css";
import "./ProductCustomization.css";

type StoreProduct = Product & {
  category?: string;
  league_id?: number | null;
  club_id?: number | null;
};

type ShopCategory = {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
};

type SiteSection = {
  visible: boolean;
};

type BrandingSettings = {
  word1: string;
  word2: string;
  word1Color: string;
  word2Color: string;
  logoUrl: string;
  displayMode: "logo" | "name" | "both";
  defaultTheme: "dark" | "light";
  allowThemeSwitch: boolean;
  accentColor: string;
};

type SiteContent = {
  branding: BrandingSettings;

  hero: SiteSection & {
    eyebrow: string;
    title: string;
    description: string;
    buttonText: string;
    buttonLink: string;
  };

  championships: SiteSection;

  benefits: SiteSection & {
    deliveryTitle: string;
    deliveryDescription: string;
    paymentTitle: string;
    paymentDescription: string;
    supportTitle: string;
    supportDescription: string;
  };

  products: SiteSection & {
    eyebrow: string;
    title: string;
    description: string;
    buttonText: string;
  };

  offer: SiteSection & {
    eyebrow: string;
    title: string;
    description: string;
    buttonText: string;
    buttonLink: string;
  };

  footer: SiteSection & {
    description: string;
    whatsapp: string;
    instagram: string;
    tiktok: string;
  };
};

const DEFAULT_SITE_CONTENT: SiteContent = {
  branding: {
    word1: "RAZZI",
    word2: "SHOP.",
    word1Color: "#ffffff",
    word2Color: "#e32636",
    logoUrl: "",
    displayMode: "both",
    defaultTheme: "dark",
    allowThemeSwitch: true,
    accentColor: "#e32636",
  },

  hero: {
    visible: true,
    eyebrow: "AUTHENTIC FOOTBALL JERSEYS",
    title: "WEAR THE GAME.",
    description:
      "Maillots de football des plus grands clubs et sélections. Le style. La passion. Le football.",
    buttonText: "SHOP NOW",
    buttonLink: "#products",
  },

  championships: {
    visible: true,
  },

  benefits: {
    visible: true,
    deliveryTitle: "Livraison partout",
    deliveryDescription: "Dans tout le Maroc",
    paymentTitle: "Paiement sécurisé",
    paymentDescription: "Commande en confiance",
    supportTitle: "Service client",
    supportDescription: "À votre écoute",
  },

  products: {
    visible: true,
    eyebrow: "LATEST DROP",
    title: "ICONIC KITS. FRESH LOOKS.",
    description: "Découvrez les dernières nouveautés RAZZI SHOP.",
    buttonText: "CHOOSE YOUR JERSEY",
  },

  offer: {
    visible: true,
    eyebrow: "RAZZI SHOP SPECIAL",
    title: "YOUR TEAM. YOUR PRIDE.",
    description: "La passion du sport commence ici.",
    buttonText: "SHOP NOW",
    buttonLink: "#products",
  },

  footer: {
    visible: true,
    description:
      "Votre destination pour les maillots et vêtements sportifs au Maroc.",
    whatsapp: "https://wa.me/212600000000",
    instagram: "",
    tiktok: "",
  },
};

const DEFAULT_CATEGORIES = [
  "CLUBS",
  "NATIONAL TEAMS",
  "BASKETBALL",
  "SNEAKERS",
  "ACCESSORIES",
];

const THEME_STORAGE_KEY = "razzi-shop-theme";

function normalizeCategory(value: string | null | undefined) {
  const category = (value || "CLUBS").toUpperCase().trim();

  if (category === "NATIONS" || category === "NATIONAL TEAM") {
    return "NATIONAL TEAMS";
  }

  if (category === "CLUB") return "CLUBS";
  if (category === "SHOES") return "SNEAKERS";
  if (category === "ACCESSORY") return "ACCESSORIES";

  return category;
}

function mergeSiteContent(value: unknown): SiteContent {
  const saved =
    value && typeof value === "object"
      ? (value as Partial<SiteContent>)
      : {};

  return {
    branding: {
      ...DEFAULT_SITE_CONTENT.branding,
      ...(saved.branding ?? {}),
    },

    hero: {
      ...DEFAULT_SITE_CONTENT.hero,
      ...(saved.hero ?? {}),
    },

    championships: {
      ...DEFAULT_SITE_CONTENT.championships,
      ...(saved.championships ?? {}),
    },

    benefits: {
      ...DEFAULT_SITE_CONTENT.benefits,
      ...(saved.benefits ?? {}),
    },

    products: {
      ...DEFAULT_SITE_CONTENT.products,
      ...(saved.products ?? {}),
    },

    offer: {
      ...DEFAULT_SITE_CONTENT.offer,
      ...(saved.offer ?? {}),
    },

    footer: {
      ...DEFAULT_SITE_CONTENT.footer,
      ...(saved.footer ?? {}),
    },
  };
}

function getSavedTheme(): "dark" | "light" | null {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

    if (savedTheme === "dark" || savedTheme === "light") {
      return savedTheme;
    }

    return null;
  } catch {
    return null;
  }
}

function App() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [shopCategories, setShopCategories] = useState<ShopCategory[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  const [activeCategory, setActiveCategory] = useState("ALL");
  const [selectedClub, setSelectedClub] = useState("");
  const [selectedClubId, setSelectedClubId] = useState<number | null>(null);
  const [selectedLeagueId, setSelectedLeagueId] = useState<number | null>(
    null
  );

  const [heroBackground, setHeroBackground] = useState("");
  const [heroIndex, setHeroIndex] = useState(0);

  const [siteContent, setSiteContent] = useState<SiteContent>(
    DEFAULT_SITE_CONTENT
  );

  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const isAdmin = user?.app_metadata?.role === "admin";

  const categoryNames = useMemo(
    () =>
      shopCategories
        .filter((category) => category.is_active)
        .map((category) => normalizeCategory(category.name)),
    [shopCategories]
  );

  const categories = useMemo(
    () => ["ALL", ...categoryNames],
    [categoryNames]
  );

  useEffect(() => {
    let mounted = true;

    const loadCategories = async () => {
      const { data, error } = await supabase
        .from("shop_categories")
        .select("id, name, slug, sort_order, is_active")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (!mounted) return;

      if (error) {
        console.error("Categories loading error:", error.message);

        setShopCategories(
          DEFAULT_CATEGORIES.map((name, index) => ({
            id: index + 1,
            name,
            slug: name.toLowerCase().replace(/\s+/g, "-"),
            sort_order: index + 1,
            is_active: true,
          }))
        );

        setCategoriesLoaded(true);
        return;
      }

      setShopCategories(data ?? []);
      setCategoriesLoaded(true);
    };

    void loadCategories();

    const channel = supabase
      .channel("shop-categories-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shop_categories",
        },
        () => {
          void loadCategories();
        }
      )
      .subscribe();

    window.addEventListener("focus", loadCategories);
    window.addEventListener("razzi-categories-updated", loadCategories);

    return () => {
      mounted = false;
      window.removeEventListener("focus", loadCategories);
      window.removeEventListener(
        "razzi-categories-updated",
        loadCategories
      );
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (
      activeCategory !== "ALL" &&
      categoriesLoaded &&
      !categoryNames.includes(activeCategory)
    ) {
      setActiveCategory("ALL");
    }
  }, [activeCategory, categoryNames, categoriesLoaded]);

  useEffect(() => {
    const savedAccent = siteContent.branding.accentColor;

    const validAccent =
      typeof savedAccent === "string" &&
      /^#[0-9A-Fa-f]{6}$/.test(savedAccent)
        ? savedAccent
        : "#e32636";

    document.documentElement.style.setProperty(
      "--shop-accent",
      validAccent
    );

    document.body.style.setProperty("--shop-accent", validAccent);
  }, [siteContent.branding.accentColor]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    if (!siteContent.branding.allowThemeSwitch) return;

    const nextTheme = theme === "dark" ? "light" : "dark";

    setTheme(nextTheme);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error("Theme preference saving error:", error);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setSelectedClub("");
    setSelectedClubId(null);
    setSelectedLeagueId(null);
  };

  const handleCategoryChange = (category: string) => {
    setActiveCategory(category);
    setSelectedClub("");
    setSelectedClubId(null);
    setSelectedLeagueId(null);
    setSearch("");
  };

  const handleClubSelect = (
    club: string,
    clubId: number | null = null,
    leagueId: number | null = null
  ) => {
    setSelectedClub(club);
    setSelectedClubId(clubId);
    setSelectedLeagueId(leagueId);
    setSearch("");
  };

  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        console.error("Session error:", error.message);
        setUser(null);
        return;
      }

      setUser(data.session?.user ?? null);
    };

    void loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUser(session?.user ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) setAdminOpen(false);
  }, [isAdmin]);

  useEffect(() => {
    let mounted = true;

    const loadSiteContent = async () => {
      const { data, error } = await supabase
        .from("site_content")
        .select("content")
        .eq("id", 1)
        .maybeSingle();

      if (!mounted) return;

      if (error) {
        console.error("Website content loading error:", error.message);
        return;
      }

      if (data?.content) {
        const updatedContent = mergeSiteContent(data.content);

        setSiteContent(updatedContent);

        const savedTheme = getSavedTheme();

        const selectedTheme = updatedContent.branding.allowThemeSwitch
          ? savedTheme || updatedContent.branding.defaultTheme
          : updatedContent.branding.defaultTheme;

        setTheme(selectedTheme);
      }
    };

    void loadSiteContent();

    const channel = supabase
      .channel("site-content-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "site_content",
        },
        () => {
          void loadSiteContent();
        }
      )
      .subscribe();

    window.addEventListener("focus", loadSiteContent);
    window.addEventListener("razzi-site-branding-updated", loadSiteContent);
    window.addEventListener("razzi-theme-updated", loadSiteContent);

    return () => {
      mounted = false;

      window.removeEventListener("focus", loadSiteContent);
      window.removeEventListener(
        "razzi-site-branding-updated",
        loadSiteContent
      );
      window.removeEventListener("razzi-theme-updated", loadSiteContent);

      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadProducts = async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (error) {
        console.error("Products loading error:", error.message);
        setProductsLoaded(true);
        return;
      }

      const now = new Date();

      const formattedProducts: StoreProduct[] = (data ?? [])
        .filter((item) => {
          if (item.status && item.status !== "published") return false;

          if (item.publish_at && new Date(item.publish_at) > now) {
            return false;
          }

          if (item.hide_at && new Date(item.hide_at) <= now) {
            return false;
          }

          return true;
        })
        .map((item) => {
          const promoActive =
            item.promo_enabled === true &&
            item.promo_price !== null &&
            item.promo_price !== undefined &&
            Number(item.promo_price) > 0 &&
            (!item.promo_start || new Date(item.promo_start) <= now) &&
            (!item.promo_end || new Date(item.promo_end) > now);

          return {
            id: Number(item.id),
            name: item.name,
            team: item.team,
            price: promoActive
              ? Number(item.promo_price)
              : Number(item.price),
            oldPrice: promoActive
              ? Number(item.price)
              : Number(item.old_price ?? 0),
            image: item.image ?? "",
            images: Array.isArray(item.images) ? item.images : [],
            tag: item.tag ?? undefined,
            category: normalizeCategory(item.category),

            league_id:
              item.league_id !== null &&
              item.league_id !== undefined
                ? Number(item.league_id)
                : null,

            club_id:
              item.club_id !== null &&
              item.club_id !== undefined
                ? Number(item.club_id)
                : null,

            sizes: Array.isArray(item.sizes) ? item.sizes : [],
            stock: item.stock ?? {},
            name_number_enabled: item.name_number_enabled ?? true,
            patch_enabled: item.patch_enabled ?? true,
          };
        });

      setProducts(formattedProducts);
      setProductsLoaded(true);
    };

    void loadProducts();

    return () => {
      mounted = false;
    };
  }, [adminOpen]);

  useEffect(() => {
    let mounted = true;

    const loadHeroBackground = async () => {
      const { data, error } = await supabase
        .from("site_images")
        .select("image_url")
        .eq("image_key", "hero_background")
        .maybeSingle();

      if (!mounted) return;

      if (error) {
        console.error("Hero image loading error:", error.message);
        return;
      }

      setHeroBackground(data?.image_url ?? "");
    };

    void loadHeroBackground();

    window.addEventListener(
      "razzi-hero-background-updated",
      loadHeroBackground
    );

    window.addEventListener("focus", loadHeroBackground);

    return () => {
      mounted = false;

      window.removeEventListener(
        "razzi-hero-background-updated",
        loadHeroBackground
      );

      window.removeEventListener("focus", loadHeroBackground);
    };
  }, []);

  const visibleProducts = useMemo(() => {
    if (!categoriesLoaded) return [];

    return products.filter((product) =>
      categoryNames.includes(normalizeCategory(product.category))
    );
  }, [products, categoryNames, categoriesLoaded]);

  const selectedClubProducts = useMemo(() => {
    const selectedTeam = selectedClub.trim().toLowerCase();

    if (selectedClubId !== null) {
      return visibleProducts.filter((product) => {
        const matchesId =
          product.club_id !== null &&
          product.club_id !== undefined &&
          Number(product.club_id) === selectedClubId;

        const productTeam = (product.team || "").trim().toLowerCase();

        const matchesName =
          productTeam !== "" &&
          selectedTeam !== "" &&
          (productTeam.includes(selectedTeam) ||
            selectedTeam.includes(productTeam));

        return matchesId || matchesName;
      });
    }

    if (selectedTeam !== "") {
      return visibleProducts.filter((product) => {
        const productTeam = (product.team || "").trim().toLowerCase();

        return (
          productTeam !== "" &&
          (productTeam.includes(selectedTeam) ||
            selectedTeam.includes(productTeam))
        );
      });
    }

    if (selectedLeagueId !== null) {
      return visibleProducts.filter(
        (product) =>
          product.league_id !== null &&
          product.league_id !== undefined &&
          Number(product.league_id) === selectedLeagueId
      );
    }

    return visibleProducts;
  }, [
    visibleProducts,
    selectedClub,
    selectedClubId,
    selectedLeagueId,
  ]);

  const filteredProducts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    if (searchTerm) {
      return visibleProducts.filter((product) => {
        const searchableText = [
          product.name,
          product.team,
          product.category || "",
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(searchTerm);
      });
    }

    return selectedClubProducts.filter((product) => {
      const matchesCategory =
        activeCategory === "ALL" ||
        normalizeCategory(product.category) === activeCategory;

      return matchesCategory;
    });
  }, [
    visibleProducts,
    selectedClubProducts,
    search,
    activeCategory,
  ]);

  const newProducts = useMemo(
    () =>
      visibleProducts.filter((product) =>
        (product.tag || "").toUpperCase().includes("NEW")
      ),
    [visibleProducts]
  );

  useEffect(() => {
    setHeroIndex(0);

    if (newProducts.length < 2) return;

    const interval = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % newProducts.length);
    }, 10000);

    return () => window.clearInterval(interval);
  }, [newProducts.length]);

  const heroProduct =
    newProducts.length > 0
      ? newProducts[heroIndex % newProducts.length]
      : visibleProducts[0];

  const openProduct = (product: Product) => {
    setSelectedProduct(product);
  };

  const addToCart = (item: CartItem) => {
    setCart((current) => [...current, item]);
    setSelectedProduct(null);
    setCartOpen(true);
  };

  const removeFromCart = (index: number) => {
    setCart((current) => current.filter((_, i) => i !== index));
  };

  const total = cart.reduce((sum, item) => {
    const quantity = item.quantity || 1;

    const nameNumberExtra = item.nameNumber
      ? item.nameNumberPrice || 0
      : 0;

    const patchExtra = item.patch
      ? item.patchPrice || 0
      : 0;

    return sum + (item.price + nameNumberExtra + patchExtra) * quantity;
  }, 0);

  const cartCount = cart.reduce(
    (sum, item) => sum + (item.quantity || 1),
    0
  );

  const openCheckout = () => {
    if (cart.length === 0) return;
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const content = siteContent;
  const branding = content.branding;

  return (
    <div className={`shop theme-${theme}`}>
      <Header
        search={search}
        onSearchChange={handleSearchChange}
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        onLoginClick={() => setAuthOpen(true)}
        isAdmin={isAdmin}
        isLoggedIn={!!user}
        onLogoutClick={async () => {
          const { error } = await supabase.auth.signOut();

          if (error) {
            console.error("Logout error:", error.message);
          } else {
            setAdminOpen(false);
            setAuthOpen(false);
          }
        }}
        brandWord1={branding.word1}
        brandWord2={branding.word2}
        brandWord1Color={branding.word1Color}
        brandWord2Color={branding.word2Color}
        logoUrl={branding.logoUrl}
        brandDisplayMode={branding.displayMode}
        theme={theme}
        allowThemeSwitch={branding.allowThemeSwitch}
        onThemeToggle={toggleTheme}
      />

      <nav className="shop-category-nav">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={activeCategory === category ? "active" : ""}
            onClick={() => {
              handleCategoryChange(category);

              document
                .getElementById("products")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            {category === "ALL" ? "JERSEYS" : category}
          </button>
        ))}
      </nav>

      {isAdmin && (
        <div className="account-status">
          <span>CONNECTED: {user?.email}</span>
          <span className="admin-status">ADMIN ACCESS GRANTED</span>

          <button
            type="button"
            className="admin-open-button"
            onClick={() => setAdminOpen(true)}
          >
            <Settings size={16} />
            ADMIN PANEL
          </button>
        </div>
      )}

      <main>
        {content.hero.visible && (
          <section className="hero hero-premium" id="home">
            <div className="hero-content">
              <p className="eyebrow">{content.hero.eyebrow}</p>

              <h1>
                {content.hero.title.includes(" ") ? (
                  <>
                    {content.hero.title.split(" ").slice(0, -1).join(" ")}
                    <br />
                    <span>
                      {content.hero.title.split(" ").slice(-1).join("")}
                    </span>
                  </>
                ) : (
                  <span>{content.hero.title}</span>
                )}
              </h1>

              <p className="hero-description">
                {content.hero.description}
              </p>

              <a
                href={content.hero.buttonLink || "#products"}
                className="primary-button"
              >
                {content.hero.buttonText}
                <ArrowRight size={18} />
              </a>
            </div>

            <div
              className="hero-image hero-product-showcase"
              style={
                heroBackground
                  ? {
                      backgroundImage: `linear-gradient(90deg, #090909 0%, transparent 35%), url("${heroBackground}")`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }
                  : undefined
              }
            >
              {heroProduct?.image ? (
                <img
                  className="hero-jersey-image"
                  src={heroProduct.image}
                  alt={heroProduct.name}
                  key={heroProduct.id}
                  onClick={() => heroProduct && openProduct(heroProduct)}
                  style={{ cursor: "pointer" }}
                />
              ) : (
                <div className="hero-image-placeholder">
                  <span>{branding.word1} {branding.word2}</span>
                  <strong>YOUR JERSEY</strong>
                </div>
              )}
            </div>
          </section>
        )}

        {content.championships.visible && (
          <ChampionshipBrowser
            selectedClub={selectedClub}
            activeCategory={activeCategory}
            onClubSelect={handleClubSelect}
          />
        )}

        {content.products.visible && (
          <section className="products-section" id="products">
            <div className="section-heading">
              <div>
                <h2>{content.products.title}</h2>
              </div>

              <p className="section-subtitle">
                {content.products.description}
              </p>
            </div>

            <div className="category-row">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={
                    activeCategory === category ? "category-active" : ""
                  }
                  onClick={() => handleCategoryChange(category)}
                >
                  {category === "ALL" ? "ALL PRODUCTS" : category}
                </button>
              ))}
            </div>

            {/* جميع الفئات كتستعمل نفس نظام المنتجات القابلة للشراء */}
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <article className="product-card" key={product.id}>
                  <button
                    type="button"
                    className="product-image"
                    onClick={() => openProduct(product)}
                  >
                    {product.tag && (
                      <span className="product-tag">{product.tag}</span>
                    )}

                    <img src={product.image} alt={product.team} />

                    <span className="quick-view">
                      QUICK VIEW <Plus size={15} />
                    </span>
                  </button>

                  <div className="product-info">
                    <p>{product.team}</p>
                    <h3>{product.name}</h3>

                    <div className="product-price">
                      <strong>{product.price.toFixed(2)} DH</strong>
                      {product.oldPrice > product.price && (
                        <del>{product.oldPrice.toFixed(2)} DH</del>
                      )}
                    </div>

                    <button
                      type="button"
                      className="add-button"
                      onClick={() => openProduct(product)}
                    >
                      {content.products.buttonText}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="no-results">
                {search.trim() ? (
                  productsLoaded
                    ? `NO RESULTS FOR "${search.trim().toUpperCase()}".`
                    : "LOADING PRODUCTS..."
                ) : selectedClub &&
                  productsLoaded &&
                  selectedClubProducts.length === 0 ? (
                  <div className="team-unavailable">
                    <span className="unavailable-line" />
                    <h3>NOT AVAILABLE NOW</h3>
                    <p>
                      {selectedClub.toUpperCase()} JERSEYS ARE
                      CURRENTLY UNAVAILABLE.
                    </p>
                    <span className="unavailable-line" />
                  </div>
                ) : !productsLoaded || !categoriesLoaded ? (
                  "LOADING PRODUCTS..."
                ) : products.length === 0 ? (
                  "Aucun produit pour le moment. Revenez bientôt !"
                ) : (
                  "Aucun produit trouvé dans cette catégorie."
                )}
              </div>
            )}
          </section>
        )}

        {content.benefits.visible && (
          <section className="benefits">
            <div className="benefit">
              <Truck />
              <div>
                <strong>{content.benefits.deliveryTitle}</strong>
                <small>{content.benefits.deliveryDescription}</small>
              </div>
            </div>

            <div className="benefit">
              <ShieldCheck />
              <div>
                <strong>{content.benefits.paymentTitle}</strong>
                <small>{content.benefits.paymentDescription}</small>
              </div>
            </div>

            <div className="benefit">
              <RotateCcw />
              <div>
                <strong>{content.benefits.supportTitle}</strong>
                <small>{content.benefits.supportDescription}</small>
              </div>
            </div>
          </section>
        )}

        {content.offer.visible && (
          <section className="offer-banner" id="offers">
            <div>
              <p className="eyebrow">{content.offer.eyebrow}</p>

              <h2>
                {content.offer.title.split(". ").map((part, index) => (
                  <span key={index}>
                    {index > 0 && <br />}
                    {index === 1 ? <span>{part}</span> : part}
                  </span>
                ))}
              </h2>

              <p>{content.offer.description}</p>

              <a
                href={content.offer.buttonLink || "#products"}
                className="primary-button"
              >
                {content.offer.buttonText}
                <ChevronRight size={18} />
              </a>
            </div>

            <div className="offer-mark">
              {branding.word1.slice(0, 1)}
              {branding.word2.slice(0, 1)}
              <span>.</span>
            </div>
          </section>
        )}
      </main>

      {content.footer.visible && (
        <footer id="contact">
          <div className="footer-main">
            <div>
              <a href="#home" className="logo footer-logo">
                {branding.logoUrl ? (
                  <img
                    src={branding.logoUrl}
                    alt={`${branding.word1} ${branding.word2}`}
                    className="footer-brand-image"
                  />
                ) : (
                  <>
                    <span style={{ color: branding.word1Color }}>
                      {branding.word1}
                    </span>
                    <span style={{ color: branding.word2Color }}>
                      {branding.word2}
                    </span>
                  </>
                )}
              </a>

              <p>{content.footer.description}</p>
            </div>

            <div>
              <h4>INFORMATIONS</h4>
              <a href="#home">Accueil</a>
              <a href="#products">Nos produits</a>
              <a href="#offers">Promotions</a>
            </div>

            <div>
              <h4>CONTACT</h4>

              {content.footer.whatsapp && (
                <a
                  href={content.footer.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp
                </a>
              )}

              {content.footer.instagram && (
                <a
                  href={content.footer.instagram}
                  target="_blank"
                  rel="noreferrer"
                >
                  Instagram
                </a>
              )}

              {content.footer.tiktok && (
                <a
                  href={content.footer.tiktok}
                  target="_blank"
                  rel="noreferrer"
                >
                  TikTok
                </a>
              )}
            </div>
          </div>

          <div className="footer-bottom">
            © 2026 {branding.word1} {branding.word2} ALL RIGHTS RESERVED.
            <span>MADE FOR SPORTS FANS 🇲🇦</span>
          </div>
        </footer>
      )}

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={addToCart}
        />
      )}

      {cartOpen && (
        <Cart
          cart={cart}
          total={total}
          onRemove={removeFromCart}
          onCheckout={openCheckout}
          onClose={() => setCartOpen(false)}
        />
      )}

      {checkoutOpen && (
        <Checkout
          cart={cart}
          total={total}
          onBack={() => {
            setCheckoutOpen(false);
            setCartOpen(true);
          }}
          onClose={() => setCheckoutOpen(false)}
        />
      )}

      {authOpen && <Auth onClose={() => setAuthOpen(false)} />}

      {adminOpen &&
        isAdmin &&
        createPortal(
          <AdminDashboard onClose={() => setAdminOpen(false)} />,
          document.body
        )}
    </div>
  );
}

export default App;
