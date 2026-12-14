import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCatalog } from '../../api/hooks';
import { ProductGrid } from '../../components/ProductGrid';
import { CenterState } from '../../components/ui';
import { useT } from '../../i18n';
import { useWishlist } from '../../store';
import { colors, space, type } from '../../theme';

export default function Wishlist() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useT();
  const items = useWishlist((s) => s.items);
  const catalog = useCatalog();
  // Show current prices from the latest catalog; drop products no longer published.
  const fresh = useMemo(() => {
    if (!catalog.data) return items;
    const byId = new Map(catalog.data.map((p) => [p.id, p]));
    return items.map((i) => byId.get(i.id)).filter((p): p is NonNullable<typeof p> => !!p);
  }, [items, catalog.data]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.white, paddingTop: insets.top }}>
      <Text style={[type.h1, { paddingHorizontal: space(4), paddingTop: space(3), paddingBottom: space(4) }]}>{t('tabWishlist')}</Text>
      <ProductGrid
        data={fresh}
        empty={<CenterState icon="heart-outline" title={t('wishlistEmpty')} body={t('wishlistEmptyHint')} action={t('shopNow')} onAction={() => router.push('/shop')} />}
      />
    </View>
  );
}
