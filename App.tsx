import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ExpoGaodeMapModule from 'expo-gaode-map';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  useEffect(() => {
    const initializeGaodeMap = async () => {
      try {
        ExpoGaodeMapModule.setPrivacyConfig({
          hasShow: true,
          hasContainsPrivacy: true,
          hasAgree: true,
        });

        ExpoGaodeMapModule.initSDK({
          androidKey: process.env.AMAP_ANDROID_KEY || '',
          iosKey: process.env.AMAP_IOS_KEY || '',
        });
      } catch (error) {
        console.error('Failed to initialize Gaode Map:', error);
      }
    };

    initializeGaodeMap();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppNavigator />
    </SafeAreaProvider>
  );
}