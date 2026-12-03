
export type Product = {
  id: number;
  name: string;
  team: string;
  price: number;
  oldPrice: number;
  image: string;
  images?: string[];
  tag?: string;
  sizes?: string[];
  stock?: Record<string, number>;
  name_number_enabled?: boolean;
  patch_enabled?: boolean;
};

export type CartItem = Product & {
  size: string;
  playerName: string;
  playerNumber: string;
  nameNumber: boolean;
  patch: boolean;
  nameNumberPrice: number;
  patchPrice: number;
  quantity: number;
};
