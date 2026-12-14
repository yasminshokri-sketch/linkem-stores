import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { logout } from '../../api/account';
import { queryClient } from '../../api/hooks';
import { Button, Row } from '../../components/ui';
import { config } from '../../config';
import { changeLanguage, useT } from '../../i18n';
import { registerForPush, unregisterPush } from '../../push';
import { useSession, useSettings } from '../../store';
import { colors, radius, space, type } from '../../theme';

export default function Account() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, lang } = useT();
  const user = useSession((s) => s.user);
  const setUser = useSession((s) => s.setUser);
  const pushEnabled = useSettings((s) => s.pushEnabled);
  const setPushEnabled = useSettings((s) => s.setPushEnabled);

  const web = (path: string, title: string, mode?: string) => router.push({ pathname: '/web', params: { path, title, mode } });

  const switchLang = () => {
    const next = lang === 'ar' ? 'en' : 'ar';
    if (Platform.OS === 'web') return changeLanguage(next);
    Alert.alert(t('restartTitle'), t('restartBody'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('ok'), onPress: () => changeLanguage(next) },
    ]);
  };

  const signOut = async () => {
    await logout();
    setUser(null);
    queryClient.removeQueries({ queryKey: ['orders'] });
  };

  const togglePush = (v: boolean) => {
    setPushEnabled(v);
    if (v) registerForPush();
    else unregisterPush();
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.white }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: space(10) }}>
      <Text style={[type.h1, { paddingHorizontal: space(4), paddingTop: space(3) }]}>{t('tabAccount')}</Text>

      <View style={styles.card}>
        {user ? (
          <>
            <Text style={type.h2}>{t('welcome', { name: user.name.split(' ')[0] })}</Text>
            <Text style={type.small}>{user.login}</Text>
          </>
        ) : (
          <>
            <Text style={type.body}>{t('guestHint')}</Text>
            <View style={{ gap: space(2), marginTop: space(3) }}>
              <Button title={t('signIn')} onPress={() => router.push('/login')} />
              <Button title={t('createAccount')} variant="ghost" onPress={() => web(config.pages.signup, t('createAccount'), 'auth')} />
            </View>
          </>
        )}
      </View>

      <View style={styles.group}>
        <Row icon="receipt-outline" label={t('myOrders')} onPress={() => (user ? router.push('/orders') : router.push('/login'))} />
        <Row icon="cube-outline" label={t('trackOrder')} onPress={() => web(config.pages.track, t('trackOrder'))} />
        {user && <Row icon="person-circle-outline" label={t('accountDetails')} onPress={() => web(config.pages.myAccount, t('accountDetails'))} />}
      </View>

      <View style={styles.group}>
        <Row icon="language-outline" label={t('language')} onPress={switchLang} right={<Text style={type.small}>{lang === 'ar' ? 'العربية' : 'English'}</Text>} />
        {Platform.OS !== 'web' && (
          <Row
            icon="notifications-outline"
            label={t('notifications')}
            right={<Switch value={pushEnabled} onValueChange={togglePush} trackColor={{ true: colors.brand, false: colors.line }} />}
          />
        )}
      </View>

      <Text style={styles.groupTitle}>{t('contactUs')}</Text>
      <View style={styles.group}>
        <Row icon="call-outline" label={`${t('callUs')}  ·  ${config.store.phones[0]}`} onPress={() => Linking.openURL(`tel:${config.store.phones[0].replace(/\s/g, '')}`)} />
        <Row icon="mail-outline" label={`${t('emailUs')}  ·  ${config.store.email}`} onPress={() => Linking.openURL(`mailto:${config.store.email}`)} />
        <Row icon="location-outline" label={t('directions')} onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(config.store.mapsQuery)}`)} />
      </View>

      <Text style={styles.groupTitle}>{t('policies')}</Text>
      <View style={styles.group}>
        <Row icon="shield-outline" label={t('privacy')} onPress={() => web(config.pages.privacy, t('privacy'))} />
        <Row icon="return-down-back-outline" label={t('returns')} onPress={() => web(config.pages.returns, t('returns'))} />
        <Row icon="car-outline" label={t('shipping')} onPress={() => web(config.pages.shipping, t('shipping'))} />
      </View>

      {user && (
        <View style={styles.group}>
          <Row icon="log-out-outline" label={t('signOut')} onPress={signOut} />
          {/* Required by Apple (guideline 5.1.1(v)): account deletion inside the app. */}
          <Row icon="trash-outline" label={t('deleteAccount')} danger onPress={() => web(config.pages.security, t('deleteAccount'))} />
        </View>
      )}

      <Text style={[type.tiny, { textAlign: 'center', marginTop: space(6) }]}>{t('version', { v: Constants.expoConfig?.version ?? '1.0.0' })}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { margin: space(4), padding: space(5), borderRadius: radius.lg, backgroundColor: colors.surface, gap: 4 },
  group: { marginHorizontal: space(4), marginBottom: space(4), borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, overflow: 'hidden' },
  groupTitle: { ...type.small, fontWeight: '600', paddingHorizontal: space(5), marginBottom: space(2), marginTop: space(2) },
});
