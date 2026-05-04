import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS, SPACING, CHECKIN_DISTANCE } from '../constants';
import { useCheckIn, useLocation } from '../hooks';
import { useAppStore } from '../store';
import { canCheckIn, formatDistance, getDistance } from '../utils';
import { StatusBadge } from '../components';
import type { RootStackParamList, MainTabParamList } from '../navigation/AppNavigator';
import { POIS } from './MapScreen';

type LocationRouteProp = RouteProp<MainTabParamList, 'Location'>;

export const LocationScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<LocationRouteProp>();
  const { performCheckIn } = useCheckIn();
  const { getCurrentLocation, error: locationError, loading: locationLoading } = useLocation();
  const currentLocation = useAppStore((state) => state.currentLocation);
  const items = useAppStore((state) => state.items);

  const [selectedPoi, setSelectedPoi] = useState<any>(null);
  const [note, setNote] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [displayMode, setDisplayMode] = useState<'nearby' | 'search'>('nearby');

  useEffect(() => {
    if (route.params?.searchResults) {
      setSearchResults(route.params.searchResults);
      setDisplayMode('search');
      if (route.params.searchResults.length > 0) {
        setSelectedPoi(route.params.searchResults[0]);
      }
    }
  }, [route.params?.searchResults]);

  const getPoiDistance = (poi: any) => {
    if (!currentLocation) {
      return Number.POSITIVE_INFINITY;
    }
    return getDistance(currentLocation.latitude, currentLocation.longitude, poi.latitude, poi.longitude);
  };

  const getExistingItem = (poi: any) =>
    items.find(
      (item) =>
        Math.abs(item.latitude - poi.latitude) < 0.0001 &&
        Math.abs(item.longitude - poi.longitude) < 0.0001
    );

  const [nearbyPois, setNearbyPois] = useState<any[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [lastSearchTime, setLastSearchTime] = useState(0);
  const hasSearchedRef = useRef(false);

  const searchNearbyPois = useCallback(async () => {
    if (!currentLocation) {
      return;
    }

    const now = Date.now();
    const timeSinceLastSearch = now - lastSearchTime;
    
    if (timeSinceLastSearch < 3000) {
      console.log(`距离上次搜索仅${timeSinceLastSearch}ms，跳过本次搜索`);
      return;
    }

    setLoadingNearby(true);
    setLastSearchTime(now);
    try {
      const webServiceKey = process.env.EXPO_PUBLIC_AMAP_WEB_SERVICE_KEY || '';
      console.log('Web Service Key:', webServiceKey ? '已配置' : '未配置');
      
      if (!webServiceKey) {
        console.warn('Web Service API key not configured, using fallback POIs');
        const filtered = POIS.filter(poi => {
          const distance = getPoiDistance(poi);
          return distance <= 1000;
        }).sort((a: any, b: any) => {
          const distanceA = getPoiDistance(a);
          const distanceB = getPoiDistance(b);
          return distanceA - distanceB;
        });
        setNearbyPois(filtered.slice(0, 10));
        setRetryCount(0);
        return;
      }

      const params = new URLSearchParams({
        key: webServiceKey,
        keywords: '',
        location: `${currentLocation.longitude},${currentLocation.latitude}`,
        radius: '1000',
        output: 'json',
        offset: '10',
        page: '1',
        extensions: 'all',
      });

      const url = `https://restapi.amap.com/v3/place/around?${params.toString()}`;
      console.log('附近推荐搜索URL:', url);

      const response = await fetch(url);
      
      console.log('API响应状态:', response.status);
      const data = await response.json();
      console.log('API响应数据:', JSON.stringify(data, null, 2));
      
      if (data.status === '1' && data.pois && data.pois.length > 0) {
        const results = data.pois.slice(0, 10).map((poi: any) => {
          const [longitude, latitude] = poi.location.split(',').map(Number);
          return {
            id: poi.id || `nearby-${poi.name}-${latitude}-${longitude}`,
            name: poi.name,
            latitude: latitude,
            longitude: longitude,
            city: poi.cityname || poi.adname || '未知位置',
            address: poi.address || poi.pname || '',
            image: 'https://picsum.photos/seed/nearby-poi/600/420',
          };
        }).sort((a: any, b: any) => {
          const distanceA = getPoiDistance(a);
          const distanceB = getPoiDistance(b);
          return distanceA - distanceB;
        });
        
        setNearbyPois(results);
        console.log(`附近推荐搜索成功: 找到 ${results.length} 个1000米内的POI`);
        setRetryCount(0);
      } else if (data.infocode === '10021' && retryCount < 3) {
        const waitTime = 3000 + (retryCount * 2000);
        console.warn(`API QPS限制，等待${waitTime/1000}秒后重试 (第${retryCount + 1}次)`);
        setTimeout(() => {
          setRetryCount(retryCount + 1);
          setLoadingNearby(true);
          searchNearbyPois();
        }, waitTime);
        setLoadingNearby(false);
        return;
      } else {
        console.warn('附近推荐搜索失败，使用fallback POIs');
        console.warn('API状态:', data.status);
        console.warn('API信息:', data.info);
        console.warn('API错误码:', data.infocode);
        const filtered = POIS.filter(poi => {
          const distance = getPoiDistance(poi);
          return distance <= 1000;
        }).sort((a: any, b: any) => {
          const distanceA = getPoiDistance(a);
          const distanceB = getPoiDistance(b);
          return distanceA - distanceB;
        });
        setNearbyPois(filtered.slice(0, 10));
        setRetryCount(0);
      }
    } catch (error) {
      console.error('附近推荐搜索错误:', error);
      const filtered = POIS.filter(poi => {
        const distance = getPoiDistance(poi);
        return distance <= 1000;
      }).sort((a: any, b: any) => {
        const distanceA = getPoiDistance(a);
        const distanceB = getPoiDistance(b);
        return distanceA - distanceB;
      });
      setNearbyPois(filtered.slice(0, 10));
      setRetryCount(0);
    } finally {
      setLoadingNearby(false);
    }
  }, [currentLocation, getPoiDistance, retryCount, lastSearchTime]);

  useEffect(() => {
    if (currentLocation && displayMode === 'nearby' && !hasSearchedRef.current) {
      console.log('首次进入附近推荐模式，开始搜索');
      hasSearchedRef.current = true;
      searchNearbyPois();
    } else if (displayMode !== 'nearby') {
      hasSearchedRef.current = false;
    }
  }, [currentLocation, displayMode, searchNearbyPois]);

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
      Alert.alert('请选择地点', '请先选择一个地点进行打卡或加入清单。');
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
    setSearchResults([]);
  };

  const selectedDistance = selectedPoi ? getPoiDistance(selectedPoi) : Number.POSITIVE_INFINITY;
  const selectedIsNear = selectedPoi ? canCheckIn(selectedDistance) : false;

  const renderNearbyItem = ({ item }: { item: any }) => {
    const distance = getPoiDistance(item);
    const isSelected = selectedPoi?.id === item.id;
    const existing = getExistingItem(item);
    const isVisited = existing?.isVisited ?? false;

    return (
      <TouchableOpacity
        onPress={() => setSelectedPoi(item)}
        style={[styles.nearbyCard, isSelected && styles.nearbyCardSelected]}
      >
        <View style={styles.nearbyCardContent}>
          <Text style={[styles.nearbyCardName, isSelected && styles.nearbyCardNameSelected]}>{item.name}</Text>
          <Text style={styles.nearbyCardAddress} numberOfLines={1}>{item.city} {item.address}</Text>
          <View style={styles.nearbyCardFooter}>
            <StatusBadge isVisited={isVisited} />
            <Text style={styles.nearbyCardDistance}>{formatDistance(distance)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSearchResult = ({ item }: { item: any }) => {
    const distance = getPoiDistance(item);
    const isSelected = selectedPoi?.id === item.id;
    const existing = getExistingItem(item);
    const isVisited = existing?.isVisited ?? canCheckIn(distance);

    return (
      <TouchableOpacity
        onPress={() => setSelectedPoi(item)}
        style={[styles.resultItem, isSelected && styles.resultItemSelected]}
      >
        <View style={styles.resultContent}>
          <View style={[styles.resultIcon, isSelected && styles.resultIconSelected]}>
            <Ionicons name="location" size={20} color={isSelected ? COLORS.white : COLORS.secondary} />
          </View>
          <View style={styles.resultInfo}>
            <Text style={[styles.resultName, isSelected && styles.resultNameSelected]}>{item.name}</Text>
            <Text style={styles.resultAddress} numberOfLines={1}>{item.city} {item.address}</Text>
          </View>
          <View style={styles.resultRight}>
            <StatusBadge isVisited={isVisited} />
            <Text style={styles.resultDistance}>{formatDistance(distance)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (displayMode === 'nearby' && loadingNearby) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>附近推荐</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>正在搜索附近地点...</Text>
        </View>
      </View>
    );
  }

  if (displayMode === 'nearby' && nearbyPois.length === 0 && !loadingNearby) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>附近推荐</Text>
          <TouchableOpacity 
            onPress={() => {
              hasSearchedRef.current = false;
              setRetryCount(0);
              searchNearbyPois();
            }} 
            style={styles.refreshButton}
            disabled={loadingNearby}
          >
            <Ionicons 
              name="refresh" 
              size={24} 
              color={loadingNearby ? COLORS.textTertiary : COLORS.primary} 
            />
          </TouchableOpacity>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="location-outline" size={48} color={COLORS.textTertiary} />
          <Text style={styles.emptyTitle}>附近暂无地点</Text>
          <Text style={styles.emptyText}>1000米范围内没有找到相关地点</Text>
          <TouchableOpacity
            onPress={() => {
              hasSearchedRef.current = false;
              setRetryCount(0);
              searchNearbyPois();
            }}
            style={styles.retryButton}
          >
            <Text style={styles.retryButtonText}>重新搜索</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {displayMode === 'nearby' ? '附近推荐' : '打卡 / 清单'}
        </Text>
        {displayMode === 'nearby' && (
          <TouchableOpacity 
            onPress={() => {
              hasSearchedRef.current = false;
              setRetryCount(0);
              searchNearbyPois();
            }} 
            style={styles.refreshButton}
            disabled={loadingNearby}
          >
            <Ionicons 
              name="refresh" 
              size={24} 
              color={loadingNearby ? COLORS.textTertiary : COLORS.primary} 
            />
          </TouchableOpacity>
        )}
        {displayMode === 'search' && (
          <TouchableOpacity onPress={() => setDisplayMode('nearby')} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.resultsContainer}>
        <FlatList
          key={displayMode}
          data={displayMode === 'nearby' ? nearbyPois : searchResults}
          renderItem={displayMode === 'nearby' ? renderNearbyItem : renderSearchResult}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          numColumns={1}
        />
      </View>

      {selectedPoi && (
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
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingBottom: 12,
    paddingHorizontal: SPACING.lg,
    paddingTop: 56,
  },
  title: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  backButton: {
    position: 'absolute',
    left: SPACING.md,
    top: 56,
  },
  refreshButton: {
    position: 'absolute',
    right: SPACING.md,
    top: 56,
    padding: SPACING.sm,
  },
  resultsContainer: {
    flex: 1,
  },
  listContent: {
    padding: SPACING.md,
  },
  nearbyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginBottom: SPACING.sm,
    overflow: 'hidden',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 2,
    borderColor: 'transparent',
    width: '100%',
    padding: SPACING.md,
  },
  nearbyCardSelected: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryLight,
  },
  nearbyCardContent: {
    flex: 1,
  },
  nearbyCardName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  nearbyCardNameSelected: {
    color: COLORS.secondaryDark,
  },
  nearbyCardAddress: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: 6,
  },
  nearbyCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nearbyCardDistance: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  resultItem: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  resultItemSelected: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryLight,
  },
  resultContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F4F6FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultIconSelected: {
    backgroundColor: COLORS.secondary,
  },
  resultInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  resultName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  resultNameSelected: {
    color: COLORS.secondaryDark,
  },
  resultAddress: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  resultRight: {
    alignItems: 'flex-end',
  },
  resultDistance: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 120,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 120,
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    color: COLORS.textSecondary,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
  },
  emptyText: {
    color: COLORS.textTertiary,
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: SPACING.lg,
  },
  retryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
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
});