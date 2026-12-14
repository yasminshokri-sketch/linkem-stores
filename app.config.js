// Store builds use app.json as is. The browser preview (EXPO_PUBLIC_PREVIEW=1)
// bundles every screen into one file so it can be hosted from any folder.
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_PREVIEW !== '1') return config;
  return {
    ...config,
    plugins: config.plugins.map((p) => (p === 'expo-router' ? ['expo-router', { asyncRoutes: { web: false } }] : p)),
  };
};
