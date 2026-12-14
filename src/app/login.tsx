import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { login } from '../api/account';
import { queryClient } from '../api/hooks';
import { Button } from '../components/ui';
import { config } from '../config';
import { useT } from '../i18n';
import { registerForPush } from '../push';
import { useSession, useSettings } from '../store';
import { colors, radius, space, type } from '../theme';

export default function Login() {
  const router = useRouter();
  const { t } = useT();
  const setUser = useSession((s) => s.setUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!email || !password) return;
    setBusy(true);
    setError(null);
    const r = await login(email, password);
    setBusy(false);
    if (r.ok) {
      setUser(r.user);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (useSettings.getState().pushEnabled) registerForPush(); // links the device to the customer
      router.back();
    } else if (r.reason === 'extra_step') {
      router.replace({ pathname: '/web', params: { path: '/web/login', mode: 'auth', title: t('signIn') } });
    } else {
      setError(r.reason === 'network' ? t('offline') : t('signInFailed'));
    }
  };

  const openWeb = (path: string, title: string) => router.push({ pathname: '/web', params: { path, mode: 'auth', title } });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: space(5), gap: space(4) }} keyboardShouldPersistTaps="handled">
        <Text style={[type.small, { marginBottom: space(2) }]}>{t('guestHint')}</Text>
        <View style={{ gap: space(2) }}>
          <Text style={styles.label}>{t('email')}</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
          />
        </View>
        <View style={{ gap: space(2) }}>
          <Text style={styles.label}>{t('password')}</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        </View>
        {error ? <Text style={{ color: colors.sale }}>{error}</Text> : null}
        <Button title={t('signIn')} onPress={submit} loading={busy} disabled={!email || !password} />
        <Pressable onPress={() => openWeb(config.pages.resetPassword, t('forgotPassword'))} style={{ alignSelf: 'center', padding: space(2) }}>
          <Text style={{ color: colors.brandDark, fontWeight: '600' }}>{t('forgotPassword')}</Text>
        </Pressable>
        <View style={styles.sep} />
        <Button title={t('createAccount')} variant="ghost" onPress={() => openWeb(config.pages.signup, t('createAccount'))} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.muted },
  input: { height: 50, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: space(4), fontSize: 16, color: colors.ink },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: space(2) },
});
