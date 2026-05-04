import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS, SPACING } from '../constants';
import { CheckInItem } from '../types';
import { formatDate, formatDistance } from '../utils';
import { StatusBadge } from './StatusBadge';
import type { RootStackParamList } from '../navigation/AppNavigator';

interface CheckInCardProps {
  item: CheckInItem;
  onPress?: () => void;
}

export const CheckInCard: React.FC<CheckInCardProps> = ({ item, onPress }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    navigation.navigate('Detail', { itemId: item.id });
  };

  return (
    <TouchableOpacity activeOpacity={0.82} onPress={handlePress} style={styles.card}>
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: item.images[0] || 'https://picsum.photos/seed/footprint-empty/600/420' }}
          style={styles.image}
        />
        <View style={styles.photoBadge}>
          <Ionicons name="images-outline" size={12} color={COLORS.textSecondary} />
          <Text style={styles.photoBadgeText}>{Math.max(item.images.length, 1)}张</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.titleBlock}>
            <Text numberOfLines={1} style={styles.name}>
              {item.name}
            </Text>
            <Text numberOfLines={1} style={styles.city}>
              {item.city}
            </Text>
          </View>
          <StatusBadge isVisited={item.isVisited} size="small" />
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={14} color={COLORS.textTertiary} />
          <Text style={styles.metaText}>{formatDate(item.createdAt)}</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.metaText}>{formatDistance(item.distance)}</Text>
        </View>

        <Text numberOfLines={2} style={styles.note}>
          {item.note || '写下一句简短记录，让这次探索更有意义。'}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 8,
    flexDirection: 'row',
    marginBottom: SPACING.md,
    padding: 10,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  imageWrap: {
    position: 'relative',
  },
  image: {
    backgroundColor: COLORS.border,
    borderRadius: 8,
    height: 86,
    width: 104,
  },
  photoBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 999,
    bottom: 7,
    flexDirection: 'row',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    position: 'absolute',
    right: 7,
  },
  photoBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    marginLeft: 12,
    minHeight: 86,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
  },
  name: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  city: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 8,
  },
  metaText: {
    color: COLORS.textTertiary,
    fontSize: 12,
    marginLeft: 4,
  },
  dot: {
    color: COLORS.textTertiary,
    marginHorizontal: 6,
  },
  note: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 8,
  },
});
