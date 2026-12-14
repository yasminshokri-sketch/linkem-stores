import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { syncCartToOdoo } from '../../api/account';
import { Button, CenterState, Price, QtyStepper } from '../../components/ui';
import { config } from '../../config';
import { formatPrice, useT } from '../../i18n';
import { cartTotal, useCart } from '../../store';
import { colors, radius, space, type } from '../../theme';

export default function Bag() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, lang } = useT();
  const lines = useCart((s) => s.lines);
  const setQty = useCart((s) => s.setQty);
  const [busy, setBusy] = useState(false);
  const total = cartTotal(lines);

  const checkout = async () => {
    setBusy(true);
    try {
      await syncCartToOdoo(lines);
      router.push({ pathname: '/web', params: { path: config.pages.checkout, mode: 'checkout', title: t('checkout') } });
    } catch {
      if (Platform.OS === 'web') window.alert(t('checkoutFailed'));
      else Alert.alert(t('checkout'), t('checkoutFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.white, paddingTop: insets.top }}>
      <Text style={[type.h1, { paddingHorizontal: space(4), paddingTop: space(3), paddingBottom: space(2) }]}>{t('tabCart')}</Text>
      {lines.length === 0 ? (
        <CenterState icon="bag-outline" title={t('bagEmpty')} body={t('bagEmptyHint')} action={t('shopNow')} onAction={() => router.push('/shop')} />
      ) : (
        <>
          <FlatList
            data={lines}
            keyExtractor={(l) => String(l.productId)}
            contentContainerStyle={{ padding: space(4), gap: space(3) }}
            renderItem={({ item }) => (
              <View style={styles.line}>
                <Pressable onPress={() => router.push({ pathname: '/product/[id]', params: { id: String(item.templateId) } })} style={styles.thumb}>
                  <Image source={{ uri: item.image }} style={{ width: 72, height: 72 }} contentFit="contain" />
                </Pressable>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink }} numberOfLines={2}>
                    {item.name}
                  </Text>
                  {item.variant ? <Text style={type.small}>{item.variant}</Text> : null}
                  <Price price={item.price} listPrice={item.listPrice} size="sm" />
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <QtyStepper value={item.qty} max={item.maxQty} onChange={(n) => setQty(item.productId, n)} />
                    <Text style={{ fontWeight: '700', color: colors.ink }}>{formatPrice(item.qty * item.price, lang)}</Text>
                  </View>
                </View>
              </View>
            )}
          />
          <View style={styles.summary}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={type.h3}>{t('subtotal')}</Text>
              <Text style={type.h3}>{formatPrice(total, lang)}</Text>
            </View>
            <Text style={type.tiny}>{t('estimatedNote')}</Text>
            <Button title={busy ? t('preparingCheckout') : t('checkout')} icon="lock-closed-outline" onPress={checkout} loading={busy} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: space(3), paddingBottom: space(3), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  thumb: { width: 88, height: 88, borderRadius: radius.md, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  summary: { padding: space(4), gap: space(2), borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: colors.white },
});
