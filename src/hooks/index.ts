import { useCallback, useEffect, useState, useRef } from 'react';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { DEFAULT_LOCATION } from '../constants';
import { CheckInItem } from '../types';
import { useAppStore } from '../store';

type CheckInInput = Omit<CheckInItem, 'id' | 'createdAt' | 'distance' | 'isVisited'>;

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export function useLocation() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const setCurrentLocation = useAppStore((state) => state.setCurrentLocation);
  const locationWatchRef = useRef<Location.LocationSubscription | null>(null);
  const lastLocationRef = useRef<LocationData | null>(null);

  const useFallbackLocation = useCallback(() => {
    console.warn('使用备用位置: 西湖');
    setCurrentLocation(DEFAULT_LOCATION);
    return DEFAULT_LOCATION;
  }, [setCurrentLocation]);

  const validateLocation = useCallback((location: Location.LocationObject): boolean => {
    const { latitude, longitude, accuracy } = location.coords;
    
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      console.error('无效的坐标值:', latitude, longitude);
      return false;
    }
    
    if (!accuracy || accuracy > 1000) {
      console.warn('位置精度过低:', accuracy, '米');
      return false;
    }
    
    return true;
  }, []);

  const filterLocation = useCallback((location: Location.LocationObject): boolean => {
    const newLocation: LocationData = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy || 0,
      timestamp: location.timestamp || Date.now(),
    };

    const lastLocation = lastLocationRef.current;
    
    if (!lastLocation) {
      lastLocationRef.current = newLocation;
      return true;
    }

    const timeDiff = newLocation.timestamp - lastLocation.timestamp;
    const distance = calculateDistance(
      lastLocation.latitude,
      lastLocation.longitude,
      newLocation.latitude,
      newLocation.longitude
    );

    if (timeDiff < 2000 && distance < 5) {
      console.log('位置变化太小，忽略更新');
      return false;
    }

    if (newLocation.accuracy > lastLocation.accuracy * 1.5 && distance < 10) {
      console.log('新位置精度较低，忽略更新');
      return false;
    }

    lastLocationRef.current = newLocation;
    return true;
  }, []);

  const getCurrentLocation = useCallback(async (options?: {
    highAccuracy?: boolean;
    maxAge?: number;
  }): Promise<{ latitude: number; longitude: number }> => {
    setLoading(true);
    setError(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('未授予定位权限，已切换到西湖演示定位。');
        return useFallbackLocation();
      }

      const accuracyLevel = options?.highAccuracy !== false 
        ? Location.Accuracy.BestForNavigation 
        : Location.Accuracy.High;

      const location = await Location.getCurrentPositionAsync({
        accuracy: accuracyLevel,
        timeInterval: 5000,
        mayShowUserSettingsDialog: true,
        maxAge: options?.maxAge || 10000,
      });
      
      if (!validateLocation(location)) {
        console.warn('位置验证失败，重试获取位置');
        const retryLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          mayShowUserSettingsDialog: true,
        });
        
        if (!validateLocation(retryLocation)) {
          setError('无法获取有效位置，已切换到西湖演示定位。');
          return useFallbackLocation();
        }
        
        const coords = {
          latitude: retryLocation.coords.latitude,
          longitude: retryLocation.coords.longitude,
        };
        
        console.log(`重试获取定位成功: ${coords.latitude}, ${coords.longitude} (精度: ${retryLocation.coords.accuracy}m)`);
        setCurrentLocation(coords);
        return coords;
      }
      
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      
      console.log(`获取定位成功: ${coords.latitude}, ${coords.longitude} (精度: ${location.coords.accuracy}m)`);
      setCurrentLocation(coords);
      return coords;
    } catch (err) {
      console.error('定位错误:', err);
      setError('获取定位失败，已切换到西湖演示定位。');
      return useFallbackLocation();
    } finally {
      setLoading(false);
    }
  }, [setCurrentLocation, useFallbackLocation, validateLocation]);

  const startLocationUpdates = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('未授予定位权限。');
        return;
      }

      locationWatchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 5,
          timeInterval: 3000,
        },
        (location) => {
          if (validateLocation(location) && filterLocation(location)) {
            const coords = {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            };
            
            console.log(`位置更新: ${coords.latitude}, ${coords.longitude} (精度: ${location.coords.accuracy}m)`);
            setCurrentLocation(coords);
          }
        }
      );
    } catch (err) {
      console.error('启动位置监听失败:', err);
      setError('启动位置监听失败。');
    }
  }, [setCurrentLocation, validateLocation, filterLocation]);

  const stopLocationUpdates = useCallback(() => {
    if (locationWatchRef.current) {
      locationWatchRef.current.remove();
      locationWatchRef.current = null;
      console.log('已停止位置监听');
    }
  }, []);

  useEffect(() => {
    getCurrentLocation();
    
    return () => {
      stopLocationUpdates();
    };
  }, [getCurrentLocation, stopLocationUpdates]);

  return { 
    getCurrentLocation, 
    startLocationUpdates, 
    stopLocationUpdates, 
    error, 
    loading 
  };
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

export function useCheckIn() {
  const addItem = useAppStore((state) => state.addItem);

  const performCheckIn = useCallback(
    async (poiData: CheckInInput) => {
      return addItem({
        ...poiData,
        images: poiData.images ?? [],
        note: poiData.note ?? '',
        tags: poiData.tags ?? [],
      });
    },
    [addItem]
  );

  return { performCheckIn };
}