import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MapView, Marker } from 'expo-gaode-map';
import { CHECKIN_DISTANCE, COLORS, DEFAULT_LOCATION, SPACING } from '../constants';
import { useCheckIn, useLocation } from '../hooks';
import { useAppStore } from '../store';
import { MapPoi } from '../types';
import { canCheckIn, formatDistance, getDistance } from '../utils';
import { StatusBadge } from '../components';
import type { RootStackParamList } from '../navigation/AppNavigator';

interface SearchResult {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
}

const POIS: MapPoi[] = [
  {
    id: 'west-lake-bridge',
    name: '西湖断桥',
    latitude: 30.25906,
    longitude: 120.1477,
    city: '杭州市西湖区',
    address: '北山街与白堤交叉口',
    image: 'https://picsum.photos/seed/west-lake-bridge/600/420',
  },
  {
    id: 'baoshi-mountain',
    name: '宝石山',
    latitude: 30.26258,
    longitude: 120.14131,
    city: '杭州市西湖区',
    address: '葛岭路',
    image: 'https://picsum.photos/seed/baoshi-mountain/600/420',
  },
  {
    id: 'leifeng-pagoda',
    name: '雷峰塔',
    latitude: 30.23605,
    longitude: 120.14894,
    city: '杭州市西湖区',
    address: '南山路15号',
    image: 'https://picsum.photos/seed/leifeng-pagoda/600/420',
  },
  {
    id: 'lingyin-temple',
    name: '灵隐寺',
    latitude: 30.24064,
    longitude: 120.10295,
    city: '杭州市西湖区',
    address: '法云弄1号',
    image: 'https://picsum.photos/seed/lingyin-temple/600/420',
  },
  {
    id: 'hangzhou-tower',
    name: '杭州塔',
    latitude: 30.273,
    longitude: 120.1637,
    city: '杭州市拱墅区',
    address: '武林广场1号',
    image: 'https://picsum.photos/seed/hangzhou-tower/600/420',
  },
];

export { POIS };

