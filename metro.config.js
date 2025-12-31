// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add support for platform-specific extensions
// This ensures .web.ts files are used on web, .native.ts on native
config.resolver.sourceExts.push('web.js', 'web.ts', 'web.tsx', 'native.js', 'native.ts', 'native.tsx');

// Resolve platform-specific modules
config.resolver.platforms = ['web', 'native', 'ios', 'android'];

module.exports = config;
