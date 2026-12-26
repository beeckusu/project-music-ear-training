const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// PHONE_PREVIEW=1 makes the browser build use this app's `.native` files, so
// it shows the phone's screens. Without it, Expo's web build picks the web twins.
// Only our own source: packages keep their browser versions.
if (process.env.PHONE_PREVIEW === '1') {
  const src = path.join(__dirname, 'src') + path.sep;
  const defaultResolve = config.resolver.resolveRequest;

  config.resolver.resolveRequest = (context, moduleName, platform) => {
    const resolve = defaultResolve ?? context.resolveRequest;
    const ours = context.originModulePath.startsWith(src) && moduleName.startsWith('.');
    if (platform === 'web' && ours) {
      const base = moduleName.replace(/\.(tsx?|jsx?)$/, '');
      try {
        return resolve(context, `${base}.native`, platform);
      } catch {
        // No phone twin; use the shared file.
      }
    }
    return resolve(context, moduleName, platform);
  };
}

module.exports = config;
