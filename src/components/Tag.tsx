import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../constants';

interface TagProps {
  label: string;
  onPress?: () => void;
  selected?: boolean;
}

export const Tag: React.FC<TagProps> = ({ label, onPress, selected = false }) => (
  <TouchableOpacity
    activeOpacity={0.75}
    disabled={!onPress}
    onPress={onPress}
    style={[styles.tag, selected && styles.selectedTag]}
  >
    <Text style={[styles.text, selected && styles.selectedText]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  tag: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 8,
    marginBottom: 8,
    marginRight: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  selectedTag: {
    backgroundColor: COLORS.primary,
  },
  text: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  selectedText: {
    color: COLORS.white,
  },
});
