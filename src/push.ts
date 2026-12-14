import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { config } from './config';
import { currentLang } from './i18n';
import { useSession } from './store';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Asks for permission (once) and registers the Expo push token with the
 * Linkem push gateway. Offers are sent from the gateway's admin endpoint.
 */
export async function registerForPush(): Promise<string | null> {
  if (Platform.OS === 'web' || !Device.isDevice || !config.gatewayUrl) return null;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('offers', {
        name: 'Offers & new arrivals',
        importance: AndroidImportance.DEFAULT,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;

    const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await fetch(`${config.gatewayUrl}/devices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        platform: Platform.OS,
        lang: currentLang(),
        partnerId: useSession.getState().user?.partnerId ?? null,
      }),
    });
    return token;
  } catch (e) {
    console.warn('push registration failed', e);
    return null;
  }
}

export async function unregisterPush() {
  if (Platform.OS === 'web' || !config.gatewayUrl) return;
  try {
    const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await fetch(`${config.gatewayUrl}/devices/${encodeURIComponent(token)}`, { method: 'DELETE' });
  } catch {
    /* ignore */
  }
}

/** Notifications carry an in-app path in data.path, e.g. "/product/6191" or "/list?offers=1". */
export function pathFromNotification(n: Notifications.Notification): string | null {
  const p = n.request.content.data?.path;
  return typeof p === 'string' && p.startsWith('/') ? p : null;
}
