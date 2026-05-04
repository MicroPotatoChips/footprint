import React from 'react';
import { Alert, Image, Platform, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../constants';
import { useAppStore } from '../store';
import { exportToJSON } from '../utils';

interface MenuItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
}

const MenuItem: React.FC<MenuItemProps> = ({ icon, title, subtitle, onPress }) => (
  <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={styles.menuItem}>
    <View style={styles.menuIcon}>
      <Ionicons name={icon} size={21} color={COLORS.text} />
    </View>
    <View style={styles.menuText}>
      <Text style={styles.menuTitle}>{title}</Text>
      {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
    </View>
    <Ionicons name="chevron-forward" size={19} color={COLORS.textTertiary} />
  </TouchableOpacity>
);

export const ProfileScreen: React.FC = () => {
  const userProfile = useAppStore((state) => state.userProfile);
  const items = useAppStore((state) => state.items);
  const visitedCount = items.filter((item) => item.isVisited).length;
  const wishlistCount = items.filter((item) => !item.isVisited).length;
  const cityCount = new Set(items.map((item) => item.city)).size;

  const handleExport = async () => {
    try {
      const data = exportToJSON(items);
      if (Platform.OS === 'web') {
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `footprints-backup-${Date.now()}.json`;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({
          title: '足迹数据备份',
          message: data,
        });
      }
      Alert.alert('导出成功', '你的足迹数据已生成备份。');
    } catch {
      Alert.alert('导出失败', '请稍后再试。');
    }
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.userRow}>
            <Image source={{ uri: userProfile.avatar }} style={styles.avatar} />
            <View style={styles.userText}>
              <Text style={styles.nickname}>{userProfile.nickname}</Text>
              <Text style={styles.bio}>{userProfile.bio}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.settingsButton}>
            <Ionicons name="settings-outline" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: COLORS.primary }]}>{visitedCount}</Text>
            <Text style={styles.statLabel}>已打卡</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: COLORS.secondary }]}>{wishlistCount}</Text>
            <Text style={styles.statLabel}>旅行清单</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{cityCount}</Text>
            <Text style={styles.statLabel}>城市</Text>
          </View>
        </View>
      </View>

      <View style={styles.menuSection}>
        <MenuItem
          icon="star-outline"
          title="我的收藏"
          subtitle="收藏的重要地点或回忆"
          onPress={() => Alert.alert('我的收藏', '收藏功能已预留。')}
        />
        <MenuItem icon="cloud-upload-outline" title="数据备份" subtitle="导出本地记录，防止丢失" onPress={handleExport} />
        <MenuItem
          icon="help-circle-outline"
          title="帮助与反馈"
          subtitle="常见问题与意见反馈"
          onPress={() => Alert.alert('帮助与反馈', '感谢反馈，后续会接入正式渠道。')}
        />
        <MenuItem
          icon="information-circle-outline"
          title="关于我们"
          subtitle="应用介绍与版本信息"
          onPress={() => Alert.alert('关于足迹', '足迹 v1.0.0\n记录每一次探索，珍藏每一份回忆。')}
        />
      </View>

      <Text style={styles.version}>版本 1.0.0</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    flex: 1,
  },
  content: {
    paddingBottom: Platform.OS === 'ios' ? 100 : 82,
  },
  hero: {
    backgroundColor: COLORS.secondary,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? 60 : 36,
  },
  heroTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  userRow: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
  },
  avatar: {
    backgroundColor: COLORS.white,
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: 34,
    borderWidth: 3,
    height: 68,
    width: 68,
  },
  userText: {
    flex: 1,
    marginLeft: 14,
  },
  nickname: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '900',
  },
  bio: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    marginTop: 5,
  },
  settingsButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  statsCard: {
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 8,
    flexDirection: 'row',
    marginBottom: -28,
    marginTop: 26,
    paddingVertical: 16,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  statLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
  },
  statDivider: {
    backgroundColor: COLORS.border,
    height: 34,
    width: 1,
  },
  menuSection: {
    backgroundColor: COLORS.card,
    borderRadius: 8,
    marginHorizontal: SPACING.lg,
    marginTop: 52,
    overflow: 'hidden',
  },
  menuItem: {
    alignItems: 'center',
    borderBottomColor: COLORS.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: 15,
  },
  menuIcon: {
    alignItems: 'center',
    backgroundColor: '#F3F6FA',
    borderRadius: 8,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  menuText: {
    flex: 1,
    marginLeft: 12,
  },
  menuTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  menuSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  version: {
    color: COLORS.textTertiary,
    fontSize: 12,
    marginTop: SPACING.xl,
    textAlign: 'center',
  },
});
