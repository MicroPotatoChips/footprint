import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: '足迹',
  slug: 'travel-checkin-app',
  version: '1.0.0',
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  android: {
    package: 'com.jimmy.travelcheckinapp',
    permissions: [
      'CAMERA',
      'READ_EXTERNAL_STORAGE',
      'READ_MEDIA_IMAGES',
      'READ_MEDIA_VIDEO',
    ],
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
  },
  ios: {
    infoPlist: {
      NSPhotoLibraryUsageDescription: '需要访问相册以选择照片',
      NSPhotoLibraryAddUsageDescription: '需要访问相册以保存照片',
    },
  },
  plugins: [
    'expo-splash-screen',
    'expo-updates',
    [
      'expo-gaode-map',
      {
        androidKey: process.env.AMAP_ANDROID_KEY,
        iosKey: process.env.AMAP_IOS_KEY,
      },
    ],
  ],
  extra: {
    eas: {
      projectId: 'ecc1d0c4-4277-4af8-b974-2954b3a79d83',
    },
  },
  
};

export default config;