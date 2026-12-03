
import NationalTeamsArchive from "../NationalTeamsArchive/NationalTeamsArchive";
import KitArchive from "../KitArchive/KitArchive";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Tags,
  Users,
  Globe,
  Images,
  Trophy,
  Settings,
  Menu,
  X,
  LogOut,
  RefreshCw,
  TrendingUp,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Activity,
  Plus,
  Search,
  Archive,
} from "lucide-react";

import { supabase } from "../supabase";

import Orders from "../Orders/Orders";
import Customers from "../Customers/Customers";
import ShopCategories from "../ShopCategories/ShopCategories";
import WebsiteControl from "../WebsiteControl/WebsiteControl";
import SiteImages from "../SiteImages/SiteImages";
import ClubsChampionships from "../ClubsChampionships/ClubsChampionships";
import ProductOptionsSettings from "../ProductOptionsSettings/ProductOptionsSettings";

import ProductForm from "./ProductForm";
import ProductTable from "./ProductTable/ProductTable";

import type {
  AdminSection,
  GalleryImage,
  ProductFormValues,
  ShopCategory,
  ShopClub,
  ShopLeague,
  ShopProduct,
} from "../adminTypes";

import "./AdminDashboard.css";

type DashboardSection =
  | AdminSection
  | "kit-archive"
  | "national-teams";

type AdminDashboardProps = {
  onClose: () => void;
};

type OrderRow = {
  id: number;
  order_number: string | null;
  customer_name: string | null;
  total: number | null;
  delivery_status: string | null;
  payment_status: string | null;
  created_at: string;
};

const navigation = [
  { id: "overview" as const, label: "Overview", description: "Vue générale", icon: LayoutDashboard },
  { id: "orders" as const, label: "Orders", description: "Gestion des commandes", icon: ShoppingBag },
  { id: "products" as const, label: "Products", description: "Catalogue et stock", icon: Package },
  { id: "categories" as const, label: "Categories", description: "Organisation du shop", icon: Tags },
  { id: "customers" as const, label: "Customers", description: "Gestion des clients", icon: Users },
  { id: "website" as const, label: "Website Control", description: "Personnalisation du site", icon: Globe },
  { id: "images" as const, label: "Site Images", description: "Images et visuels", icon: Images },
  { id: "competitions" as const, label: "Clubs & Competitions", description: "Clubs et championnats", icon: Trophy },
  { id: "kit-archive" as const, label: "Kit Archive", description: "Historical football kits", icon: Archive },
  { id: "national-teams" as const, label: "National Teams", description: "National teams historical kits", icon: Globe },
  { id: "options" as const, label: "Product Options", description: "Options et personnalisation", icon: Settings },
];

const money = (value: number) =>
  `${value.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} DH`;

const emptyForm: ProductFormValues = {
  name: "",
  team: "",
  category: "",
  price: "",
  old_price: "",
  tag: "",
  description: "",
  promo_enabled: false,
  promo_price: "",
  promo_start: "",
  promo_end: "",
  status: "published",
  publish_at: "",
  hide_at: "",
  featured: false,
  name_number_enabled: true,
  patch_enabled: false,
};

const defaultSizes = ["S", "M", "L", "XL"];

