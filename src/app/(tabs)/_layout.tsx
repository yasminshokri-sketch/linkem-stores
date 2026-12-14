import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useT } from '../../i18n';
import { cartCount, useCart } from '../../store';
import { colors } from '../../theme';

type IconName = keyof typeof Ionicons.glyphMap;

export default function TabsLayout() {
  const { t } = useT();
  const count = useCart((s) => cartCount(s.lines));
  const icon = (name: IconName, active: IconName) => function TabIcon({ color, focused, size }: { color: any; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : name} color={color} size={size} />;
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { borderTopColor: colors.line, backgroundColor: colors.white },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabHome'), tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="shop" options={{ title: t('tabShop'), tabBarIcon: icon('grid-outline', 'grid') }} />
      <Tabs.Screen
        name="bag"
        options={{
          title: t('tabCart'),
          tabBarIcon: icon('bag-outline', 'bag'),
          tabBarBadge: count > 0 ? count : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.brand, fontSize: 10 },
        }}
      />
      <Tabs.Screen name="wishlist" options={{ title: t('tabWishlist'), tabBarIcon: icon('heart-outline', 'heart') }} />
      <Tabs.Screen name="account" options={{ title: t('tabAccount'), tabBarIcon: icon('person-outline', 'person') }} />
    </Tabs>
  );
}
