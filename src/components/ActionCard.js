import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAppTheme } from '../theme';

export default function ActionCard({ icon, title, subtitle, onPress }) {
  const { colors } = useAppTheme();
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={[styles.icon, { backgroundColor: colors.bgSoft }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {!!subtitle && <Text style={[styles.subtitle, { color: '#6b7280' }]}>{subtitle}</Text>}
      </View>
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginRight: 12, minWidth: 220, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  title: { fontWeight: '700' },
  subtitle: { marginTop: 2, fontSize: 12 }
});
