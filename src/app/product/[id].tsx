import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { requestStockNotification } from '../../api/catalog';
import { useAvailability, useCatalog, useProductDetail } from '../../api/hooks';
import { Button, CenterState, HeartButton, Price, ProductCard, SaleBadge } from '../../components/ui';
import { siteUrl } from '../../config';
import { useT } from '../../i18n';
import { useCart, useSession } from '../../store';
import { colors, radius, space, type } from '../../theme';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pid = Number(id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t } = useT();
  const catalog = useCatalog();
  const detail = useProductDetail(pid);
  const addToCart = useCart((s) => s.add);
  const user = useSession((s) => s.user);

  const summary = detail.data ?? catalog.data?.find((p) => p.id === pid);
  // Choices the customer tapped, layered over the website's default selection.
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [imgIndex, setImgIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState(user?.login ?? '');
  const [notifyState, setNotifyState] = useState<'idle' | 'sending' | 'sent'>('idle');

  const selected = useMemo(() => {
    const out: Record<string, number> = {};
    detail.data?.attributes.forEach((a) => (out[a.name] = picked[a.name] ?? detail.data!.defaults[a.name] ?? a.values[0].id));
    return out;
  }, [detail.data, picked]);

  const combination = useMemo(() => {
    if (!detail.data) return null;
    return [...detail.data.fixedValueIds, ...Object.values(selected)];
  }, [detail.data, selected]);
  const avail = useAvailability(pid, combination);
  const a = avail.data;

  const excluded = useMemo(() => {
    const out = new Set<number>();
    if (!detail.data) return out;
    Object.values(selected).forEach((v) => (detail.data!.exclusions[String(v)] ?? []).forEach((x) => out.add(x)));
    return out;
  }, [detail.data, selected]);

  const similar = useMemo(() => {
    if (!summary || !catalog.data) return [];
    const cat = summary.categoryIds[0];
    return catalog.data.filter((p) => p.id !== pid && (cat ? p.categoryIds.includes(cat) : p.brandId === summary.brandId)).slice(0, 10);
  }, [summary, catalog.data, pid]);

  if (!summary) {
    return detail.isError ? (
      <CenterState icon="cloud-offline-outline" title={t('offline')} action={t('retry')} onAction={() => detail.refetch()} />
    ) : (
      <CenterState loading />
    );
  }

  const gallery = [...(a?.image && Object.keys(selected).length ? [a.image] : []), ...(detail.data?.gallery ?? [summary.imageLarge])];
  const price = a?.price ?? summary.price;
  const listPrice = a?.listPrice ?? summary.listPrice;
  const canBuy = !!a && a.possible && a.inStock && !!a.productId && !summary.hideAddToCart;
  const outOfStock = !!a && a.possible && !a.inStock;
  const variantLabel = detail.data?.attributes.map((at) => at.values.find((v) => v.id === selected[at.name])?.name).filter(Boolean).join(' · ');

  const onAdd = () => {
    if (!a || !a.productId) return;
    addToCart({
      productId: a.productId,
      templateId: pid,
      name: summary.name,
      variant: variantLabel || undefined,
      image: a.image ?? summary.image,
      price: a.price,
      listPrice: a.listPrice,
      qty: 1,
      maxQty: a.allowOutOfStock ? 99 : Math.max(1, Math.min(99, a.freeQty || 99)),
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 3500);
  };

  const onNotify = async () => {
    if (!a?.productId || !/\S+@\S+\.\S+/.test(notifyEmail)) return;
    setNotifyState('sending');
    try {
      await requestStockNotification(a.productId, notifyEmail.trim());
      setNotifyState('sent');
    } catch {
      setNotifyState('idle');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: space(2), alignItems: 'center' }}>
              <Pressable hitSlop={8} onPress={() => Share.share({ message: `${summary.name}\n${siteUrl(summary.url)}`, url: siteUrl(summary.url) })}>
                <Ionicons name="share-outline" size={22} color={colors.ink} />
              </Pressable>
              <HeartButton product={summary} size={22} />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 + insets.bottom }}>
        <View style={{ backgroundColor: colors.surface }}>
          <FlatList
            horizontal
            pagingEnabled
            data={gallery}
            keyExtractor={(u, i) => `${i}-${u}`}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setImgIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={{ width, height: Math.min(width, 520), alignItems: 'center', justifyContent: 'center' }}>
                <Image source={{ uri: item }} style={{ width: '80%', height: '80%' }} contentFit="contain" transition={150} />
              </View>
            )}
          />
          {gallery.length > 1 && (
            <View style={styles.dots}>
              {gallery.map((_, i) => (
                <View key={i} style={[styles.dot, i === imgIndex && { backgroundColor: colors.ink, width: 16 }]} />
              ))}
            </View>
          )}
        </View>

        <View style={{ padding: space(4), gap: space(3) }}>
          {summary.brandName ? <Text style={[type.small, { fontWeight: '600' }]}>{summary.brandName.toUpperCase()}</Text> : null}
          <Text style={[type.h2, { fontSize: 23, lineHeight: 29 }]}>{summary.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), flexWrap: 'wrap' }}>
            <Price price={price} listPrice={listPrice} size="lg" />
            {listPrice - price > 0.01 && <SaleBadge price={price} listPrice={listPrice} />}
          </View>
          {(a?.cashOnly || summary.cashOnly) && <Text style={[type.small, { color: colors.warning }]}>{t('cashOnly')}</Text>}
          {a?.promoNote ? <Text style={[type.small, { color: colors.brandDark }]}>{a.promoNote}</Text> : null}

          {detail.data?.attributes.map((attr) => (
            <View key={attr.name} style={{ gap: space(2), marginTop: space(2) }}>
              <Text style={type.h3}>
                {attr.name}
                <Text style={{ color: colors.muted, fontWeight: '400' }}>  {attr.values.find((v) => v.id === selected[attr.name])?.name}</Text>
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
                {attr.values.map((v) => {
                  const on = selected[attr.name] === v.id;
                  const off = excluded.has(v.id);
                  return (
                    <Pressable
                      key={v.id}
                      disabled={off}
                      onPress={() => setPicked((s) => ({ ...s, [attr.name]: v.id }))}
                      style={[styles.option, on && styles.optionOn, off && { opacity: 0.35 }]}
                    >
                      <Text style={{ fontSize: 14, fontWeight: on ? '700' : '500', color: colors.ink }}>{v.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}

          <View style={styles.stock}>
            {avail.isLoading || !a ? (
              <Text style={type.small}>{t('loading')}</Text>
            ) : !a.possible ? (
              <Text style={[type.small, { color: colors.sale }]}>{t('unavailableCombo')}</Text>
            ) : a.inStock ? (
              <>
                <View style={[styles.stockDot, { backgroundColor: colors.success }]} />
                <Text style={[type.small, { color: colors.success, fontWeight: '600' }]}>
                  {a.freeQty > 0 && a.freeQty <= 5 ? t('lowStock', { n: a.freeQty }) : t('inStock')}
                </Text>
                {a.inStoreStock ? <Text style={type.small}>· {t('inStoreAvailable')}</Text> : null}
              </>
            ) : (
              <>
                <View style={[styles.stockDot, { backgroundColor: colors.sale }]} />
                <Text style={[type.small, { color: colors.sale, fontWeight: '600' }]}>{t('outOfStock')}</Text>
              </>
            )}
          </View>

          {outOfStock && (
            <View style={styles.notify}>
              <Text style={type.h3}>{t('notifyMe')}</Text>
              {notifyState === 'sent' ? (
                <Text style={[type.body, { color: colors.success }]}>{t('notifySent')}</Text>
              ) : (
                <View style={{ flexDirection: 'row', gap: space(2) }}>
                  <TextInput
                    value={notifyEmail}
                    onChangeText={setNotifyEmail}
                    placeholder={t('notifyEmail')}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                    placeholderTextColor={colors.faint}
                  />
                  <Button title={t('ok')} variant="dark" onPress={onNotify} loading={notifyState === 'sending'} style={{ height: 46 }} />
                </View>
              )}
            </View>
          )}

          {detail.data?.description ? (
            <View style={{ marginTop: space(4), gap: space(2) }}>
              <Text style={type.h3}>{t('description')}</Text>
              <Text style={[type.body, { color: colors.text }]}>{detail.data.description}</Text>
            </View>
          ) : null}
        </View>

        {similar.length > 0 && (
          <View style={{ marginTop: space(4) }}>
            <Text style={[type.h2, { paddingHorizontal: space(4), marginBottom: space(3) }]}>{t('similar')}</Text>
            <FlatList
              horizontal
              data={similar}
              keyExtractor={(p) => String(p.id)}
              renderItem={({ item }) => <ProductCard product={item} width={160} />}
              contentContainerStyle={{ paddingHorizontal: space(4), gap: space(3) }}
              showsHorizontalScrollIndicator={false}
            />
          </View>
        )}
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + space(3) }]}>
        {added ? (
          <View style={styles.toast}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={{ flex: 1, fontWeight: '600', color: colors.ink }}>{t('added')}</Text>
            <Pressable onPress={() => router.push('/bag')} hitSlop={8}>
              <Text style={{ color: colors.brandDark, fontWeight: '700' }}>{t('tabCart')}</Text>
            </Pressable>
          </View>
        ) : null}
        <Button
          title={outOfStock ? t('outOfStock') : t('addToBag')}
          icon="bag-add-outline"
          onPress={onAdd}
          disabled={!canBuy}
          loading={avail.isLoading && !!combination}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingBottom: space(3) },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.faint },
  option: { paddingHorizontal: space(4), height: 42, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  optionOn: { borderColor: colors.ink, borderWidth: 2 },
  stock: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space(2), flexWrap: 'wrap' },
  stockDot: { width: 8, height: 8, borderRadius: 4 },
  notify: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space(4), gap: space(3) },
  input: { flex: 1, height: 46, borderRadius: radius.md, backgroundColor: colors.white, paddingHorizontal: space(3), fontSize: 15, color: colors.ink },
  bottom: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: colors.white,
    paddingHorizontal: space(4),
    paddingTop: space(3),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    gap: space(2),
  },
  toast: { flexDirection: 'row', alignItems: 'center', gap: space(2), backgroundColor: colors.surface, borderRadius: radius.md, padding: space(3) },
});
