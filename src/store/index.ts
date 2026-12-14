import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Lang } from '../i18n/strings';
import type { ProductSummary } from '../api/types';

const storage = createJSONStorage(() => AsyncStorage);

/* ---------- Settings ---------- */
type SettingsState = {
  lang: Lang | null; // null = follow device
  pushEnabled: boolean;
  setLang: (l: Lang) => void;
  setPushEnabled: (v: boolean) => void;
};
export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      lang: null,
      pushEnabled: true,
      setLang: (lang) => set({ lang }),
      setPushEnabled: (pushEnabled) => set({ pushEnabled }),
    }),
    { name: 'lk-settings', storage },
  ),
);

/* ---------- Bag (cart) ----------
 * The bag lives on the device for an instant, offline-friendly experience.
 * At checkout it is written into the Odoo website cart (same session cookie
 * as the checkout web view), so Odoo stays the source of truth for prices,
 * promotions, delivery and payment. */
export type CartLine = {
  productId: number; // product.product (variant) id
  templateId: number;
  name: string;
  variant?: string;
  image: string;
  price: number;
  listPrice: number;
  qty: number;
  maxQty?: number;
};
type CartState = {
  lines: CartLine[];
  add: (line: CartLine) => void;
  setQty: (productId: number, qty: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
};
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === line.productId);
          if (existing) {
            const qty = Math.min(existing.qty + line.qty, line.maxQty ?? 99);
            return { lines: s.lines.map((l) => (l.productId === line.productId ? { ...l, ...line, qty } : l)) };
          }
          return { lines: [...s.lines, line] };
        }),
      setQty: (productId, qty) =>
        set((s) => ({
          lines:
            qty <= 0
              ? s.lines.filter((l) => l.productId !== productId)
              : s.lines.map((l) => (l.productId === productId ? { ...l, qty: Math.min(qty, l.maxQty ?? 99) } : l)),
        })),
      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
    }),
    { name: 'lk-cart', storage },
  ),
);
export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty * l.price, 0);

/* ---------- Wishlist ---------- */
type WishState = {
  items: ProductSummary[];
  toggle: (p: ProductSummary) => void;
  has: (id: number) => boolean;
};
export const useWishlist = create<WishState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (p) =>
        set((s) => ({
          items: s.items.some((i) => i.id === p.id) ? s.items.filter((i) => i.id !== p.id) : [p, ...s.items],
        })),
      has: (id) => get().items.some((i) => i.id === id),
    }),
    { name: 'lk-wishlist', storage },
  ),
);

/* ---------- Session (signed-in customer) ---------- */
export type SessionUser = { uid: number; name: string; login: string; partnerId?: number };
type SessionState = {
  user: SessionUser | null;
  setUser: (u: SessionUser | null) => void;
};
export const useSession = create<SessionState>()(
  persist((set) => ({ user: null, setUser: (user) => set({ user }) }), { name: 'lk-session', storage }),
);
