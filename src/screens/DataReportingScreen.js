// src/screens/DataReportingScreen.js
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';

const { width: SCREEN_W } = Dimensions.get('window');

// Map thử thách -> nhóm rác (để phân tích breakdown)
const WASTE_TAG = {
  c1: 'recyclable',       // Nhặt chai nhựa
  c2: 'nonRecyclable',    // Tránh túi nilon
  c3: 'recyclable',       // Phân loại rác
  c4: 'other',            // Rủ bạn tham gia (không tạo rác trực tiếp)
  c5: 'other',            // Hoạt động dọn rác
  c6: 'recyclable',       // Tái chế đều đặn
  c7: 'recyclable',       // Thu gom lon nhôm
  c8: 'recyclable',       // Refill bình nước
  c9: 'recyclable',       // Góc tái chế tại nhà
  c10:'other',            // Streak 10 ngày
};

const isSameDay = (a, b) => {
  const da = new Date(a), db = new Date(b);
  return da.getFullYear() === db.getFullYear() &&
         da.getMonth() === db.getMonth() &&
         da.getDate() === db.getDate();
};

const lastNDays = (n) => {
  const days = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const label = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1)}`;
    days.push({ key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, d, label });
  }
  return days;
};

export default function DataReportingScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const t = useT();
  const { user } = useUser();

  // ----- Lấy log thử thách đã hoàn thành -----
  // user?.challenges: { c1: { startedAt, dueAt, completedAt }, ... }
  const records = useMemo(() => {
    const obj = user?.challenges || {};
    return Object.entries(obj)
      .filter(([, v]) => !!v?.completedAt)
      .map(([id, v]) => ({ id, completedAt: v.completedAt, level: v.level || 1 }));
  }, [user?.challenges]);

  const today = new Date();
  const completedToday = records.filter(r => isSameDay(r.completedAt, today)).length;
  const totalCompleted  = records.length;

  // ----- Line: số thử thách hoàn thành trong 7 ngày gần nhất -----
  const days7 = lastNDays(7);
  const counts7 = days7.map(({ d }) =>
    records.filter(r => isSameDay(r.completedAt, d)).length
  );

  // ----- Pie: breakdown nhóm rác theo thử thách đã làm -----
  const breakdown = records.reduce((acc, r) => {
    const tag = WASTE_TAG[r.id] || 'other';
    acc[tag] = (acc[tag] || 0) + 1;
    return acc;
  }, { recyclable: 0, nonRecyclable: 0, other: 0 });

  const pieData = [
    {
      name: 'Tái chế',
      population: breakdown.recyclable || 0,
      color: '#86efac',
      legendFontColor: '#6b7280',
      legendFontSize: 13,
    },
    {
      name: 'Khó tái chế',
      population: breakdown.nonRecyclable || 0,
      color: '#34d399',
      legendFontColor: '#6b7280',
      legendFontSize: 13,
    },
    {
      name: 'Khác',
      population: breakdown.other || 0,
      color: '#10b981',
      legendFontColor: '#6b7280',
      legendFontSize: 13,
    },
  ];

  const CHART_W = SCREEN_W - 32; // padding 16 hai bên

  return (
    <SafeAreaView edges={['top','left','right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: Math.max(24, insets.bottom + 8) }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          {/* Tiêu đề */}
          <Text style={[styles.h1, { color: colors.text }]}>
            Báo cáo tiến trình thử thách
          </Text>

          {/* Tổng quan nhỏ */}
          <View style={[styles.summaryRow]}>
            <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sLabel, { color: '#6b7280' }]}>Hôm nay</Text>
              <Text style={[styles.sValue, { color: colors.text }]}>{completedToday}/10</Text>
            </View>
            <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sLabel, { color: '#6b7280' }]}>Đã hoàn thành</Text>
              <Text style={[styles.sValue, { color: colors.text }]}>{totalCompleted}</Text>
            </View>
          </View>

          {/* Line chart: 7 ngày */}
          <Text style={[styles.h2, { color: colors.text, marginTop: 6 }]}>
            Số nhiệm vụ hoàn thành (7 ngày)
          </Text>
          <LineChart
            data={{
              labels: days7.map(d => d.label),
              datasets: [{ data: counts7 }]
            }}
            width={CHART_W}
            height={220}
            fromZero
            withDots
            withShadow
            yAxisInterval={1}
            chartConfig={{
              backgroundGradientFrom: colors.bg,
              backgroundGradientTo: colors.bg,
              decimalPlaces: 0,
              color: () => '#16a34a',
              labelColor: () => '#6b7280',
              propsForDots: { r: '4' },
              propsForBackgroundLines: { strokeDasharray: '4 6', stroke: '#22c55e33' },
            }}
            style={{ borderRadius: 12 }}
            bezier
          />

          {/* Pie: breakdown nhóm rác */}
          <Text style={[styles.h2, { color: colors.text, marginTop: 16 }]}>
            Phân loại rác từ các thử thách
          </Text>
          <View style={{ alignItems: 'center' }}>
            <PieChart
              data={pieData}
              width={CHART_W}
              height={220}
              chartConfig={{
                color: () => '#111',
                labelColor: () => '#6b7280',
              }}
              accessor={'population'}
              backgroundColor={'transparent'}
              paddingLeft={'8'}
              absolute
              hasLegend={true}
              center={[0, 0]}
            />
          </View>

          {/* Danh sách gần đây + nhãn nhóm rác */}
          <Text style={[styles.h2, { color: colors.text, marginTop: 8 }]}>
            Gần đây
          </Text>
          {records
            .sort((a, b) => b.completedAt - a.completedAt)
            .slice(0, 6)
            .map((r) => {
              const tag = WASTE_TAG[r.id] || 'other';
              const tagText = tag === 'recyclable' ? 'Tái chế'
                            : tag === 'nonRecyclable' ? 'Khó tái chế'
                            : 'Khác';
              const tagBg = tag === 'recyclable' ? '#dcfce7'
                          : tag === 'nonRecyclable' ? '#d1fae5'
                          : '#bbf7d0';
              const tagColor = '#065f46';
              const date = new Date(r.completedAt);
              const time = `${date.getDate().toString().padStart(2,'0')}/${(date.getMonth()+1)
                .toString().padStart(2,'0')} ${date.getHours().toString().padStart(2,'0')}:${date
                .getMinutes().toString().padStart(2,'0')}`;
              return (
                <View key={`${r.id}-${r.completedAt}`} style={[styles.rowItem, { borderColor: colors.border }]}>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>{r.id.toUpperCase()}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ backgroundColor: tagBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginRight: 8 }}>
                      <Text style={{ color: tagColor, fontWeight: '800', fontSize: 12 }}>{tagText}</Text>
                    </View>
                    <Text style={{ color: '#6b7280', fontSize: 12 }}>{time}</Text>
                  </View>
                </View>
              );
            })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 22, fontWeight: '900', marginBottom: 8 },
  h2: { fontSize: 16, fontWeight: '900', marginTop: 12, marginBottom: 6 },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  sLabel: { fontSize: 12, fontWeight: '700' },
  sValue: { fontSize: 18, fontWeight: '900', marginTop: 2 },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
});
