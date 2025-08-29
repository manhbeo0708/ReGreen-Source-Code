import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';

export default function SchedulePickupScreen() {
  const { colors } = useAppTheme();
  const [selected, setSelected] = useState();
  const [time, setTime] = useState('09:00 AM');
  const [location, setLocation] = useState('FPTU, Hoa Lac, Thach That, Ha Noi');

  const marked = selected ? { [selected]: { selected: true, selectedColor: colors.primary } } : {};

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 16 }}>
        <Text style={[styles.title, { color: colors.text }]}>MARCH 2025</Text>
        <Calendar
          onDayPress={(d) => setSelected(d.dateString)}
          markedDates={marked}
          theme={{ todayTextColor: colors.primary, arrowColor: colors.primary, calendarBackground: colors.card, monthTextColor: colors.text, dayTextColor: colors.text }}
          style={{ borderRadius: 12, overflow: 'hidden' }}
        />

        <View style={{ height: 12 }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <View style={styles.row}>
              <Ionicons name="time-outline" size={18} color="#555" style={{ marginRight: 8 }} />
              <Text style={[styles.sectionLabel, { color: colors.text }]}>Time</Text>
            </View>
            <TouchableOpacity style={[styles.pill, { backgroundColor: colors.bgSoft }]}>
              <Text style={{ color: colors.text }}>{time}</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.mapTiny, { borderColor: '#dbeafe' }]}>
            <Ionicons name="map-outline" size={18} color={colors.primary} />
            <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 6 }}>Map preview</Text>
          </View>
        </View>

        <View style={{ height: 12 }} />
        <View style={styles.row}>
          <Ionicons name="location-outline" size={18} color="#555" style={{ marginRight: 8 }} />
          <Text style={[styles.sectionLabel, { color: colors.text }]}>Location</Text>
        </View>
        <TextInput value={location} onChangeText={setLocation} style={[styles.input, { backgroundColor: colors.bgSoft, color: colors.text }]} placeholder="Nhập địa điểm" placeholderTextColor="#9ca3af" />

        <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: colors.primary }]} onPress={() => alert(`Đã đặt lịch vào ${selected || '...'} - ${time}`)}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Confirm</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, marginTop: 6 },
  sectionLabel: { fontSize: 14, fontWeight: '700' },
  pill: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, alignSelf: 'flex-start' },
  input: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, marginBottom: 18 },
  confirmBtn: { marginTop: 8, alignItems: 'center', paddingVertical: 14, borderRadius: 12 },
  mapTiny: { width: 150, height: 100, borderRadius: 12, backgroundColor: '#eef6ff', alignItems: 'center', justifyContent: 'center', borderWidth: 1 }
});
