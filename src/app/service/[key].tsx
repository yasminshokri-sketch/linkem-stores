import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import { Button, CenterState } from '../../components/ui';
import { config } from '../../config';
import { SERVICES } from '../../content';
import { useT } from '../../i18n';
import { colors, radius, space, type } from '../../theme';

export default function Service() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const router = useRouter();
  const { t } = useT();
  const s = SERVICES.find((x) => x.key === key);
  if (!s) return <CenterState icon="help-circle-outline" title="—" />;

  return (
    <ScrollView style={{ backgroundColor: colors.white }} contentContainerStyle={{ padding: space(5), gap: space(4) }}>
      <View style={{ width: 64, height: 64, borderRadius: radius.lg, backgroundColor: colors.brandTint, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={s.icon} size={32} color={colors.brand} />
      </View>
      <Text style={type.h1}>{t(s.title)}</Text>
      <Text style={[type.body, { fontSize: 16, lineHeight: 24 }]}>{t(s.body)}</Text>
      {s.path ? <Button title={t('viewOnWebsite')} variant="ghost" onPress={() => router.push({ pathname: '/web', params: { path: s.path, title: t(s.title) } })} /> : null}
      <Text style={[type.h3, { marginTop: space(4) }]}>{t('svcAsk')}</Text>
      <Button title={`${t('callUs')} · ${config.store.phones[0]}`} icon="call-outline" onPress={() => Linking.openURL(`tel:${config.store.phones[0].replace(/\s/g, '')}`)} />
      <Button title={t('emailUs')} icon="mail-outline" variant="ghost" onPress={() => Linking.openURL(`mailto:${config.store.email}?subject=${encodeURIComponent(t(s.title))}`)} />
    </ScrollView>
  );
}
