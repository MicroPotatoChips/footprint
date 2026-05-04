import React from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CheckInCard } from '../components';
import { COLORS, SPACING } from '../constants';
import { useAppStore } from '../store';
import { FilterType } from '../types';
import { groupByMonth } from '../utils';

const FILTERS: Array<{ key: FilterType; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'visited', label: '已打卡' },
  { key: 'wishlist', label: '清单' },
];

export const TimelineScreen: React.FC = () => {
  const items = useAppStore((state) => state.items);
  const filter = useAppStore((state) => state.timelineFilter);
  const setFilter = useAppStore((state) => state.setTimelineFilter);
  const [refreshing, setRefreshing] = React.useState(false);

  const filteredItems = React.useMemo(() => {
    if (filter === 'visited') {
      return items.filter((item) => item.isVisited);
    }
    if (filter === 'wishlist') {
      return items.filter((item) => !item.isVisited);
    }
    return items;
  }, [filter, items]);

  const groupedData = React.useMemo(() => groupByMonth(filteredItems), [filteredItems]);

  const refresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>时间线</Text>
        <TouchableOpacity style={styles.filterIcon}>
          <Ionicons name="filter-outline" size={21} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.filterContainer}>
        {FILTERS.map((item) => {
          const active = filter === item.key;
          const activeColor = item.key === 'wishlist' ? COLORS.secondary : COLORS.primary;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => setFilter(item.key)}
              style={[styles.filterButton, active && { backgroundColor: activeColor }]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {groupedData.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="map-outline" size={42} color={COLORS.textTertiary} />
            <Text style={styles.emptyTitle}>暂无记录</Text>
            <Text style={styles.emptyText}>去地图页添加你的第一个足迹。</Text>
          </View>
        ) : (
          groupedData.map((group) => (
            <View key={group.month} style={styles.monthGroup}>
              <View style={styles.monthRail} />
              <View style={styles.monthDot} />
              <View style={styles.monthContent}>
                <View style={styles.monthHeader}>
                  <Text style={styles.monthTitle}>{group.month}</Text>
                  <Text style={styles.monthCount}>{group.items.length}条</Text>
                </View>
                {group.items.map((item) => (
                  <CheckInCard key={item.id} item={item} />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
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
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 12,
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? 56 : 34,
  },
  title: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  filterIcon: {
    padding: 6,
    position: 'absolute',
    right: SPACING.lg,
    top: Platform.OS === 'ios' ? 50 : 28,
  },
  filterContainer: {
    backgroundColor: COLORS.card,
    flexDirection: 'row',
    gap: 8,
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  filterButton: {
    backgroundColor: '#EEF3F8',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  filterTextActive: {
    color: COLORS.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'ios' ? 96 : 80,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  monthGroup: {
    flexDirection: 'row',
    position: 'relative',
  },
  monthRail: {
    backgroundColor: COLORS.primary,
    bottom: 0,
    left: 4,
    position: 'absolute',
    top: 14,
    width: 2,
  },
  monthDot: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.primary,
    borderRadius: 6,
    borderWidth: 3,
    height: 12,
    marginTop: 4,
    width: 12,
  },
  monthContent: {
    flex: 1,
    marginLeft: 14,
  },
  monthHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  monthTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  monthCount: {
    color: COLORS.textTertiary,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 120,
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
  },
});
