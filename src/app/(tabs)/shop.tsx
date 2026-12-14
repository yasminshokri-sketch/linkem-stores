import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBrands, useCatalog, useCategories, useCategoryImages } from '../../api/hooks';
import { descendantIds } from '../../api/catalog';
import { CenterState, Chip } from '../../components/ui';
import { useT } from '../../i18n';
import { colors, radius, space, type } from '../../theme';

export default function Shop() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'categories' | 'brands'>(params.tab === 'brands' ? 'brands' : 'categories');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, isRTL } = useT();
  const categories = useCategories();
  const catalog = useCatalog();
  const brands = useBrands();
  const catImages = useCategoryImages();

  const counts = useMemo(() => {
    const out = new Map<number, number>();
    if (!categories.data || !catalog.data) return out;
    for (const c of categories.data) {
      const ids = descendantIds(categories.data, c.id);
      out.set(c.id, catalog.data.filter((p) => p.categoryIds.some((id) => ids.has(id))).length);
    }
    return out;
  }, [categories.data, catalog.data]);

  // Show top-level categories with their sub-categories indented underneath.
  const rows = useMemo(() => {
    const all = categories.data ?? [];
    const out: { id: number; name: string; image: string; depth: number }[] = [];
    const add = (parent: number | null, depth: number) =>
      all
        .filter((c) => c.parentId === parent)
        .forEach((c) => {
          out.push({ id: c.id, name: c.name, image: c.image, depth });
          if (depth < 1) add(c.id, depth + 1);
        });
    add(null, 0);
    return out;
  }, [categories.data]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.white, paddingTop: insets.top }}>
      <View style={styles.header}>
        <Text style={type.h1}>{t('tabShop')}</Text>
        <Pressable onPress={() => router.push('/search')} hitSlop={10}>
          <Ionicons name="search" size={24} color={colors.ink} />
        </Pressable>
      </View>
      <View style={styles.tabs}>
        <Chip label={t('categories')} active={tab === 'categories'} onPress={() => setTab('categories')} />
        <Chip label={t('brands')} active={tab === 'brands'} onPress={() => setTab('brands')} />
        <Chip label={t('allProducts')} onPress={() => router.push({ pathname: '/list', params: { title: t('allProducts') } })} />
      </View>

      {tab === 'categories' ? (
        categories.isError && !categories.data ? (
          <CenterState icon="cloud-offline-outline" title={t('offline')} action={t('retry')} onAction={() => categories.refetch()} />
        ) : !categories.data ? (
          <CenterState loading />
        ) : (
          <FlatList
            data={rows}
            keyExtractor={(r) => String(r.id)}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.row, { paddingStart: space(4) + item.depth * space(8) }, pressed && { backgroundColor: colors.surface }]}
                onPress={() => router.push({ pathname: '/list', params: { category: String(item.id), title: item.name } })}
              >
                {item.depth === 0 ? (
                  <View style={styles.thumb}>
                    <Image source={{ uri: catImages.get(item.id) ?? item.image }} style={{ width: 40, height: 40 }} contentFit="contain" />
                  </View>
                ) : null}
                <Text style={[item.depth === 0 ? type.h3 : type.body, { flex: 1 }]}>{item.name}</Text>
                {counts.get(item.id) ? <Text style={type.small}>{counts.get(item.id)}</Text> : null}
                <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.faint} />
              </Pressable>
            )}
          />
        )
      ) : !catalog.data ? (
        <CenterState loading title={t('loadingCatalog')} />
      ) : (
        <FlatList
          data={brands}
          keyExtractor={(b) => String(b.id)}
          numColumns={2}
          columnWrapperStyle={{ gap: space(3), paddingHorizontal: space(4) }}
          contentContainerStyle={{ gap: space(3), paddingBottom: space(8) }}
          renderItem={({ item }) => (
            <Pressable style={styles.brand} onPress={() => router.push({ pathname: '/list', params: { brand: String(item.id), title: item.name } })}>
              <Text style={[type.h3, { fontSize: 15 }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={type.small}>{t('items', { n: item.count })}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(4), paddingTop: space(3) },
  tabs: { flexDirection: 'row', gap: space(2), padding: space(4) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingEnd: space(4), paddingVertical: space(3), minHeight: 56 },
  thumb: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginStart: space(4) },
  brand: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: space(4), gap: 4 },
});