function toDateTimeLocal(value: string | null | undefined) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function toDatabaseDate(value: string) {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function getStoragePath(url: string) {
  const marker = "/storage/v1/object/public/product-images/";

  try {
    const index = url.indexOf(marker);
    if (index === -1) return null;

    return decodeURIComponent(url.slice(index + marker.length).split("?")[0]);
  } catch {
    return null;
  }
}

function isFootballCategoryName(category: string) {
  const value = category.toLowerCase();

  return (
    value.includes("football") ||
    value.includes("club") ||
    value.includes("national") ||
    value.includes("jersey") ||
    value.includes("maillot") ||
    value.includes("team") ||
    value.includes("equipe")
  );
}

function AdminDashboard({ onClose }: AdminDashboardProps) {
  const [activeSection, setActiveSection] = useState<DashboardSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ShopProduct[]>([]);

  const [ordersError, setOrdersError] = useState("");
  const [productsError, setProductsError] = useState("");

  // Product management
  const [categories, setCategories] = useState<ShopCategory[]>([]);
  const [leagues, setLeagues] = useState<ShopLeague[]>([]);
  const [clubs, setClubs] = useState<ShopClub[]>([]);

  const [productsLoading, setProductsLoading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productError, setProductError] = useState("");
  const [productSearch, setProductSearch] = useState("");

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState<ProductFormValues>(emptyForm);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(defaultSizes);
  const [stock, setStock] = useState<Record<string, number>>({
    S: 0,
    M: 0,
    L: 0,
    XL: 0,
  });

  const [customSize, setCustomSize] = useState("");
  const [gallery, setGallery] = useState<GalleryImage[]>([]);

  const [selectedLeagueId, setSelectedLeagueId] = useState("");
  const [selectedClubId, setSelectedClubId] = useState("");

  const activeItem = useMemo(
    () => navigation.find((item) => item.id === activeSection),
    [activeSection]
  );

  const selectedLeague = useMemo(
    () => leagues.find((league) => String(league.id) === selectedLeagueId),
    [leagues, selectedLeagueId]
  );

  const selectedClub = useMemo(
    () => clubs.find((club) => String(club.id) === selectedClubId),
    [clubs, selectedClubId]
  );

  const availableLeagues = useMemo(
    () => leagues,
    [leagues]
  );

  const availableClubs = useMemo(
    () =>
      selectedLeagueId
        ? clubs.filter((club) => String(club.league_id) === selectedLeagueId)
        : [],
    [clubs, selectedLeagueId]
  );

  const isFootballCategory = useMemo(
    () => isFootballCategoryName(form.category),
    [form.category]
  );

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();

    if (!query) return products;

    return products.filter((product) =>
      [
        product.name,
        product.team,
        product.category,
        product.tag,
        String(product.id),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [products, productSearch]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setOrdersError("");
    setProductsError("");

    const [ordersResult, productsResult] = await Promise.all([
      supabase
        .from("shop_orders")
        .select(
          "id, order_number, customer_name, total, delivery_status, payment_status, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(1000),

      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (ordersResult.error) {
      setOrdersError(ordersResult.error.message);
      setOrders([]);
    } else {
      setOrders((ordersResult.data ?? []) as OrderRow[]);
    }

    if (productsResult.error) {
      setProductsError(productsResult.error.message);
      setProducts([]);
    } else {
      setProducts((productsResult.data ?? []) as ShopProduct[]);
    }

    setLastUpdated(new Date());
    setLoading(false);
  }, []);

  const loadProductOptions = useCallback(async () => {
    const [categoriesResult, leaguesResult, clubsResult] = await Promise.all([
      supabase
        .from("shop_categories")
        .select("*")
        .order("sort_order", { ascending: true }),

      supabase
        .from("shop_leagues")
        .select("*")
        .order("sort_order", { ascending: true }),

      supabase
        .from("shop_clubs")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    if (!categoriesResult.error) {
      setCategories((categoriesResult.data ?? []) as ShopCategory[]);
    }

    if (!leaguesResult.error) {
      setLeagues((leaguesResult.data ?? []) as ShopLeague[]);
    }

    if (!clubsResult.error) {
      setClubs((clubsResult.data ?? []) as ShopClub[]);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    void loadProductOptions();

    const channel = supabase
      .channel("razzi-admin-dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shop_orders" },
        () => void loadDashboard()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => void loadDashboard()
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadDashboard, loadProductOptions]);

  const stats = useMemo(() => {
    const collectedRevenue = orders
      .filter(
        (order) =>
          order.payment_status === "paid" &&
          order.delivery_status !== "cancelled" &&
          order.delivery_status !== "returned"
      )
      .reduce((sum, order) => sum + Number(order.total ?? 0), 0);

    const pendingOrders = orders.filter(
      (order) =>
        !order.delivery_status ||
        order.delivery_status === "new" ||
        order.delivery_status === "confirmed"
    ).length;

    const deliveredOrders = orders.filter(
      (order) => order.delivery_status === "delivered"
    ).length;

    const lowStockProducts = products.filter((product) => {
      const productStock = product.stock ?? {};
      return Object.values(productStock).some(
        (quantity) => Number(quantity) <= 5
      );
    }).length;

    return {
      orderCount: orders.length,
      productCount: products.length,
      customerCount: new Set(
        orders
          .map((order) => order.customer_name?.trim().toLowerCase())
          .filter(Boolean)
      ).size,
      collectedRevenue,
      pendingOrders,
      deliveredOrders,
      lowStockProducts,
    };
  }, [orders, products]);

  const chooseSection = (section: DashboardSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const updateField = (field: keyof ProductFormValues, value: string | boolean) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetProductForm = () => {
    setForm({
      ...emptyForm,
      category: categories.find((category) => category.is_active)?.name ?? "",
    });

    setSelectedSizes(defaultSizes);
    setStock({ S: 0, M: 0, L: 0, XL: 0 });
    setCustomSize("");
    setGallery([]);
    setSelectedLeagueId("");
    setSelectedClubId("");
    setEditingId(null);
    setProductError("");
  };

  const openNewProduct = () => {
    resetProductForm();
    setShowProductForm(true);
  };

  const openEditProduct = (product: ShopProduct) => {
    setEditingId(product.id);

    setForm({
      name: product.name ?? "",
      team: product.team ?? "",
      category: product.category ?? "",
      price: String(product.price ?? ""),
      old_price: String(product.old_price ?? ""),
      tag: product.tag ?? "",
      description: product.description ?? "",
      promo_enabled: Boolean(product.promo_enabled),
      promo_price:
        product.promo_price === null || product.promo_price === undefined
          ? ""
          : String(product.promo_price),
      promo_start: toDateTimeLocal(product.promo_start),
      promo_end: toDateTimeLocal(product.promo_end),
      status: product.status ?? "published",
      publish_at: toDateTimeLocal(product.publish_at),
      hide_at: toDateTimeLocal(product.hide_at),
      featured: Boolean(product.featured),
      name_number_enabled: Boolean(product.name_number_enabled),
      patch_enabled: Boolean(product.patch_enabled),
    });

    const sizes = Array.isArray(product.sizes) ? product.sizes : [];
    setSelectedSizes(sizes);

    setStock(
      product.stock && typeof product.stock === "object"
        ? product.stock
        : {}
    );

    setGallery(
      (Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
          ? [product.image]
          : []
      ).map((url) => ({ url }))
    );

    setSelectedLeagueId(
      product.league_id ? String(product.league_id) : ""
    );
    setSelectedClubId(
      product.club_id ? String(product.club_id) : ""
    );

    setCustomSize("");
    setProductError("");
    setShowProductForm(true);
  };

  const handleCategoryChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      category: value,
    }));

    if (!isFootballCategoryName(value)) {
      setSelectedLeagueId("");
      setSelectedClubId("");
    }
  };

  const handleLeagueChange = (value: string) => {
    setSelectedLeagueId(value);
    setSelectedClubId("");
  };

  const handleClubChange = (value: string) => {
    setSelectedClubId(value);

    if (value) {
      const club = clubs.find((item) => String(item.id) === value);

      if (club) {
        setForm((previous) => ({
          ...previous,
          team: club.name,
        }));
      }
    }
  };

  const handleTeamNameChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      team: value,
    }));
  };

  // FIX: Update sizes and stock separately.
  // This avoids updating one React state from inside another state updater.
  const toggleSize = (size: string) => {
    const isSelected = selectedSizes.includes(size);

    setSelectedSizes((previous) =>
      isSelected
        ? previous.filter((item) => item !== size)
        : [...previous, size]
    );

    setStock((previous) => {
      const next = { ...previous };

      if (isSelected) {
        delete next[size];
      } else {
        next[size] = next[size] ?? 0;
      }

      return next;
    });

    setProductError("");
  };

  const addCustomSize = () => {
    const value = customSize.trim().toUpperCase();

    if (!value) return;

    if (selectedSizes.some((size) => size.toUpperCase() === value)) {
      setProductError("This size already exists.");
      return;
    }

    setSelectedSizes((previous) => [...previous, value]);
    setStock((previous) => ({
      ...previous,
      [value]: 0,
    }));
    setCustomSize("");
    setProductError("");
  };

  const updateStock = (size: string, value: string) => {
    const parsed = value === "" ? 0 : Number(value);

    setStock((previous) => ({
      ...previous,
      [size]: Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0,
    }));
  };

  const handleImagesChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (files.length === 0) return;

    const remaining = 8 - gallery.length;

    if (remaining <= 0) {
      setProductError("You can upload a maximum of 8 images.");
      return;
    }

    const accepted: GalleryImage[] = [];

    for (const file of files.slice(0, remaining)) {
      if (!file.type.startsWith("image/")) {
        setProductError(`${file.name} is not a valid image.`);
        continue;
      }

      if (file.size > 5 * 1024 * 1024) {
        setProductError(`${file.name} exceeds the 5 MB limit.`);
        continue;
      }

      accepted.push({
        url: URL.createObjectURL(file),
        file,
      });
    }

    if (accepted.length > 0) {
      setGallery((previous) => [...previous, ...accepted]);
      setProductError("");
    }
  };

  const removeImage = (index: number) => {
    setGallery((previous) => {
      const item = previous[index];

      if (item?.file) {
        URL.revokeObjectURL(item.url);
      }

      return previous.filter((_, currentIndex) => currentIndex !== index);
    });
  };

  const cleanupStorageImages = async (urls: string[]) => {
    const paths = urls
      .map(getStoragePath)
      .filter((path): path is string => Boolean(path));

    if (paths.length === 0) return;

    const { error } = await supabase.storage
      .from("product-images")
      .remove(paths);

    if (error) {
      console.warn("Could not clean up old product images:", error.message);
    }
  };

  const handleProductSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (savingProduct) return;

    const price = Number(form.price);
    const oldPrice = form.old_price.trim() ? Number(form.old_price) : 0;
    const promoPrice = form.promo_price.trim()
      ? Number(form.promo_price)
      : null;

    if (!form.name.trim() || !form.team.trim() || !form.category.trim()) {
      setProductError("Please complete the product name, team and category.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setProductError("Please enter a valid product price.");
      return;
    }

    if (form.old_price.trim() && (!Number.isFinite(oldPrice) || oldPrice < 0)) {
      setProductError("Please enter a valid old price.");
      return;
    }

    if (selectedSizes.length === 0) {
      setProductError("Choose at least one available size.");
      return;
    }

    if (
      form.promo_enabled &&
      (promoPrice === null || !Number.isFinite(promoPrice) || promoPrice < 0)
    ) {
      setProductError("Enter a valid promotion price.");
      return;
    }

    if (form.promo_enabled && promoPrice !== null && promoPrice > price) {
      setProductError("Promotion price cannot be higher than the normal price.");
      return;
    }

    if (
      form.promo_start &&
      form.promo_end &&
      new Date(form.promo_start).getTime() >= new Date(form.promo_end).getTime()
    ) {
      setProductError("Promotion end date must be after the start date.");
      return;
    }

    if (
      form.publish_at &&
      form.hide_at &&
      new Date(form.publish_at).getTime() >= new Date(form.hide_at).getTime()
    ) {
      setProductError("Hide date must be after the publication date.");
      return;
    }

    setSavingProduct(true);
    setProductError("");

    const oldProduct = editingId === null
      ? null
      : products.find((product) => product.id === editingId) ?? null;

    const uploadedUrls: string[] = [];
    const finalUrls: string[] = [];

    try {
      for (let index = 0; index < gallery.length; index += 1) {
        const item = gallery[index];

        if (!item.file) {
          finalUrls.push(item.url);
          continue;
        }

        const extension = item.file.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `products/${Date.now()}-${index}-${Math.random()
          .toString(36)
          .slice(2)}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(filePath, item.file, {
            cacheControl: "3600",
            upsert: false,
            contentType: item.file.type,
          });

        if (uploadError) {
          throw new Error(`Image upload failed: ${uploadError.message}`);
        }

        const { data: publicUrlData } = supabase.storage
          .from("product-images")
          .getPublicUrl(filePath);

        uploadedUrls.push(publicUrlData.publicUrl);
        finalUrls.push(publicUrlData.publicUrl);
      }

      const payload = {
        name: form.name.trim(),
        team: form.team.trim(),
        category: form.category,
        price,
        old_price: oldPrice,
        image: finalUrls[0] ?? null,
        images: finalUrls,
        tag: form.tag.trim() || null,
        description: form.description.trim() || null,
        sizes: selectedSizes,
        stock: Object.fromEntries(
          selectedSizes.map((size) => [
            size,
            Math.max(0, Number(stock[size] ?? 0)),
          ])
        ),
        promo_enabled: form.promo_enabled,
        promo_price: form.promo_enabled ? promoPrice : null,
        promo_start: form.promo_enabled ? toDatabaseDate(form.promo_start) : null,
        promo_end: form.promo_enabled ? toDatabaseDate(form.promo_end) : null,
        status: form.status,
        publish_at: toDatabaseDate(form.publish_at),
        hide_at: toDatabaseDate(form.hide_at),
        featured: form.featured,
        name_number_enabled: form.name_number_enabled,
        patch_enabled: form.patch_enabled,
        league_id: selectedLeagueId ? Number(selectedLeagueId) : null,
        club_id: selectedClubId ? Number(selectedClubId) : null,
      };

      const result = editingId === null
        ? await supabase.from("products").insert(payload).select().single()
        : await supabase
            .from("products")
            .update(payload)
            .eq("id", editingId)
            .select()
            .single();

      if (result.error) {
        throw new Error(result.error.message);
      }

      if (oldProduct) {
        const previousUrls = [
          ...(Array.isArray(oldProduct.images) ? oldProduct.images : []),
          ...(oldProduct.image ? [oldProduct.image] : []),
        ];

        const newUrlSet = new Set(finalUrls);
        const replacedUrls = [...new Set(previousUrls)].filter(
          (url) => !newUrlSet.has(url)
        );

        await cleanupStorageImages(replacedUrls);
      }

      gallery.forEach((item) => {
        if (item.file) URL.revokeObjectURL(item.url);
      });

      setShowProductForm(false);
      resetProductForm();

      await loadDashboard();
    } catch (error) {
      await cleanupStorageImages(uploadedUrls);

      setProductError(
        error instanceof Error
          ? error.message
          : "An unexpected error occurred while saving the product."
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const deleteProduct = async (id: number) => {
    const product = products.find((item) => item.id === id);

    if (!product) return;

    const confirmed = window.confirm(
      `Delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setProductsLoading(true);
    setProductsError("");

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setProductsError(error.message);
      setProductsLoading(false);
      return;
    }

    const imageUrls = [
      ...(Array.isArray(product.images) ? product.images : []),
      ...(product.image ? [product.image] : []),
    ];

    await cleanupStorageImages([...new Set(imageUrls)]);
    await loadDashboard();
    setProductsLoading(false);
  };

  const renderOverview = () => (
    <div className="rd-overview">
      <div className="rd-welcome">
        <div>
          <span className="rd-eyebrow">RAZZI SHOP / CONTROL CENTER</span>
          <h2>Welcome back, Admin.</h2>
          <p>Voici un aperçu de l'activité de votre boutique.</p>
        </div>

        <button
          className="rd-refresh"
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? "rd-spinning" : ""} />
          Refresh data
        </button>
      </div>

      <div className="rd-stats-grid">
        <article className="rd-stat-card">
          <div className="rd-stat-top">
            <span>Total Revenue</span>
            <span className="rd-stat-icon red"><TrendingUp size={19} /></span>
          </div>
          <strong>{loading ? "—" : money(stats.collectedRevenue)}</strong>
          <small>Commandes payées uniquement</small>
        </article>

        <article className="rd-stat-card">
          <div className="rd-stat-top">
            <span>Total Orders</span>
            <span className="rd-stat-icon"><ShoppingBag size={19} /></span>
          </div>
          <strong>{loading ? "—" : stats.orderCount}</strong>
          <small>Commandes enregistrées</small>
        </article>

        <article className="rd-stat-card">
          <div className="rd-stat-top">
            <span>Products</span>
            <span className="rd-stat-icon"><Package size={19} /></span>
          </div>
          <strong>{loading ? "—" : stats.productCount}</strong>
          <small>Produits enregistrés</small>
        </article>

        <article className="rd-stat-card">
          <div className="rd-stat-top">
            <span>Customers</span>
            <span className="rd-stat-icon"><Users size={19} /></span>
          </div>
          <strong>{loading ? "—" : stats.customerCount}</strong>
          <small>Clients identifiés par nom</small>
        </article>
      </div>

      <div className="rd-secondary-grid">
        <article className="rd-info-card">
          <div className="rd-card-heading">
            <div>
              <span className="rd-eyebrow">ORDER MANAGEMENT</span>
              <h3>Order overview</h3>
            </div>
            <ShoppingBag size={20} />
          </div>

          <div className="rd-mini-stat">
            <span><Clock3 size={16} /> Pending orders</span>
            <strong>{loading ? "—" : stats.pendingOrders}</strong>
          </div>

          <div className="rd-mini-stat">
            <span><CheckCircle2 size={16} /> Delivered orders</span>
            <strong>{loading ? "—" : stats.deliveredOrders}</strong>
          </div>

          <button type="button" className="rd-text-link" onClick={() => chooseSection("orders")}>
            Manage orders <ChevronRight size={16} />
          </button>
        </article>

        <article className="rd-info-card">
          <div className="rd-card-heading">
            <div>
              <span className="rd-eyebrow">INVENTORY CONTROL</span>
              <h3>Stock alerts</h3>
            </div>
            <AlertTriangle size={20} />
          </div>

          <div className="rd-stock-number">{loading ? "—" : stats.lowStockProducts}</div>
          <p className="rd-muted">Produits ayant au moins une taille avec 5 unités ou moins.</p>

          <button type="button" className="rd-text-link" onClick={() => chooseSection("products")}>
            Check inventory <ChevronRight size={16} />
          </button>
        </article>
      </div>

      <article className="rd-table-card">
        <div className="rd-card-heading">
          <div>
            <span className="rd-eyebrow">LATEST ACTIVITY</span>
            <h3>Recent orders</h3>
          </div>
          <button type="button" className="rd-text-link" onClick={() => chooseSection("orders")}>
            View all <ChevronRight size={16} />
          </button>
        </div>

        {ordersError && <div className="rd-error">Erreur commandes : {ordersError}</div>}
        {productsError && <div className="rd-error">Erreur produits : {productsError}</div>}

        {loading ? (
          <div className="rd-empty">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="rd-empty">Aucune commande pour le moment.</div>
        ) : (
          <div className="rd-table-scroll">
            <table className="rd-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 7).map((order) => (
                  <tr key={order.id}>
                    <td>#{order.order_number || order.id}</td>
                    <td>{order.customer_name || "Client"}</td>
                    <td>{new Date(order.created_at).toLocaleDateString("fr-FR")}</td>
                    <td>{money(Number(order.total ?? 0))}</td>
                    <td>
                      <span className={`rd-status rd-status-${(order.delivery_status || "new").toLowerCase()}`}>
                        {order.delivery_status || "new"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </div>
  );

  const renderProducts = () => (
    <div className="rd-products-section">
      <div className="rd-welcome">
        <div>
          <span className="rd-eyebrow">CATALOGUE MANAGEMENT</span>
          <h2>Products</h2>
          <p>Manage your products, prices, images and inventory.</p>
        </div>

        {!showProductForm && (
          <button
            type="button"
            className="rd-refresh"
            onClick={openNewProduct}
            disabled={categories.filter((category) => category.is_active).length === 0}
          >
            <Plus size={17} />
            Add product
          </button>
        )}
      </div>

      {productsError && <div className="rd-error">{productsError}</div>}

      {showProductForm ? (
        <ProductForm
          form={form}
          updateField={updateField}
          categories={categories.filter((category) => category.is_active)}
          isFootballCategory={isFootballCategory}
          availableLeagues={availableLeagues}
          availableClubs={availableClubs}
          selectedLeagueId={selectedLeagueId}
          selectedClubId={selectedClubId}
          selectedLeague={selectedLeague}
          selectedClub={selectedClub}
          selectedSizes={selectedSizes}
          stock={stock}
          customSize={customSize}
          gallery={gallery}
          editingId={editingId}
          saving={savingProduct}
          error={productError}
          setError={setProductError}
          setSelectedLeagueId={setSelectedLeagueId}
          setSelectedClubId={setSelectedClubId}
          setCustomSize={setCustomSize}
          handleCategoryChange={handleCategoryChange}
          handleLeagueChange={handleLeagueChange}
          handleClubChange={handleClubChange}
          handleTeamNameChange={handleTeamNameChange}
          toggleSize={toggleSize}
          addCustomSize={addCustomSize}
          updateStock={updateStock}
          handleImagesChange={handleImagesChange}
          removeImage={removeImage}
          onSubmit={handleProductSubmit}
          onCancel={() => {
            if (savingProduct) return;

            gallery.forEach((item) => {
              if (item.file) URL.revokeObjectURL(item.url);
            });

            setShowProductForm(false);
            resetProductForm();
          }}
        />
      ) : (
        <>
          <div className="rd-product-toolbar">
            <div className="rd-product-search">
              <Search size={17} />
              <input
                type="search"
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="Search products, teams, categories..."
              />
            </div>

            <div className="rd-product-count">
              {filteredProducts.length} PRODUCTS
            </div>
          </div>

          {categories.filter((category) => category.is_active).length === 0 && (
            <div className="rd-error">
              No active categories found. Add or activate a category before creating a product.
            </div>
          )}

          <ProductTable
            products={filteredProducts}
            loading={loading || productsLoading}
            onEdit={openEditProduct}
            onDelete={(id: number) => void deleteProduct(id)}
          />
        </>
      )}
    </div>
  );

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return renderOverview();

      case "orders":
        return <Orders />;

      case "customers":
        return <Customers />;

      case "categories":
        return <ShopCategories />;

      case "website":
        return <WebsiteControl />;

      case "images":
        return <SiteImages />;

      case "competitions":
        return <ClubsChampionships />;

      case "kit-archive":
        return <KitArchive />;

      case "national-teams":
        return <NationalTeamsArchive />;

      case "options":
        return <ProductOptionsSettings />;

      case "products":
        return renderProducts();

      default:
        return null;
    }
  };

  return (
    <div className="razzi-dashboard">
      <div className="rd-mobile-top">
        <button
          type="button"
          className="rd-icon-button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={21} />
        </button>

        <strong>RAZZI <span>SHOP.</span></strong>

        <button
          type="button"
          className="rd-icon-button"
          onClick={onClose}
          aria-label="Close dashboard"
        >
          <X size={21} />
        </button>
      </div>

      {mobileMenuOpen && (
        <button
          type="button"
          className="rd-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close menu"
        />
      )}

      <aside className={`rd-sidebar ${mobileMenuOpen ? "open" : ""}`}>
        <div className="rd-brand">
          <div className="rd-brand-mark">R</div>

          <div>
            <strong>RAZZI <span>SHOP.</span></strong>
            <small>ADMIN CONTROL CENTER</small>
          </div>

          <button
            type="button"
            className="rd-sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="rd-nav-label">MAIN MENU</div>

        <nav className="rd-navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;

            return (
              <button
                type="button"
                key={item.id}
                className={`rd-nav-item ${active ? "active" : ""}`}
                onClick={() => chooseSection(item.id)}
              >
                <Icon size={18} />

                <span>
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                </span>

                {active && <span className="rd-active-indicator" />}
              </button>
            );
          })}
        </nav>

        <div className="rd-sidebar-bottom">
          <div className="rd-system-status">
            <span className="rd-online-dot" />
            <div>
              <strong>Dashboard active</strong>
              <small>RAZZI SHOP MANAGEMENT</small>
            </div>
          </div>

          <button type="button" className="rd-exit-button" onClick={onClose}>
            <LogOut size={17} />
            Exit dashboard
          </button>
        </div>
      </aside>

      <div className="rd-main">
        <header className="rd-topbar">
          <div>
            <span className="rd-topbar-label">RAZZI SHOP / ADMIN</span>
            <h1>{activeItem?.label || "Dashboard"}</h1>
          </div>

          <div className="rd-topbar-actions">
            <div className="rd-live-status">
              <span className="rd-online-dot" />
              Supabase data
            </div>

            <button
              type="button"
              className="rd-refresh rd-top-refresh"
              onClick={() => void loadDashboard()}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? "rd-spinning" : ""} />
              Refresh
            </button>

            <button type="button" className="rd-close-button" onClick={onClose}>
              <X size={17} />
              Close
            </button>
          </div>
        </header>

        <main className="rd-content">{renderSection()}</main>

        <footer className="rd-footer">
          <span>© 2026 RAZZI SHOP</span>
          <span>
            <Activity size={13} />
            {lastUpdated
              ? `Last update: ${lastUpdated.toLocaleTimeString("fr-FR")}`
              : "Waiting for data"}
          </span>
        </footer>
      </div>
    </div>
  );
}

export default AdminDashboard;
