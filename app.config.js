// Store builds use app.json as is, with two exceptions:
// - Test builds (EAS profile "preview") compile Android for modern 64-bit phones
//   only, so they finish within the free plan's 45-minute build limit.
// - The browser preview (EXPO_PUBLIC_PREVIEW=1) bundles every screen into one
//   file so it can be hosted from any folder.
module.exports = ({ config }) => {
  let plugins = config.plugins;
  if (process.env.EAS_BUILD_PROFILE === 'preview') {
    plugins = [...plugins, ['expo-build-properties', { android: { buildArchs: ['arm64-v8a'] } }]];
  }
  if (process.env.EXPO_PUBLIC_PREVIEW === '1') {
    plugins = plugins.map((p) => (p === 'expo-router' ? ['expo-router', { asyncRoutes: { web: false } }] : p));
  }
  return { ...config, plugins };
};
