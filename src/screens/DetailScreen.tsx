import React, { useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBadge, Tag } from '../components';
import { COLORS, SPACING, TAGS } from '../constants';
import { useAppStore } from '../store';
import { formatDistance, formatFullDate } from '../utils';
import type { RootStackParamList } from '../navigation/AppNavigator';

const { width } = Dimensions.get('window');

export const DetailScreen: React.FC = () => {
  const route = useRoute<RouteProp<RootStackParamList, 'Detail'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const item = useAppStore((state) => state.items.find((entry) => entry.id === route.params.itemId));
  const updateItem = useAppStore((state) => state.updateItem);
  const deleteItem = useAppStore((state) => state.deleteItem);

  const [isEditing, setIsEditing] = useState(false);
  const [editNote, setEditNote] = useState(item?.note ?? '');
  const [editTags, setEditTags] = useState<string[]>(item?.tags ?? []);
  const [imageIndex, setImageIndex] = useState(0);

  if (!item) {
    return (
      <View style={styles.missingContainer}>
        <Text style={styles.missingText}>记录不存在</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.missingButton}>
          <Text style={styles.missingButtonText}>返回</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const saveEdit = () => {
    updateItem(item.id, { note: editNote.trim(), tags: editTags });
    setIsEditing(false);
  };

  const confirmDelete = () => {
    Alert.alert('删除记录', `确定删除「${item.name}」吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          deleteItem(item.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const toggleTag = (tag: string) => {
    setEditTags((value) => (value.includes(tag) ? value.filter((itemTag) => itemTag !== tag) : [...value, tag]));
  };

  return (
    <View style={styles.container}>
      <View style={styles.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.navIcon}>
          <Ionicons name="chevron-back" size={26} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.navActions}>
          <TouchableOpacity style={styles.navIcon}>
            <Ionicons name="share-outline" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.navIcon}>
            <Ionicons name="ellipsis-horizontal" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.hero}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(event) => setImageIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={16}
          >
            {(item.images.length > 0 ? item.images : ['https://picsum.photos/seed/detail-empty/600/420']).map((uri) => (
              <Image key={uri} source={{ uri }} resizeMode="cover" style={styles.heroImage} />
            ))}
          </ScrollView>
          {item.images.length > 1 && (
            <View style={styles.imageCounter}>
              <Text style={styles.imageCounterText}>{imageIndex + 1}/{item.images.length}</Text>
            </View>
          )}
        </View>

        <View style={styles.detailCard}>
          <View style={styles.cardHeader}>
            <View style={styles.titleBlock}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.address}>{item.city} {item.address}</Text>
            </View>
            <StatusBadge isVisited={item.isVisited} />
          </View>

          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{formatFullDate(item.createdAt)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="navigate-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.metaText}>{formatDistance(item.distance)}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>照片</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoStrip}>
            {(item.images.length > 0 ? item.images : ['https://picsum.photos/seed/detail-empty/600/420']).map((uri) => (
              <Image key={uri} source={{ uri }} style={styles.thumb} />
            ))}
          </ScrollView>

          <Text style={styles.sectionTitle}>笔记</Text>
          {isEditing ? (
            <TextInput
              value={editNote}
              onChangeText={setEditNote}
              multiline
              maxLength={300}
              placeholder="记录这次探索的感受..."
              placeholderTextColor={COLORS.textTertiary}
              style={styles.noteInput}
            />
          ) : (
            <Text style={styles.noteText}>{item.note || '暂无笔记'}</Text>
          )}

          <Text style={styles.sectionTitle}>标签</Text>
          <View style={styles.tags}>
            {isEditing
              ? TAGS.map((tag) => (
                  <Tag key={tag} label={tag} selected={editTags.includes(tag)} onPress={() => toggleTag(tag)} />
                ))
              : item.tags.length > 0
                ? item.tags.map((tag) => <Tag key={tag} label={tag} />)
                : <Text style={styles.emptyText}>暂无标签</Text>}
          </View>
        </View>

        <View style={styles.actionBar}>
          {isEditing ? (
            <>
              <TouchableOpacity onPress={saveEdit} style={[styles.actionButton, styles.saveButton]}>
                <Ionicons name="checkmark" size={20} color={COLORS.white} />
                <Text style={styles.saveText}>保存</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setEditNote(item.note);
                  setEditTags(item.tags);
                  setIsEditing(false);
                }}
                style={[styles.actionButton, styles.cancelButton]}
              >
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity onPress={() => setIsEditing(true)} style={[styles.actionButton, styles.editButton]}>
                <Ionicons name="create-outline" size={20} color={COLORS.text} />
                <Text style={styles.editText}>编辑</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmDelete} style={[styles.actionButton, styles.deleteButton]}>
                <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                <Text style={styles.deleteText}>删除</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.background,
    flex: 1,
  },
  navBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 0,
    paddingHorizontal: SPACING.md,
    paddingTop: Platform.OS === 'ios' ? 52 : 24,
    position: 'absolute',
    right: 0,
    zIndex: 10,
  },
  navActions: {
    flexDirection: 'row',
    gap: 10,
  },
  navIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.34)',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  scrollContent: {
    paddingBottom: 28,
  },
  hero: {
    backgroundColor: COLORS.border,
    height: width * 0.78,
  },
  heroImage: {
    height: width * 0.78,
    width,
  },
  imageCounter: {
    backgroundColor: 'rgba(0,0,0,0.46)',
    borderRadius: 999,
    bottom: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    position: 'absolute',
    right: 16,
  },
  imageCounterText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  detailCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    padding: SPACING.lg,
  },
  cardHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  titleBlock: {
    flex: 1,
  },
  name: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  address: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  metaGrid: {
    backgroundColor: '#F6F8FB',
    borderRadius: 8,
    gap: 10,
    marginTop: SPACING.md,
    padding: 12,
  },
  metaItem: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginLeft: 8,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
    marginTop: SPACING.lg,
  },
  photoStrip: {
    marginTop: 10,
  },
  thumb: {
    backgroundColor: COLORS.border,
    borderRadius: 8,
    height: 74,
    marginRight: 8,
    width: 92,
  },
  noteText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  noteInput: {
    backgroundColor: '#F6F8FB',
    borderRadius: 8,
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    minHeight: 110,
    padding: 12,
    textAlignVertical: 'top',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  emptyText: {
    color: COLORS.textTertiary,
    fontSize: 13,
  },
  actionBar: {
    flexDirection: 'row',
    gap: 12,
    padding: SPACING.lg,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  editButton: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
  },
  deleteButton: {
    backgroundColor: COLORS.card,
    borderColor: '#FBD5D1',
    borderWidth: 1,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
  },
  cancelButton: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    borderWidth: 1,
  },
  editText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 6,
  },
  deleteText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 6,
  },
  saveText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 6,
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '800',
  },
  missingContainer: {
    alignItems: 'center',
    backgroundColor: COLORS.background,
    flex: 1,
    justifyContent: 'center',
  },
  missingText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: '800',
  },
  missingButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: 8,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  missingButtonText: {
    color: COLORS.white,
    fontWeight: '800',
  },
});
