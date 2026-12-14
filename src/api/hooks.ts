import { QueryClient, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { config } from '../config';
import { useSession } from '../store';
import {
  brandsFrom,
  descendantIds,
  fetchAvailability,
  fetchCatalog,
  fetchCategories,
  fetchNewArrivals,
  fetchProductDetail,
  loadCachedCatalog,
} from './catalog';
import { fetchOrders } from './account';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, refetchOnWindowFocus: false } },
});

/** Seeds the catalog from the on-device cache so the app opens instantly. */
export async function hydrateCatalog() {
  const cache = await loadCachedCatalog();
  if (cache?.products?.length) {
    queryClient.setQueryData(['catalog'], cache.products, { updatedAt: cache.at });
  }
}

export const useCatalog = () =>
  useQuery({ queryKey: ['catalog'], queryFn: fetchCatalog, staleTime: config.catalogTtlMs, gcTime: Infinity });

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: fetchCategories, staleTime: 6 * 60 * 60 * 1000 });

export const useNewArrivals = () =>
  useQuery({ queryKey: ['new-arrivals'], queryFn: () => fetchNewArrivals(12), staleTime: config.catalogTtlMs });

export function useBrands() {
  const { data } = useCatalog();
  return useMemo(() => (data ? brandsFrom(data) : []), [data]);
}

export const useProductDetail = (id: number) =>
  useQuery({ queryKey: ['product', id], queryFn: () => fetchProductDetail(id), staleTime: 5 * 60 * 1000 });

export const useAvailability = (templateId: number, combination: number[] | null) =>
  useQuery({
    queryKey: ['availability', templateId, combination],
    queryFn: () => fetchAvailability(templateId, combination ?? []),
    enabled: combination !== null,
    staleTime: 30 * 1000,
  });

export function useOrders() {
  const uid = useSession((s) => s.user?.uid);
  return useQuery({ queryKey: ['orders', uid], queryFn: fetchOrders, enabled: !!uid });
}

/**
 * Category thumbnails: most Linkem categories have no image in Odoo, so use
 * the first featured product of each category tree, falling back to Odoo's.
 */
export function useCategoryImages() {
  const { data: products } = useCatalog();
  const { data: categories } = useCategories();
  return useMemo(() => {
    const out = new Map<number, string>();
    if (!categories) return out;
    for (const c of categories) {
      const ids = descendantIds(categories, c.id);
      const hit = products?.find((p) => p.categoryIds.some((id) => ids.has(id)));
      out.set(c.id, hit?.image ?? c.image);
    }
    return out;
  }, [products, categories]);
}
