import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBrands, useCatalog, useCategories, useCategoryImages, useNewArrivals } from '../../api/hooks';
import { sortProducts } from '../../api/catalog';
import type { ProductSummary } from '../../api/types';
import { Button, Chip, ProductCard, SectionHeader } from '../../components/ui';
import { config } from '../../config';
import { useT } from '../../i18n';
import { SERVICES } from '../../content';
import { colors, radius, space, type } from '../../theme';



function Rail({ data }: { data: ProductSummary[] }) {
  return (
    <FlatList
      horizontal
      data={data}
      keyExtractor={(p) => String(p.id)}
      renderItem={({ item }) => <ProductCard product={item} width={168} />}
      contentContainerStyle={{ paddingHorizontal: space(4), gap: space(3) }}
      showsHorizontalScrollIndicator={false}
    />
  );
}

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const catalog = useCatalog();
  const categories = useCategories();
  const arrivals = useNewArrivals();
  const brands = useBrands();
  const catImages = useCategoryImages();

  const newest = useMemo(
    () => (catalog.data ? sortProducts(catalog.data, 'newest').slice(0, 12) : arrivals.data ?? []),
    [catalog.data, arrivals.data],
  );
  const offers = useMemo(
    () =>
      (catalog.data ?? [])
        .filter((p) => p.onSale)
        .sort((a, b) => b.listPrice - b.price - (a.listPrice - a.price))
        .slice(0, 12),
    [catalog.data],
  );
  const topCats = (categories.data ?? []).filter((c) => c.parentId === null);

  const refresh = () => {
    catalog.refetch();
    categories.refetch();
    arrivals.refetch();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.white }}
      contentContainerStyle={{ paddingTop: insets.top + space(2), paddingBottom: space(10) }}
      refreshControl={<RefreshControl refreshing={catalog.isRefetching} onRefresh={refresh} />}
    >
      <View style={styles.top}>
        <Image source={require('../../../assets/wordmark.png')} style={{ width: 150, height: 40 }} contentFit="contain" accessibilityLabel={config.store.name} />
        <Pressable onPress={() => router.push('/orders')} hitSlop={10} accessibilityLabel={t('trackOrder')}>
          <Ionicons name="cube-outline" size={24} color={colors.ink} />
        </Pressable>
      </View>

      <Pressable style={styles.search} onPress={() => router.push('/search')}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <Text style={{ color: colors.muted, fontSize: 15 }}>{t('searchPlaceholder')}</Text>
      </Pressable>

      <View style={styles.hero}>
        <View style={styles.heroMark} />
        <Text style={styles.heroTitle}>{t('heroTitle')}</Text>
        <Text style={styles.heroBody}>{t('heroSubtitle')}</Text>
        <Button title={t('shopNow')} variant="primary" onPress={() => router.push({ pathname: '/list', params: { sort: 'newest' } })} style={{ alignSelf: 'flex-start', marginTop: space(4), height: 44 }} />
      </View>

      {topCats.length > 0 && (
        <View style={{ marginTop: space(7) }}>
          <SectionHeader title={t('shopByCategory')} action={t('seeAll')} onAction={() => router.push('/shop')} />
          <FlatList
            horizontal
            data={topCats}
            keyExtractor={(c) => String(c.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space(4), gap: space(3) }}
            renderItem={({ item }) => (
              <Pressable
                style={styles.cat}
                onPress={() => router.push({ pathname: '/list', params: { category: String(item.id), title: item.name } })}
              >
                <View style={styles.catImg}>
                  <Image source={{ uri: catImages.get(item.id) ?? item.image }} style={{ width: 56, height: 56 }} contentFit="contain" />
                </View>
                <Text style={styles.catName} numberOfLines={1}>
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
        </View>
      )}

      <View style={{ marginTop: space(8) }}>
        <SectionHeader title={t('newArrivals')} action={t('seeAll')} onAction={() => router.push({ pathname: '/list', params: { sort: 'newest', title: t('newArrivals') } })} />
        <Rail data={newest} />
      </View>

      {offers.length > 0 && (
        <View style={{ marginTop: space(8) }}>
          <SectionHeader title={t('bestOffers')} action={t('seeAll')} onAction={() => router.push({ pathname: '/list', params: { offers: '1', title: t('bestOffers') } })} />
          <Rail data={offers} />
        </View>
      )}

      {brands.length > 0 && (
        <View style={{ marginTop: space(8) }}>
          <SectionHeader title={t('topBrands')} action={t('seeAll')} onAction={() => router.push({ pathname: '/shop', params: { tab: 'brands' } })} />
          <View style={styles.brandWrap}>
            {brands.slice(0, 12).map((b) => (
              <Chip key={b.id} label={b.name} onPress={() => router.push({ pathname: '/list', params: { brand: String(b.id), title: b.name } })} />
            ))}
          </View>
        </View>
      )}

      <View style={{ marginTop: space(8) }}>
        <SectionHeader title={t('services')} />
        <View style={styles.services}>
          {SERVICES.map((s) => (
            <Pressable key={s.key} style={styles.service} onPress={() => router.push({ pathname: '/service/[key]', params: { key: s.key } })}>
              <Ionicons name={s.icon} size={24} color={colors.brand} />
              <Text style={styles.serviceTitle}>{t(s.title)}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.store}>
        <Text style={[type.h3, { color: colors.white }]}>{t('storeInfo')}</Text>
        <Text style={{ color: '#C7C7CC', marginTop: 4 }}>{config.store.address}</Text>
        <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(4) }}>
          <Button title={t('directions')} icon="navigate-outline" variant="primary" style={{ flex: 1, height: 44 }} onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(config.store.mapsQuery)}`)} />
          <Button title={t('callUs')} icon="call-outline" variant="secondary" style={{ flex: 1, height: 44 }} onPress={() => Linking.openURL(`tel:${config.store.phones[0].replace(/\s/g, '')}`)} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(4) },
  search: {
    marginHorizontal: space(4),
    marginTop: space(3),
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    paddingHorizontal: space(4),
  },
  hero: { margin: space(4), marginBottom: 0, borderRadius: radius.lg, backgroundColor: colors.ink, padding: space(6), overflow: 'hidden' },
  heroMark: { position: 'absolute', end: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: colors.brand, opacity: 0.9 },
  heroTitle: { color: colors.white, fontSize: 26, fontWeight: '800', letterSpacing: -0.4, maxWidth: '78%' },
  heroBody: { color: '#D1D1D6', fontSize: 15, lineHeight: 21, marginTop: space(2), maxWidth: '85%' },
  cat: { width: 84, alignItems: 'center', gap: 8 },
  catImg: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  catName: { fontSize: 12, fontWeight: '600', color: colors.ink },
  brandWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2), paddingHorizontal: space(4) },
  services: { flexDirection: 'row', flexWrap: 'wrap', gap: space(3), paddingHorizontal: space(4) },
  service: { width: '47.5%', backgroundColor: colors.brandTint, borderRadius: radius.md, padding: space(4), gap: space(2), minHeight: 92 },
  serviceTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  store: { margin: space(4), marginTop: space(8), backgroundColor: colors.ink, borderRadius: radius.lg, padding: space(5) },
});
