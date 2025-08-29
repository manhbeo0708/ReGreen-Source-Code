import React, { useMemo, useState } from 'react';                 // ✅ ADDED useState
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';

const TARGET = 1000; // 1000 điểm = 1000đ

export default function ExchangeGiftsScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { user, spendPoints, updateUser } = useUser();

  const points = user?.points || 0;
  const progress = Math.min(1, points / TARGET);

  // vòng tròn
  const size = 156;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = useMemo(() => ({
    array: `${c}`,
    offset: String(c * (1 - progress)),
  }), [c, progress]);

  const canCashOut = points >= TARGET;

  const [processing, setProcessing] = useState(false);            // ✅ ADDED

  const handleCashOut = async () => {
    if (!canCashOut || processing) return;                        // ✅ ADDED
    setProcessing(true);                                          // ✅ ADDED
    try {
      // 1) cố gắng trừ điểm qua spendPoints
      const ok = await spendPoints(TARGET);

      // 2) Dù ok hay không, đảm bảo đồng bộ UI bằng cách set lại points thủ công một lần.
      //    Điều này KHÔNG trừ 2 lần vì mình set về (điểm hiện tại - TARGET).
      const newPoints = Math.max(0, (user.points || 0) - TARGET); // ✅ ADDED
      const cash = (user.cashRedeemedVND || 0) + TARGET;
      const txs  = [ ...(user.cashTransactions || []), { amount: TARGET, at: new Date().toISOString() } ];

      await updateUser({                                          // ✅ ADDED
        points: newPoints,
        cashRedeemedVND: cash,
        cashTransactions: txs
      });

      if (!ok && points < TARGET) {
        // trường hợp hiếm: spendPoints fail do đua trạng thái
        Alert.alert('⚠️', 'Điểm không đủ.');
        return;
      }
      Alert.alert('✅', `Đã quy đổi ${TARGET.toLocaleString('vi-VN')}đ vào ví thưởng!`);
    } finally {
      setProcessing(false);                                       // ✅ ADDED
    }
  };

  return (
    <SafeAreaView edges={['top','left','right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ height: Math.max(8, insets.top * 0.25) }} />

      {/* Thẻ quy đổi điểm */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Đổi rác lấy tiền thưởng</Text>
        <Text style={{ color: '#6b7280', marginTop: 2 }}>
          1.000 điểm = 1.000đ. Tích lũy và đổi ngay!
        </Text>

        {/* Progress ring */}
        <View style={styles.ringRow}>
          <View style={{ width: 156, height: 156 }}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              {/* nền */}
              <Circle
                cx={size/2} cy={size/2} r={r}
                stroke={isDark ? '#1f2937' : '#e5e7eb'}
                strokeWidth={stroke}
                fill="none"
              />
              {/* tiến độ */}
              <Circle
                cx={size/2} cy={size/2} r={r}
                stroke={colors.primary}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={dash.array}
                strokeDashoffset={dash.offset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size/2} ${size/2})`}
              />
            </Svg>

            <View style={styles.centerTextWrap} pointerEvents="none">
              <Text style={[styles.centerBig, { color: colors.text }]}>
                {Math.min(points, TARGET).toLocaleString('vi-VN')}
              </Text>
              <Text style={{ color: '#6b7280', fontWeight: '700' }}>/ {TARGET.toLocaleString('vi-VN')}</Text>
            </View>
          </View>

          <View style={{ flex: 1, paddingLeft: 14 }}>
            <View style={styles.statRow}>
              <View style={[styles.dot,{ backgroundColor: colors.primary }]} />
              <Text style={[styles.statText, { color: colors.text }]}>Điểm hiện có: {points.toLocaleString('vi-VN')}</Text>
            </View>
            <View style={styles.statRow}>
              <View style={[styles.dot,{ backgroundColor: '#22c55e' }]} />
              <Text style={[styles.statText, { color: colors.text }]}>
                Đã quy đổi: {(user.cashRedeemedVND || 0).toLocaleString('vi-VN')}đ
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleCashOut}
              disabled={!canCashOut || processing}                 // ✅ ADDED
              style={[
                styles.cashBtn,
                { backgroundColor: (canCashOut && !processing) ? colors.primary : '#9ca3af' }
              ]}
            >
              <Text style={{ color: '#fff', fontWeight: '900' }}>
                {processing ? 'Đang đổi…' : `Đổi ${TARGET.toLocaleString('vi-VN')}đ`} {/* ✅ ADDED */}
              </Text>
            </TouchableOpacity>

            {!canCashOut && (
              <Text style={{ color:'#9ca3af', marginTop: 6 }}>
                Cần thêm {(TARGET - points).toLocaleString('vi-VN')} điểm để đổi.
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Gợi ý: bạn có thể thêm danh sách ưu đãi hay lịch sử quy đổi ở đây */}
      <View style={{ paddingHorizontal: 16, marginTop: 10 }}>
        <Text style={{ color:'#9ca3af' }}>
          Mẹo: làm thử thách mỗi ngày để tích điểm nhanh hơn.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '900' },
  ringRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  centerTextWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems:'center', justifyContent:'center' },
  centerBig: { fontSize: 20, fontWeight: '900' },
  statRow: { flexDirection: 'row', alignItems:'center', marginBottom: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  statText: { fontWeight:'700' },
  cashBtn: { marginTop: 8, borderRadius: 12, paddingVertical: 12, alignItems:'center', justifyContent:'center' },
});
