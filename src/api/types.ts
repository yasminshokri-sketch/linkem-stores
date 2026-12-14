export type ProductSummary = {
  id: number; // product.template id
  name: string;
  price: number;
  listPrice: number;
  onSale: boolean;
  image: string; // absolute URL
  imageLarge: string;
  url: string; // website path
  categoryIds: number[];
  brandId?: number;
  brandName?: string;
  createdAt?: string;
  promoNote?: string;
  cashOnly?: boolean;
  hideAddToCart?: boolean;
};

export type Category = {
  id: number;
  name: string;
  parentId: number | null;
  childIds: number[];
  image: string;
  cover?: string;
};

export type Brand = { id: number; name: string; count: number };

export type VariantAttribute = {
  name: string;
  values: { id: number; name: string }[];
};

export type ProductDetail = ProductSummary & {
  description: string;
  gallery: string[];
  attributes: VariantAttribute[]; // only attributes with a real choice (2+ values)
  fixedValueIds: number[]; // single-value attributes that still form part of the combination
  defaults: Record<string, number>; // the website's pre-selected value per attribute
  exclusions: Record<string, number[]>;
};

export type Availability = {
  productId: number | false;
  displayName: string;
  possible: boolean;
  price: number;
  listPrice: number;
  onSale: boolean;
  freeQty: number;
  inStock: boolean;
  inStoreStock: boolean;
  allowOutOfStock: boolean;
  hasStockNotification: boolean;
  promoNote?: string;
  cashOnly?: boolean;
  image?: string;
};

export type Order = {
  id: number;
  name: string;
  date: string;
  state: string;
  total: number;
  itemCount: number;
  accessUrl?: string;
};
