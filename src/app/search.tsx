import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { searchProducts } from '../api/catalog';
import { useBrands, useCatalog } from '../api/hooks';
import { ProductGrid } from '../components/ProductGrid';
import { CenterState, Chip } from '../components/ui';
import { useT } from '../i18n';
import { colors, radius, space, type } from '../theme';

const SUGGESTIONS = ['iPhone 17', 'MagSafe', 'AirPods', 'MacBook Air', 'iPad', 'Apple Watch', 'PITAKA', 'Charger'];

export default function Search() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const catalog = useCatalog();
  const brands = useBrands();
  const [q, setQ] = useState('');
  const dq = useDeferredValue(q);
  const results = useMemo(() => (catalog.data && dq.trim() ? searchProducts(catalog.data, dq) : []), [catalog.data, dq]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.white, paddingTop: insets.top + space(2) }}>
      <View style={styles.bar}>
        <View style={styles.input}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            autoFocus
            value={q}
            onChangeText={setQ}
            placeholder={t('searchPlaceholder')}
            placeholderTextColor={colors.faint}
            returnKeyType="search"
            autoCorrect={false}
            style={{ flex: 1, fontSize: 16, color: colors.ink, height: '100%' }}
          />
          {q ? (
            <Pressable onPress={() => setQ('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.faint} />
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Text style={{ color: colors.brandDark, fontSize: 15, fontWeight: '600' }}>{t('cancel')}</Text>
        </Pressable>
      </View>

      {!catalog.data ? (
        <CenterState loading title={t('loadingCatalog')} />
      ) : !q.trim() ? (
        <View style={{ padding: space(4), gap: space(3) }}>
          <View style={styles.wrap}>
            {SUGGESTIONS.map((s) => (
              <Chip key={s} label={s} icon="trending-up-outline" onPress={() => setQ(s)} />
            ))}
          </View>
          <Text style={[type.h3, { marginTop: space(4) }]}>{t('brands')}</Text>
          <View style={styles.wrap}>
            {brands.slice(0, 16).map((b) => (
              <Chip key={b.id} label={b.name} onPress={() => router.push({ pathname: '/list', params: { brand: String(b.id), title: b.name } })} />
            ))}
          </View>
        </View>
      ) : (
        <ProductGrid
          data={results}
          header={<Text style={[type.small, { paddingHorizontal: space(4), paddingVertical: space(2) }]}>{t('items', { n: results.length })}</Text>}
          empty={<CenterState icon="search-outline" title={t('noResults')} body={t('noResultsHint')} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingHorizontal: space(4), paddingBottom: space(2) },
  input: { flex: 1, height: 44, borderRadius: radius.md, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: space(2), paddingHorizontal: space(3) },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
});
