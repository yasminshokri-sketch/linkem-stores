import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView as RNWebView, type WebViewNavigation } from 'react-native-webview';
import { getSessionUser } from '../api/account';
import { queryClient } from '../api/hooks';
import { Button } from '../components/ui';
import { config, siteUrl } from '../config';
import { useT } from '../i18n';
import { useCart, useSession } from '../store';
import { colors, space, type } from '../theme';

// Typed loosely: react-native-webview's class typings lag React 19.3.
const WebView = RNWebView as unknown as React.ComponentType<any>;

const SITE_HOST = new URL(config.siteUrl).host;

/**
 * Secure Odoo pages inside the app: checkout & payment, sign-up, password
 * reset, order details, tracking and policies. The web view shares the
 * session cookie with the native screens, so the bag and login carry over.
 * Params: path (site path or absolute URL), title, mode ('checkout' | 'auth').
 */
export default function WebScreen() {
  const { path = '/', title, mode } = useLocalSearchParams<{ path?: string; title?: string; mode?: string }>();
  const router = useRouter();
  const { t } = useT();
  const ref = useRef<any>(null);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const clearCart = useCart((s) => s.clear);
  const setUser = useSession((s) => s.setUser);
  const url = siteUrl(path);

  // On web preview there is no WebView; open the page in a browser tab instead.
  useEffect(() => {
    if (Platform.OS === 'web' && !config.preview) {
      WebBrowser.openBrowserAsync(url);
      router.back();
    }
  }, [url, router]);

  // After sign-up / sign-in on the web page, pick up the new session natively.
  useEffect(
    () => () => {
      if (mode === 'auth' || mode === 'checkout') getSessionUser().then(setUser).catch(() => {});
    },
    [mode, setUser],
  );

  const onNav = (nav: WebViewNavigation) => {
    if (mode === 'checkout' && /\/shop\/confirmation/.test(nav.url) && !done) {
      setDone(true);
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    }
    if (mode === 'auth' && /\/my(\/|$|\?)/.test(nav.url)) {
      getSessionUser()
        .then((u) => {
          // iOS keeps web-view cookies separate from native requests, so a
          // brand-new web session may not be visible here: ask for a quick
          // native sign-in with the account just created.
          setUser(u);
          if (u) router.back();
          else router.replace('/login');
        })
        .catch(() => {});
    }
  };

  if (Platform.OS === 'web' && config.preview) {
    // Browser preview only: the phone app shows Linkem's real secure page here.
    return (
      <View style={{ flex: 1, backgroundColor: colors.white, padding: space(6), justifyContent: 'center', gap: space(4) }}>
        <Stack.Screen options={{ title: title ?? '' }} />
        <Ionicons name={mode === 'checkout' ? 'lock-closed-outline' : 'globe-outline'} size={44} color={colors.brand} />
        <Text style={type.h2}>{title || 'linkemstores.com'}</Text>
        <Text style={type.body}>
          {mode === 'checkout'
            ? 'In the installed app, your bag is sent to the Linkem website cart and Odoo’s secure checkout opens right here: address, delivery, card payment and order confirmation.'
            : `In the installed app, this opens ${url.replace('https://', '')} inside the app, already signed in.`}
        </Text>
        <Text style={type.small}>This browser preview can’t open the live store.</Text>
        <Button title={t('close')} variant="dark" onPress={() => router.back()} />
      </View>
    );
  }
  if (Platform.OS === 'web') return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <Stack.Screen
        options={{
          title: title ?? '',
          headerRight: () => (
            <Pressable onPress={() => Linking.openURL(url)} hitSlop={8}>
              <Ionicons name="open-outline" size={20} color={colors.ink} />
            </Pressable>
          ),
        }}
      />
      {progress < 1 && <View style={[styles.progress, { width: `${Math.max(progress, 0.05) * 100}%` }]} />}
      <WebView
        ref={ref}
        source={{ uri: url }}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        domStorageEnabled
        startInLoadingState
        renderLoading={() => <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.brand} />}
        onLoadProgress={(e: any) => setProgress(e.nativeEvent.progress)}
        onNavigationStateChange={onNav}
        applicationNameForUserAgent="LinkemStoresApp/1.0"
        // Keep shop pages in the app; open other sites (maps, social) outside,
        // except payment/3-D Secure pages which must stay inside checkout.
        onShouldStartLoadWithRequest={(req: any) => {
          if (!req.isTopFrame) return true;
          const host = (() => {
            try {
              return new URL(req.url).host;
            } catch {
              return '';
            }
          })();
          if (host === SITE_HOST || mode === 'checkout' || req.url.startsWith('about:')) return true;
          if (/^(tel|mailto|whatsapp|https?):/.test(req.url)) Linking.openURL(req.url);
          return false;
        }}
      />
      {done && (
        <View style={styles.success}>
          <Ionicons name="checkmark-circle" size={28} color={colors.success} />
          <Text style={[type.h3, { flex: 1 }]}>{t('orderPlaced')}</Text>
          <Button title={t('myOrders')} variant="dark" style={{ height: 40 }} onPress={() => router.replace('/orders')} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { height: 2, backgroundColor: colors.brand },
  success: {
    position: 'absolute',
    start: space(4),
    end: space(4),
    bottom: space(8),
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: space(4),
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(3),
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
