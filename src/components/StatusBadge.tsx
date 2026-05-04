import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../constants';

interface StatusBadgeProps {
  isVisited: boolean;
  size?: 'small' | 'medium';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ isVisited, size = 'medium' }) => {
  const badgeStyle = isVisited ? styles.visitedBadge : styles.wishlistBadge;
  const textStyle = isVisited ? styles.visitedText : styles.wishlistText;
  const text = isVisited ? '已打卡' : '未打卡';

  return (
    <View
      style={[
        styles.badge,
        badgeStyle,
        size === 'small' && styles.smallBadge,
      ]}
    >
      <Text
        style={[
          styles.text,
          textStyle,
          size === 'small' && styles.smallText,
        ]}
      >
        {text}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smallBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  visitedBadge: {
    backgroundColor: '#E8F5E9',
  },
  wishlistBadge: {
    backgroundColor: '#E3F2FD',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
  smallText: {
    fontSize: 11,
  },
  visitedText: {
    color: '#2E7D32',
  },
  wishlistText: {
    color: '#1976D2',
  },
});