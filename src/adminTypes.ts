
import type { ChangeEvent, FormEvent } from "react";
import type { LucideIcon } from "lucide-react";

export type ShopCategory = {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
};

export type ShopLeague = {
  id: number;
  name: string;
  kind: "league" | "cup" | "national_teams";
  logo_url: string | null;
  is_active: boolean;
  sort_order: number;
};

export type ShopClub = {
  id: number;
  name: string;
  league_id: number;
  logo_url: string | null;
  is_active: boolean;
  sort_order: number;
};

export type ShopProduct = {
  id: number;
  name: string;
  team: string;
  category: string;
  price: number;
  old_price: number;
  image: string | null;
  images: string[] | null;
  tag: string | null;
  description: string | null;
  sizes: string[] | null;
  stock: Record<string, number> | null;
  promo_enabled: boolean;
  promo_price: number | null;
  promo_start: string | null;
  promo_end: string | null;
  status: string;
  publish_at: string | null;
  hide_at: string | null;
  featured: boolean;
  name_number_enabled: boolean;
  patch_enabled: boolean;
  club_id: number | null;
  league_id: number | null;
};

export type GalleryImage = {
  url: string;
  file?: File;
};

export type AdminSection =
  | "overview"
  | "orders"
  | "customers"
  | "products"
  | "categories"
  | "website"
  | "images"
  | "options"
  | "competitions";

export type NavigationItem = {
  id: AdminSection;
  label: string;
  description: string;
  icon: LucideIcon;
};

export type ProductFormValues = {
  name: string;
  team: string;
  category: string;
  price: string;
  old_price: string;
  tag: string;
  description: string;
  promo_enabled: boolean;
  promo_price: string;
  promo_start: string;
  promo_end: string;
  status: string;
  publish_at: string;
  hide_at: string;
  featured: boolean;
  name_number_enabled: boolean;
  patch_enabled: boolean;
};

export type FieldUpdater = (
  field: keyof ProductFormValues,
  value: string | boolean
) => void;

export type ProductFormProps = {
  form: ProductFormValues;
  updateField: FieldUpdater;
  categories: ShopCategory[];
  isFootballCategory: boolean;
  availableLeagues: ShopLeague[];
  availableClubs: ShopClub[];
  selectedLeagueId: string;
  selectedClubId: string;
  selectedLeague: ShopLeague | undefined;
  selectedClub: ShopClub | undefined;
  selectedSizes: string[];
  stock: Record<string, number>;
  customSize: string;
  gallery: GalleryImage[];
  editingId: number | null;
  saving: boolean;
  error: string;
  setError: (value: string) => void;
  setSelectedLeagueId: (value: string) => void;
  setSelectedClubId: (value: string) => void;
  setCustomSize: (value: string) => void;
  handleCategoryChange: (value: string) => void;
  handleLeagueChange: (value: string) => void;
  handleClubChange: (value: string) => void;
  handleTeamNameChange: (value: string) => void;
  toggleSize: (size: string) => void;
  addCustomSize: () => void;
  updateStock: (size: string, value: string) => void;
  handleImagesChange: (event: ChangeEvent<HTMLInputElement>) => void;
  removeImage: (index: number) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

export type ProductTableProps = {
  products: ShopProduct[];
  loading: boolean;
  onEdit: (product: ShopProduct) => void;
  onDelete: (id: number) => void;
};
