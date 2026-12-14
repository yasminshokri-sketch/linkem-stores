import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { descendantIds, fetchQuickList, sortProducts, type SortKey } from '../api/catalog';
import { useCatalog, useCategories } from '../api/hooks';
import { ProductGrid } from '../components/ProductGrid';
import { CenterState, Chip } from '../components/ui';
import { useT } from '../i18n';
import { colors, space, type } from '../theme';

/** Product listing for a category, brand, offers or everything. Params: category, brand, offers, sort, title. */
export default function ProductList() {
  const p = useLocalSearchParams<{ category?: string; brand?: string; offers?: string; sort?: SortKey; title?: string }>();
  const { t } = useT();
  const catalog = useCatalog();
  const categories = useCategories();
  const [sort, setSort] = useState<SortKey>(p.sort ?? 'featured');
  const [saleOnly, setSaleOnly] = useState(p.offers === '1');
  const [sub, setSub] = useState<number | null>(null);

  const categoryId = p.category ? Number(p.category) : null;
  // First launch only: show the first products right away while the full catalog downloads.
  const quick = useQuery({
    queryKey: ['quick', categoryId, p.brand],
    queryFn: () => fetchQuickList({ categoryId: categoryId ?? undefined, brandId: p.brand ? Number(p.brand) : undefined }),
    enabled: !catalog.data && (!!categoryId || !!p.brand),
  });
  const children = useMemo(
    () => (categoryId && categories.data ? categories.data.filter((c) => c.parentId === categoryId) : []),
    [categoryId, categories.data],
  );

  const products = useMemo(() => {
    let list = catalog.data ?? [];
    const catRoot = sub ?? categoryId;
    if (catRoot && categories.data) {
      const ids = descendantIds(categories.data, catRoot);
      list = list.filter((x) => x.categoryIds.some((id) => ids.has(id)));
    }
    if (p.brand) list = list.filter((x) => x.brandId === Number(p.brand));
    if (saleOnly) list = list.filter((x) => x.onSale);
    return sortProducts(list, sort);
  }, [catalog.data, categories.data, categoryId, sub, p.brand, saleOnly, sort]);

  const sorts: { key: SortKey; label: string }[] = [
    { key: 'featured', label: t('sortFeatured') },
    { key: 'newest', label: t('sortNewest') },
    { key: 'priceAsc', label: t('sortPriceAsc') },
    { key: 'priceDesc', label: t('sortPriceDesc') },
  ];

  const header = (
    <View style={{ paddingBottom: space(2) }}>
      <View style={{ paddingHorizontal: space(4), paddingBottom: space(3) }}>
        <Text style={type.h1}>{p.title || t('allProducts')}</Text>
        {catalog.data ? <Text style={[type.small, { marginTop: 2 }]}>{t('items', { n: products.length })}</Text> : null}
      </View>
      {children.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label={t('allProducts')} active={sub === null} onPress={() => setSub(null)} />
          {children.map((c) => (
            <Chip key={c.id} label={c.name} active={sub === c.id} onPress={() => setSub(c.id)} />
          ))}
        </ScrollView>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label={t('onSale')} icon="pricetag-outline" active={saleOnly} onPress={() => setSaleOnly(!saleOnly)} />
        <View style={styles.divider} />
        {sorts.map((s) => (
          <Chip key={s.key} label={s.label} active={sort === s.key} onPress={() => setSort(s.key)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <Stack.Screen options={{ title: '' }} />
      {catalog.isError && !catalog.data ? (
        <CenterState icon="cloud-offline-outline" title={t('offline')} action={t('retry')} onAction={() => catalog.refetch()} />
      ) : !catalog.data && quick.data ? (
        <ProductGrid data={quick.data} header={<View style={{ paddingHorizontal: space(4), paddingBottom: space(3) }}><Text style={type.h1}>{p.title || t('allProducts')}</Text><Text style={[type.small, { marginTop: 2 }]}>{t('loadingCatalog')}</Text></View>} />
      ) : !catalog.data ? (
        <CenterState loading title={t('loadingCatalog')} />
      ) : (
        <ProductGrid data={products} header={header} empty={<CenterState icon="search-outline" title={t('noResults')} />} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { gap: space(2), paddingHorizontal: space(4), paddingBottom: space(3) },
  divider: { width: 1, backgroundColor: colors.line, marginHorizontal: 2 },
});
