import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAppTheme } from '../theme';

export default function IconTile({ icon, label, onPress }) {
  const { colors } = useAppTheme();
  return (
    <TouchableOpacity onPress={onPress} style={[styles.tile, { backgroundColor: colors.card }]} activeOpacity={0.9}>
      <View style={[styles.iconWrap, { backgroundColor: colors.bgSoft }]}>{icon}</View>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  tile: { borderRadius: 14, paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center', width: '23%', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  iconWrap: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  label: { fontSize: 11, textAlign: 'center' }
});
