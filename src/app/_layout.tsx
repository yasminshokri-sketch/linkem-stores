import { QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getSessionUser } from '../api/account';
import { hydrateCatalog, queryClient } from '../api/hooks';
import { currentLang, syncLayoutDirection, useT } from '../i18n';
import { pathFromNotification, registerForPush } from '../push';
import { useSession, useSettings } from '../store';
import { colors } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const { t } = useT();

  useEffect(() => {
    (async () => {
      // Wait for persisted settings, then apply RTL for Arabic and seed the catalog.
      await useSettings.persist.rehydrate();
      syncLayoutDirection(currentLang());
      await hydrateCatalog();
      setReady(true);
      SplashScreen.hideAsync().catch(() => {});
      // Refresh the signed-in state from the Odoo session cookie.
      getSessionUser()
        .then((u) => useSession.getState().setUser(u))
        .catch(() => {});
      if (useSettings.getState().pushEnabled) registerForPush();
    })();
  }, []);

  // Open the screen a push notification points to.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const path = pathFromNotification(r.notification);
      if (path) router.push(path as any);
    });
    return () => sub.remove();
  }, [router]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTransparent: false,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.white },
            headerTintColor: colors.ink,
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: colors.white },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="product/[id]" options={{ title: '' }} />
          <Stack.Screen name="list" options={{ title: '' }} />
          <Stack.Screen name="search" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="web" options={{ title: '' }} />
          <Stack.Screen name="login" options={{ presentation: 'modal', title: t('signIn') }} />
          <Stack.Screen name="orders" options={{ title: t('myOrders') }} />
          <Stack.Screen name="service/[key]" options={{ title: '' }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
