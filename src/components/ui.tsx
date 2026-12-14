import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { ProductSummary } from '../api/types';
import { formatPrice, useT } from '../i18n';
import { useWishlist } from '../store';
import { colors, radius, space, type } from '../theme';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'dark';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const bg = { primary: colors.brand, dark: colors.ink, secondary: colors.surface, ghost: 'transparent' }[variant];
  const fg = variant === 'primary' || variant === 'dark' ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { borderWidth: 1, borderColor: colors.line },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={type.h2}>{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text style={styles.link}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Price({ price, listPrice, size = 'md' }: { price: number; listPrice?: number; size?: 'sm' | 'md' | 'lg' }) {
  const { lang } = useT();
  const fs = { sm: 14, md: 15, lg: 22 }[size];
  const discounted = listPrice && listPrice - price > 0.01;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 }}>
      <Text style={{ fontSize: fs, fontWeight: '700', color: discounted ? colors.sale : colors.ink }}>{formatPrice(price, lang)}</Text>
      {discounted ? (
        <Text style={{ fontSize: fs - 3, color: colors.faint, textDecorationLine: 'line-through' }}>{formatPrice(listPrice!, lang)}</Text>
      ) : null}
    </View>
  );
}

export function SaleBadge({ price, listPrice }: { price: number; listPrice: number }) {
  const { t } = useT();
  const pct = Math.round((1 - price / listPrice) * 100);
  if (pct < 1) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{t('save', { p: pct })}</Text>
    </View>
  );
}

export function HeartButton({ product, size = 20 }: { product: ProductSummary; size?: number }) {
  const on = useWishlist((s) => s.items.some((i) => i.id === product.id));
  const toggle = useWishlist((s) => s.toggle);
  return (
    <Pressable
      hitSlop={10}
      accessibilityLabel="wishlist"
      onPress={() => toggle(product)}
      style={styles.heart}
    >
      <Ionicons name={on ? 'heart' : 'heart-outline'} size={size} color={on ? colors.sale : colors.ink} />
    </Pressable>
  );
}

export function ProductCard({ product, width }: { product: ProductSummary; width?: number }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: String(product.id) } })}
      style={({ pressed }) => [styles.card, width ? { width } : { flex: 1 }, pressed && { opacity: 0.9 }]}
    >
      <View style={styles.cardImageWrap}>
        <Image source={{ uri: product.image }} style={styles.cardImage} contentFit="contain" transition={150} recyclingKey={String(product.id)} />
        {product.onSale && (
          <View style={{ position: 'absolute', top: 8, start: 8 }}>
            <SaleBadge price={product.price} listPrice={product.listPrice} />
          </View>
        )}
        <View style={{ position: 'absolute', top: 4, end: 4 }}>
          <HeartButton product={product} size={18} />
        </View>
      </View>
      <View style={{ padding: space(3), gap: 6, flex: 1 }}>
        {product.brandName ? <Text style={type.tiny} numberOfLines={1}>{product.brandName.toUpperCase()}</Text> : null}
        <Text style={styles.cardTitle} numberOfLines={2}>
          {product.name}
        </Text>
        <View style={{ flex: 1 }} />
        <Price price={product.price} listPrice={product.listPrice} size="sm" />
      </View>
    </Pressable>
  );
}

export function CenterState({
  icon,
  title,
  body,
  action,
  onAction,
  loading,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title?: string;
  body?: string;
  action?: string;
  onAction?: () => void;
  loading?: boolean;
}) {
  return (
    <View style={styles.center}>
      {loading ? <ActivityIndicator size="large" color={colors.brand} /> : icon ? <Ionicons name={icon} size={48} color={colors.faint} /> : null}
      {title ? <Text style={[type.h3, { textAlign: 'center' }]}>{title}</Text> : null}
      {body ? <Text style={[type.small, { textAlign: 'center', maxWidth: 300 }]}>{body}</Text> : null}
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: space(2), minWidth: 180 }} /> : null}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
      {icon && <Ionicons name={icon} size={14} color={active ? colors.white : colors.ink} />}
      <Text style={{ color: active ? colors.white : colors.ink, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ icon, label, onPress, right, danger }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress?: () => void; right?: ReactNode; danger?: boolean }) {
  const { isRTL } = useT();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
      <Ionicons name={icon} size={20} color={danger ? colors.sale : colors.ink} />
      <Text style={[type.body, { flex: 1, color: danger ? colors.sale : colors.text }]}>{label}</Text>
      {right ?? <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={18} color={colors.faint} />}
    </Pressable>
  );
}

export function QtyStepper({ value, onChange, max = 99 }: { value: number; onChange: (n: number) => void; max?: number }) {
  return (
    <View style={styles.stepper}>
      <Pressable hitSlop={8} onPress={() => onChange(value - 1)} style={styles.stepBtn} accessibilityLabel="decrease">
        <Ionicons name={value <= 1 ? 'trash-outline' : 'remove'} size={16} color={colors.ink} />
      </Pressable>
      <Text style={{ minWidth: 24, textAlign: 'center', fontWeight: '600' }}>{value}</Text>
      <Pressable hitSlop={8} onPress={() => value < max && onChange(value + 1)} style={[styles.stepBtn, value >= max && { opacity: 0.3 }]} accessibilityLabel="increase">
        <Ionicons name="add" size={16} color={colors.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: radius.md,
    paddingHorizontal: space(5),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: space(4),
    marginBottom: space(3),
  },
  link: { color: colors.brandDark, fontSize: 14, fontWeight: '600' },
  badge: { backgroundColor: colors.sale, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  heart: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, minHeight: 280 },
  cardImageWrap: { backgroundColor: colors.surface, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  cardImage: { width: '82%', height: '82%' },
  cardTitle: { fontSize: 14, fontWeight: '500', color: colors.ink, lineHeight: 19 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space(8), gap: space(3), minHeight: 320 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingHorizontal: space(4), paddingVertical: space(4) },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: 6, height: 36 },
  stepBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
});
