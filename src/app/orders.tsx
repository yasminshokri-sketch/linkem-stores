import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useOrders } from '../api/hooks';
import { CenterState } from '../components/ui';
import { config } from '../config';
import { formatPrice, useT } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { useSession } from '../store';
import { colors, radius, space, type } from '../theme';

const STATE_COLOR: Record<string, string> = { sale: colors.brandDark, done: colors.success, cancel: colors.sale };

export default function Orders() {
  const router = useRouter();
  const { t, lang, isRTL } = useT();
  const user = useSession((s) => s.user);
  const orders = useOrders();

  if (!user) return <CenterState icon="person-circle-outline" title={t('guestHint')} action={t('signIn')} onAction={() => router.replace('/login')} />;
  if (orders.isError) return <CenterState icon="cloud-offline-outline" title={t('offline')} action={t('retry')} onAction={() => orders.refetch()} />;
  if (orders.isLoading) return <CenterState loading />;

  return (
    <FlatList
      style={{ backgroundColor: colors.white }}
      data={orders.data}
      keyExtractor={(o) => String(o.id)}
      refreshControl={<RefreshControl refreshing={orders.isRefetching} onRefresh={() => { orders.refetch(); }} />}
      contentContainerStyle={{ padding: space(4), gap: space(3) }}
      ListEmptyComponent={<CenterState icon="receipt-outline" title={t('noOrders')} action={t('trackOrder')} onAction={() => router.push({ pathname: '/web', params: { path: config.pages.track, title: t('trackOrder') } })} />}
      renderItem={({ item }) => (
        <Pressable
          style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surface }]}
          onPress={() => router.push({ pathname: '/web', params: { path: item.accessUrl ?? `${config.pages.orders}/${item.id}`, title: item.name } })}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={type.h3}>{t('order', { n: item.name })}</Text>
            <Text style={type.small}>
              {new Date(item.date.replace(' ', 'T') + 'Z').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
            <Text style={{ color: STATE_COLOR[item.state] ?? colors.muted, fontWeight: '600', fontSize: 13 }}>{t(`orderState_${item.state}` as StringKey)}</Text>
          </View>
          <Text style={{ fontWeight: '700', color: colors.ink }}>{formatPrice(item.total, lang)}</Text>
          <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.faint} />
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(4), borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