export const MapScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { getCurrentLocation, error, loading } = useLocation();
  const { performCheckIn } = useCheckIn();
  const currentLocation = useAppStore((state) => state.currentLocation);
  const items = useAppStore((state) => state.items);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPoi, setSelectedPoi] = useState<MapPoi | null>(null);
  const [note, setNote] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [mapRegion, setMapRegion] = useState({
    latitude: DEFAULT_LOCATION.latitude,
    longitude: DEFAULT_LOCATION.longitude,
    latitudeDelta: 0.02,
    longitudeDelta: 0.02,
  });
  const [mapType, setMapType] = useState<'standard' | 'satellite'>('standard');
  const [mapLoaded, setMapLoaded] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [useGaodeSearch, setUseGaodeSearch] = useState(false);
  const [nearbyPois, setNearbyPois] = useState<SearchResult[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const mapRef = React.useRef<any>(null);

  const getPoiDistance = useCallback((poi: MapPoi) => {
    if (!currentLocation) {
      return Number.POSITIVE_INFINITY;
    }
    return getDistance(currentLocation.latitude, currentLocation.longitude, poi.latitude, poi.longitude);
  }, [currentLocation]);

  const getExistingItem = useCallback((poi: MapPoi) =>
    items.find(
      (item) =>
        Math.abs(item.latitude - poi.latitude) < 0.0001 &&
        Math.abs(item.longitude - poi.longitude) < 0.0001
    ), [items]);

  const filteredPois = useMemo(() => {
    if (useGaodeSearch) {
      return searchResults.map((result) => ({
        id: result.id || `gaode-${result.name}-${result.latitude}-${result.longitude}`,
        name: result.name,
        latitude: result.latitude,
        longitude: result.longitude,
        city: result.address || '未知位置',
        address: result.address || '',
        image: 'https://picsum.photos/seed/gaode-poi/600/420',
      })).sort((a, b) => {
        const distanceA = getPoiDistance(a);
        const distanceB = getPoiDistance(b);
        return distanceA - distanceB;
      });
    }
    
    if (nearbyPois.length > 0) {
      return nearbyPois.map((result) => ({
        id: result.id || `nearby-${result.name}-${result.latitude}-${result.longitude}`,
        name: result.name,
        latitude: result.latitude,
        longitude: result.longitude,
        city: result.address || '未知位置',
        address: result.address || '',
        image: 'https://picsum.photos/seed/nearby-poi/600/420',
      })).sort((a, b) => {
        const distanceA = getPoiDistance(a);
        const distanceB = getPoiDistance(b);
        return distanceA - distanceB;
      });
    }
    
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) {
      return POIS.sort((a, b) => {
        const distanceA = getPoiDistance(a);
        const distanceB = getPoiDistance(b);
        return distanceA - distanceB;
      });
    }
    return POIS.filter((poi) =>
      [poi.name, poi.city, poi.address].some((field) => field.toLowerCase().includes(keyword))
    ).sort((a, b) => {
      const distanceA = getPoiDistance(a);
      const distanceB = getPoiDistance(b);
      return distanceA - distanceB;
    });
  }, [searchQuery, searchResults, useGaodeSearch, nearbyPois, getPoiDistance]);

  const openPoi = (poi: MapPoi) => {
    setSelectedPoi(poi);
    setNote('');
    setImages([]);
    setMapRegion({
      latitude: poi.latitude,
      longitude: poi.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    });
  };

  const toggleMapType = () => {
    setMapType((prev) => (prev === 'standard' ? 'satellite' : 'standard'));
  };

  const searchNearbyPois = useCallback(async () => {
    if (!currentLocation || !mapLoaded) {
      return;
    }

    setLoadingNearby(true);
    try {
      const webServiceKey = process.env.EXPO_PUBLIC_AMAP_WEB_SERVICE_KEY || '';
      if (!webServiceKey) {
        console.warn('Web Service API key not configured, skipping nearby search');
        setLoadingNearby(false);
        return;
      }

      const params = new URLSearchParams({
        key: webServiceKey,
        keywords: '',
        location: `${currentLocation.longitude},${currentLocation.latitude}`,
        radius: '2000',
        output: 'json',
        offset: '20',
        page: '1',
        extensions: 'all',
      });

      const url = `https://restapi.amap.com/v3/place/around?${params.toString()}`;
      console.log('搜索附近POI URL:', url);

      const response = await fetch(url);
      const data = await response.json();
      console.log('附近POI搜索结果:', JSON.stringify(data, null, 2));
      
      if (data.status === '1' && data.pois && data.pois.length > 0) {
        const results = data.pois.slice(0, 20).map((poi: any) => {
          const [longitude, latitude] = poi.location.split(',').map(Number);
          return {
            id: poi.id || `nearby-${poi.name}-${latitude}-${longitude}`,
            name: poi.name,
            latitude: latitude,
            longitude: longitude,
            address: poi.address || poi.pname || '',
            city: poi.cityname || poi.adname || '未知位置',
          };
        });
        setNearbyPois(results);
        console.log(`找到 ${results.length} 个附近POI`);
      } else {
        console.warn('附近POI搜索失败:', data.info, data.infocode);
        setNearbyPois([]);
      }
    } catch (error) {
      console.error('搜索附近POI错误:', error);
      setNearbyPois([]);
    } finally {
      setLoadingNearby(false);
    }
  }, [currentLocation, mapLoaded]);

  const handleSearch = useCallback(async (keyword: string) => {
    if (!keyword.trim()) {
      setUseGaodeSearch(false);
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const webServiceKey = process.env.EXPO_PUBLIC_AMAP_WEB_SERVICE_KEY || '';
      if (!webServiceKey) {
        throw new Error('Web Service API key not configured');
      }

      const params = new URLSearchParams({
        key: webServiceKey,
        keywords: keyword,
        city: currentLocation ? '杭州' : '全国',
        output: 'json',
        offset: '20',
        page: '1',
        extensions: 'all',
      });

      const response = await fetch(
        `https://restapi.amap.com/v3/place/text?${params.toString()}`
      );
      
      const data = await response.json();
      
      if (data.status === '1' && data.pois && data.pois.length > 0) {
        const results = data.pois.slice(0, 10).map((poi: any) => {
          const [longitude, latitude] = poi.location.split(',').map(Number);
          return {
            id: poi.id || `gaode-${poi.name}-${latitude}-${longitude}`,
            name: poi.name,
            latitude: latitude,
            longitude: longitude,
            address: poi.address || poi.pname || '',
            city: poi.cityname || poi.adname || '未知位置',
          };
        });
        setSearchResults(results);
        setUseGaodeSearch(true);
        
        if (results.length > 0) {
          const newRegion = {
            latitude: results[0].latitude,
            longitude: results[0].longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          };
          
          setMapRegion(newRegion);
          console.log(`搜索结果地图定位到: ${results[0].latitude}, ${results[0].longitude}`);
          
          try {
            if (mapRef.current) {
              console.log('地图ref对象:', Object.keys(mapRef.current));
              
              if (typeof mapRef.current.setCenter === 'function') {
                await mapRef.current.setCenter({
                  latitude: results[0].latitude,
                  longitude: results[0].longitude,
                });
                console.log('搜索结果地图中心已更新 (setCenter)');
                
                if (typeof mapRef.current.setZoom === 'function') {
                  await mapRef.current.setZoom(15);
                  console.log('搜索结果地图缩放已更新 (setZoom)');
                }
              } else {
                console.log('地图ref可用，但没有找到setCenter方法');
              }
            } else {
              console.log('地图ref不可用');
            }
          } catch (error) {
            console.error('更新搜索结果地图相机位置失败:', error);
          }
        }
      } else {
        setSearchResults([]);
        setUseGaodeSearch(false);
        if (data.infocode === '10021') {
          console.warn('搜索API QPS限制，请稍后重试');
          Alert.alert('搜索过于频繁', '搜索请求过于频繁，请稍后再试。');
        } else if (data.infocode === '10001' || data.infocode === '10002') {
          Alert.alert('API Key错误', '请检查高德地图Web Service API Key是否正确配置');
        } else if (data.infocode === '10003') {
          Alert.alert('权限不足', '当前API Key没有访问POI搜索服务的权限');
        } else {
          Alert.alert('未找到结果', `没有找到"${keyword}"相关的地点`);
        }
      }
    } catch (error) {
      console.error('Search failed:', error);
      setUseGaodeSearch(false);
      setSearchResults([]);
      Alert.alert('搜索失败', '无法连接到高德地图搜索服务，请检查网络连接后重试。');
    } finally {
      setIsSearching(false);
    }
  }, [currentLocation]);

  useEffect(() => {
    if (currentLocation && mapLoaded) {
      const updateMapLocation = async () => {
        console.log(`开始更新地图位置: ${currentLocation.latitude}, ${currentLocation.longitude}`);
        
        const convertedLocation = await convertGPSToAMap(currentLocation.latitude, currentLocation.longitude);
        console.log(`转换后的地图位置: ${convertedLocation.latitude}, ${convertedLocation.longitude}`);
        
        const newRegion = {
          latitude: convertedLocation.latitude,
          longitude: convertedLocation.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        };
        
        setMapRegion(newRegion);
        
        try {
          if (mapRef.current) {
            console.log('地图ref对象:', Object.keys(mapRef.current));
            
            if (typeof mapRef.current.setCenter === 'function') {
              await mapRef.current.setCenter({
                latitude: convertedLocation.latitude,
                longitude: convertedLocation.longitude,
              });
              console.log('地图中心已更新到用户位置 (setCenter)');
              
              if (typeof mapRef.current.setZoom === 'function') {
                await mapRef.current.setZoom(15);
                console.log('地图缩放已更新 (setZoom)');
              }
            } else {
              console.log('地图ref可用，但没有找到setCenter方法');
            }
          } else {
            console.log('地图ref不可用');
          }
        } catch (error) {
          console.error('更新地图相机位置失败:', error);
        }
      };
      updateMapLocation();
    }
  }, [currentLocation, mapLoaded]);

  const handleMapLoad = async () => {
    console.log('地图加载完成');
    setMapLoaded(true);
    
    if (currentLocation) {
      const convertedLocation = await convertGPSToAMap(currentLocation.latitude, currentLocation.longitude);
      const newRegion = {
        latitude: convertedLocation.latitude,
        longitude: convertedLocation.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      };
      
      setMapRegion(newRegion);
      
      try {
        if (mapRef.current) {
          console.log('地图ref对象:', Object.keys(mapRef.current));
          
          if (typeof mapRef.current.setCenter === 'function') {
            await mapRef.current.setCenter({
              latitude: convertedLocation.latitude,
              longitude: convertedLocation.longitude,
            });
            console.log('地图加载后中心已更新到用户位置 (setCenter)');
            
            if (typeof mapRef.current.setZoom === 'function') {
              await mapRef.current.setZoom(15);
              console.log('地图加载后缩放已更新 (setZoom)');
            }
          } else {
            console.log('地图ref可用，但没有找到setCenter方法');
          }
        } else {
          console.log('地图ref不可用');
        }
      } catch (error) {
        console.error('地图加载后更新相机位置失败:', error);
      }
      
      searchNearbyPois();
    }
  };

  const convertGPSToAMap = async (latitude: number, longitude: number) => {
    try {
      const webServiceKey = process.env.EXPO_PUBLIC_AMAP_WEB_SERVICE_KEY || '';
      if (!webServiceKey) {
        console.warn('Web Service API key not configured, using original coordinates');
        return { latitude, longitude };
      }

      const url = `https://restapi.amap.com/v3/assistant/coordinate/convert?key=${webServiceKey}&coordsys=gps&locations=${longitude},${latitude}&output=json`;
      console.log(`坐标转换URL: ${url}`);

      const response = await fetch(url);
      
      console.log(`坐标转换响应状态: ${response.status}`);
      const data = await response.json();
      console.log(`坐标转换响应数据:`, JSON.stringify(data, null, 2));
      
      if (data.status === '1' && data.locations) {
        const [amapLongitude, amapLatitude] = data.locations.split(',').map(Number);
        console.log(`GPS坐标转换: ${latitude},${longitude} -> ${amapLatitude},${amapLongitude}`);
        return { latitude: amapLatitude, longitude: amapLongitude };
      } else {
        console.warn('坐标转换失败，使用原始坐标');
        console.warn(`API状态: ${data.status}, 信息: ${data.info}, 错误码: ${data.infocode}`);
        return { latitude, longitude };
      }
    } catch (error) {
      console.error('坐标转换错误:', error);
      return { latitude, longitude };
    }
  };

  const pickImage = async () => {
    const libraryPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!libraryPermission.granted) {
      Alert.alert(
        '需要相册权限',
        '请在设置中允许访问相册，以便添加地点照片。',
        [
          { text: '取消', style: 'cancel' },
          { text: '去设置', onPress: () => {
            if (Platform.OS === 'android') {
              Linking.openSettings();
            }
          }},
        ]
      );
      return;
    }

    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    if (!cameraPermission.granted) {
      Alert.alert(
        '需要相机权限',
        '请在设置中允许访问相机，以便拍摄照片。',
        [
          { text: '取消', style: 'cancel' },
          { text: '去设置', onPress: () => {
            if (Platform.OS === 'android') {
              Linking.openSettings();
            }
          }},
        ]
      );
      return;
    }

    Alert.alert(
      '选择图片来源',
      '请选择图片来源',
      [
        {
          text: '相册',
          onPress: async () => {
            try {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.82,
              });

              if (!result.canceled && result.assets[0]?.uri) {
                setImages((value) => [...value, result.assets[0].uri].slice(0, 9));
              }
            } catch (error) {
              console.error('打开相册失败:', error);
              Alert.alert('错误', '打开相册失败，请重试。');
            }
          },
        },
        {
          text: '相机',
          onPress: async () => {
            try {
              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.82,
              });

              if (!result.canceled && result.assets[0]?.uri) {
                setImages((value) => [...value, result.assets[0].uri].slice(0, 9));
              }
            } catch (error) {
              console.error('打开相机失败:', error);
              Alert.alert('错误', '打开相机失败，请重试。');
            }
          },
        },
        {
          text: '取消',
          style: 'cancel',
        },
      ]
    );
  };

  const handleCheckIn = async () => {
    if (!selectedPoi) {
      Alert.alert('请选择地点', '点击地图上的地点后再打卡或加入清单。');
      return;
    }

    const distance = getPoiDistance(selectedPoi);
    const item = await performCheckIn({
      name: selectedPoi.name,
      latitude: selectedPoi.latitude,
      longitude: selectedPoi.longitude,
      city: selectedPoi.city,
      address: selectedPoi.address,
      images: images.length > 0 ? images : [selectedPoi.image ?? 'https://picsum.photos/seed/footprint/600/420'],
      note,
      tags: canCheckIn(distance) ? [selectedPoi.city] : ['旅行清单'],
    });

    const near = canCheckIn(distance);
    Alert.alert(
      near ? '打卡成功' : '已加入旅行清单',
      near
        ? `你在距离 ${formatDistance(distance)} 的位置记录了 ${selectedPoi.name}。`
        : `距离超过 ${CHECKIN_DISTANCE} 米，已先加入未来想去的清单。`,
      [
        { text: '继续探索', style: 'cancel' },
        { text: '查看详情', onPress: () => navigation.navigate('Detail', { itemId: item.id }) },
      ]
    );

    setSelectedPoi(null);
    setNote('');
    setImages([]);
  };

  useEffect(() => {
    if (currentLocation && mapLoaded) {
      setMapRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      });
    }
  }, [currentLocation, mapLoaded]);

  useEffect(() => {
    const searchTimeout = setTimeout(() => {
      handleSearch(searchQuery);
    }, 500);

    return () => clearTimeout(searchTimeout);
  }, [searchQuery, handleSearch]);

  const handleSearchResultPress = (poi: MapPoi) => {
    navigation.navigate('Location', { searchResults: [poi] });
  };

  const selectedDistance = selectedPoi ? getPoiDistance(selectedPoi) : Number.POSITIVE_INFINITY;
  const selectedIsNear = selectedPoi ? canCheckIn(selectedDistance) : false;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={20} color={COLORS.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="搜索地点、餐馆、景点"
            placeholderTextColor={COLORS.textTertiary}
            style={styles.searchInput}
          />
          {isSearching && (
            <ActivityIndicator size="small" color={COLORS.primary} />
          )}
          {searchQuery.length > 0 && !isSearching && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
        {error && <Text style={styles.locationHint}>{error}</Text>}
      </View>

      {useGaodeSearch && searchResults.length > 0 ? (
        <View style={styles.searchResultsList}>
          <View style={styles.searchResultsHeader}>
            <Text style={styles.searchResultsTitle}>搜索结果</Text>
            <Text style={styles.searchResultsCount}>找到 {searchResults.length} 个结果</Text>
          </View>
          <ScrollView style={styles.resultsScroll}>
            {filteredPois.map((poi) => {
              const distance = getPoiDistance(poi);
              return (
                <TouchableOpacity
                  key={poi.id}
                  onPress={() => handleSearchResultPress(poi)}
                  style={styles.searchResultItem}
                >
                  <View style={styles.resultContent}>
                    <View style={styles.resultIcon}>
                      <Ionicons name="location" size={20} color={COLORS.secondary} />
                    </View>
                    <View style={styles.resultInfo}>
                      <Text style={styles.resultName}>{poi.name}</Text>
                      <Text style={styles.resultAddress} numberOfLines={1}>{poi.city} {poi.address}</Text>
                    </View>
                    <View style={styles.resultDistance}>
                      <Text style={styles.resultDistanceText}>{formatDistance(distance)}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : (
        <View style={styles.map}>
          <MapView
            ref={mapRef}
            style={styles.map}
            initialCameraPosition={{
              target: {
                latitude: mapRegion.latitude,
                longitude: mapRegion.longitude,
              },
              zoom: 15,
            }}
            onCameraIdle={(event) => {
              const { cameraPosition } = event.nativeEvent;
              setMapRegion({
                latitude: cameraPosition.target?.latitude || mapRegion.latitude,
                longitude: cameraPosition.target?.longitude || mapRegion.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              });
            }}
            mapType={mapType === 'standard' ? 1 : 2}
            myLocationEnabled
            compassEnabled
            scaleControlsEnabled
            zoomGesturesEnabled
            scrollGesturesEnabled
            rotateGesturesEnabled
            onLoad={handleMapLoad}
          >
            {currentLocation && (
              <Marker
                position={{
                  latitude: currentLocation.latitude,
                  longitude: currentLocation.longitude,
                }}
                title="我的位置"
              >
                <View style={styles.userLocationMarker}>
                  <View style={styles.userLocationDot} />
                  <View style={styles.userLocationRing} />
                </View>
              </Marker>
            )}

            {filteredPois.filter(poi => {
              const existing = getExistingItem(poi);
              return existing !== undefined;
            }).map((poi) => {
              const existing = getExistingItem(poi);
              const near = canCheckIn(getPoiDistance(poi));
              const isVisited = existing?.isVisited ?? near;
              const isSelected = selectedPoi?.id === poi.id;
              const isWishlist = existing && !existing.isVisited;

              let markerColor = COLORS.textTertiary;
              let markerIcon = 'location-outline';
              
              if (isVisited) {
                markerColor = COLORS.primary;
                markerIcon = 'checkmark-circle';
              } else if (isWishlist) {
                markerColor = COLORS.secondary;
                markerIcon = 'heart';
              } else if (near) {
                markerColor = COLORS.warning;
                markerIcon = 'navigate-circle';
              }

              return (
                <Marker
                  key={poi.id}
                  position={{
                    latitude: poi.latitude,
                    longitude: poi.longitude,
                  }}
                  title={poi.name}
                  onMarkerPress={() => openPoi(poi)}
                >
                  <View style={[
                    styles.customMarker,
                    isSelected && styles.selectedMarker,
                    { backgroundColor: markerColor }
                  ]}>
                    <Ionicons 
                      name={markerIcon as any} 
                      size={14} 
                      color={COLORS.white} 
                    />
                  </View>
                </Marker>
              );
            })}

            {items.filter(item => {
              const existsInFilteredPois = filteredPois.some(poi => 
                Math.abs(poi.latitude - item.latitude) < 0.0001 && 
                Math.abs(poi.longitude - item.longitude) < 0.0001
              );
              return !existsInFilteredPois;
            }).map((item) => {
              const isVisited = item.isVisited;
              const isSelected = selectedPoi && 
                Math.abs(selectedPoi.latitude - item.latitude) < 0.0001 && 
                Math.abs(selectedPoi.longitude - item.longitude) < 0.0001;

              let markerColor = isVisited ? COLORS.primary : COLORS.secondary;
              let markerIcon = isVisited ? 'checkmark-circle' : 'heart';

              return (
                <Marker
                  key={item.id}
                  position={{
                    latitude: item.latitude,
                    longitude: item.longitude,
                  }}
                  title={item.name || '未知地点'}
                  onMarkerPress={() => {
                    setSelectedPoi({
                      id: item.id,
                      name: item.name || '未知地点',
                      latitude: item.latitude,
                      longitude: item.longitude,
                      city: item.city || '未知城市',
                      address: item.address || '',
                      image: item.images?.[0] || 'https://picsum.photos/seed/item/600/420',
                    });
                  }}
                >
                  <View style={[
                    styles.customMarker,
                    isSelected && styles.selectedMarker,
                    { backgroundColor: markerColor }
                  ]}>
                    <Ionicons 
                      name={markerIcon as any} 
                      size={14} 
                      color={COLORS.white} 
                    />
                  </View>
                </Marker>
              );
            })}
          </MapView>

          <View style={styles.mapActions}>
            <TouchableOpacity onPress={toggleMapType} style={styles.mapButton}>
              <Ionicons 
                name={mapType === 'standard' ? 'layers-outline' : 'map-outline'} 
                size={22} 
                color={COLORS.text} 
              />
            </TouchableOpacity>
            <TouchableOpacity disabled={loading} onPress={getCurrentLocation} style={styles.mapButton}>
              <Ionicons name="locate-outline" size={22} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {selectedPoi ? (
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={styles.poiHeader}>
            <Image source={{ uri: selectedPoi.image }} style={styles.poiImage} />
            <View style={styles.poiInfo}>
              <Text style={styles.poiName}>{selectedPoi.name}</Text>
              <Text style={styles.poiAddress}>{selectedPoi.city} {selectedPoi.address}</Text>
              <View style={styles.distanceRow}>
                <Ionicons name="navigate-outline" size={14} color={COLORS.secondary} />
                <Text style={styles.distanceText}>距离你 {formatDistance(selectedDistance)}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => setSelectedPoi(null)} style={styles.closeButton}>
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.statusStrip, selectedIsNear ? styles.nearStrip : styles.farStrip]}>
            <Ionicons
              name={selectedIsNear ? 'checkmark-done-circle' : 'trail-sign-outline'}
              size={24}
              color={selectedIsNear ? COLORS.primary : COLORS.secondary}
            />
            <View style={styles.stripTextBlock}>
              <Text style={[styles.stripTitle, { color: selectedIsNear ? COLORS.primaryDark : COLORS.secondaryDark }]}>
                {selectedIsNear ? '在200米范围内' : '超过200米距离'}
              </Text>
              <Text style={styles.stripSubtitle}>
                {selectedIsNear ? '可在领地中打卡记录' : '可加入旅行清单，规划未来行程'}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionLabel}>添加照片（最多9张）</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoRow}>
            {images.map((uri) => (
              <Image key={uri} source={{ uri }} style={styles.uploadedImage} />
            ))}
            <TouchableOpacity disabled={images.length >= 9} onPress={pickImage} style={styles.photoButton}>
              <Ionicons name="add" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </ScrollView>

          <Text style={styles.sectionLabel}>添加备注（可选）</Text>
          <View style={styles.noteBox}>
            <TextInput
              value={note}
              onChangeText={setNote}
              maxLength={200}
              multiline
              placeholder="写下你想去的理由或此刻计划..."
              placeholderTextColor={COLORS.textTertiary}
              style={styles.noteInput}
            />
            <Text style={styles.charCount}>{note.length}/200</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.86}
            onPress={handleCheckIn}
            style={[styles.primaryButton, selectedIsNear ? styles.checkButton : styles.wishlistButton]}
          >
            <Text style={styles.primaryButtonText}>{selectedIsNear ? '立即打卡' : '加入旅行清单'}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    flex: 1,
  },
  searchContainer: {
    left: SPACING.md,
    position: 'absolute',
    right: SPACING.md,
    top: Platform.OS === 'ios' ? 54 : 24,
    zIndex: 10,
  },
  searchBar: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 8,
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  searchInput: {
    color: COLORS.text,
    flex: 1,
    fontSize: 15,
    marginLeft: 8,
  },
  locationHint: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 8,
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  map: {
    flex: 1,
  },
  mapErrorContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 120 : 90,
    left: SPACING.md,
    right: SPACING.md,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    zIndex: 5,
  },
  mapErrorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  mapActions: {
    bottom: 194,
    gap: 12,
    position: 'absolute',
    right: SPACING.md,
  },
  mapButton: {
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    width: 44,
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    bottom: 0,
    left: 0,
    padding: SPACING.md,
    paddingBottom: Platform.OS === 'ios' ? 32 : SPACING.md,
    position: 'absolute',
    right: 0,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 10,
  },
  grabber: {
    alignSelf: 'center',
    backgroundColor: COLORS.border,
    borderRadius: 999,
    height: 4,
    marginBottom: 14,
    width: 38,
  },
  poiHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
  },
  poiImage: {
    backgroundColor: COLORS.border,
    borderRadius: 8,
    height: 74,
    width: 84,
  },
  poiInfo: {
    flex: 1,
    marginLeft: 12,
  },
  poiName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  poiAddress: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
  },
  distanceRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 7,
  },
  distanceText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
  },
  closeButton: {
    padding: 3,
  },
  statusStrip: {
    alignItems: 'center',
    borderRadius: 8,
    flexDirection: 'row',
    marginTop: SPACING.md,
    padding: 12,
  },
  nearStrip: {
    backgroundColor: COLORS.primaryLight,
  },
  farStrip: {
    backgroundColor: COLORS.secondaryLight,
  },
  stripTextBlock: {
    marginLeft: 10,
  },
  stripTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  stripSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
  sectionLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    marginTop: SPACING.md,
  },
  photoRow: {
    marginTop: 8,
  },
  uploadedImage: {
    backgroundColor: COLORS.border,
    borderRadius: 8,
    height: 58,
    marginRight: 8,
    width: 64,
  },
  photoButton: {
    alignItems: 'center',
    backgroundColor: '#F4F6FA',
    borderRadius: 8,
    height: 58,
    justifyContent: 'center',
    width: 64,
  },
  noteBox: {
    backgroundColor: '#F6F8FB',
    borderRadius: 8,
    marginTop: 8,
    minHeight: 74,
    padding: 12,
  },
  noteInput: {
    color: COLORS.text,
    fontSize: 14,
    minHeight: 46,
    padding: 0,
    textAlignVertical: 'top',
  },
  charCount: {
    alignSelf: 'flex-end',
    color: COLORS.textTertiary,
    fontSize: 11,
  },
  primaryButton: {
    alignItems: 'center',
    borderRadius: 8,
    marginTop: SPACING.md,
    paddingVertical: 14,
  },
  checkButton: {
    backgroundColor: COLORS.primary,
  },
  wishlistButton: {
    backgroundColor: COLORS.secondary,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  searchResultsList: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 110 : 80,
    left: SPACING.md,
    right: SPACING.md,
    bottom: 0,
    backgroundColor: COLORS.background,
  },
  searchResultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchResultsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  searchResultsCount: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  resultsScroll: {
    flex: 1,
  },
  searchResultItem: {
    backgroundColor: COLORS.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  resultContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  resultName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  resultAddress: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  resultDistance: {
    marginLeft: SPACING.sm,
  },
  resultDistanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  mapLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    zIndex: 10,
  },
  mapLoadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  customMarker: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: 14,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedMarker: {
    borderWidth: 2,
    borderColor: COLORS.white,
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  userLocationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
  },
  userLocationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    position: 'absolute',
  },
  userLocationRing: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(22, 167, 101, 0.2)',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
});