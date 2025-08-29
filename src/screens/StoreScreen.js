// src/screens/StoreScreen.js
import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme';
import { useT } from '../i18n';
import { useUser } from '../context/UserContext';

// Format VND (giữ để hiển thị "Đã quy đổi")
const fmtVND = (n = 0) => `${(Number(n) || 0).toLocaleString('vi-VN')}đ`;

// Items không cần ảnh local nữa (❌ đã bỏ mục cash)
const ITEMS = [
  // Ticket giảm hóa đơn
  { id:'e10',  kind:'utility', emoji:'⚡️', title:'Giảm 10% tiền điện', points:250 },
  { id:'w10',  kind:'utility', emoji:'💧', title:'Giảm 10% tiền nước', points:200 },

  // Thẻ nạp – hiển thị số mệnh giá to
  { id:'vt20',  kind:'telco', brand:'viettel',   value:'20K',  title:'Viettel 20K',  points:220  },
  { id:'vt50',  kind:'telco', brand:'viettel',   value:'50K',  title:'Viettel 50K',  points:520  },
  { id:'vt100', kind:'telco', brand:'viettel',   value:'100K', title:'Viettel 100K', points:1000 },
  { id:'vt500', kind:'telco', brand:'viettel',   value:'500K', title:'Viettel 500K', points:4800 },

  { id:'vn20',  kind:'telco', brand:'vinaphone', value:'20K',  title:'VinaPhone 20K',  points:220  },
  { id:'vn50',  kind:'telco', brand:'vinaphone', value:'50K',  title:'VinaPhone 50K',  points:520  },
  { id:'vn100', kind:'telco', brand:'vinaphone', value:'100K', title:'VinaPhone 100K', points:1000 },
  { id:'vn500', kind:'telco', brand:'vinaphone', value:'500K', title:'VinaPhone 500K', points:4800 },

  { id:'mb20',  kind:'telco', brand:'mobifone',  value:'20K',  title:'MobiFone 20K',  points:220  },
  { id:'mb50',  kind:'telco', brand:'mobifone',  value:'50K',  title:'MobiFone 50K',  points:520  },
  { id:'mb100', kind:'telco', brand:'mobifone',  value:'100K', title:'MobiFone 100K', points:1000 },
  { id:'mb500', kind:'telco', brand:'mobifone',  value:'500K', title:'MobiFone 500K', points:4800 },
];

// Màu theo nhà mạng
const BRAND = {
  viettel:   { name: 'Viettel',   bg: '#16a34a' },
  vinaphone: { name: 'VinaPhone', bg: '#2563eb' },
  mobifone:  { name: 'MobiFone',  bg: '#ef4444' },
};

// “20K” -> “20.000đ”
function toVNDTitle(title) {
  const m = title.match(/(\d+)\s*K/i);
  if (!m) return title;
  const num = Number(m[1]) * 1000;
  return title.replace(m[0], `${num.toLocaleString('vi-VN')}đ`);
}

export default function StoreScreen(){
  const { colors, isDark } = useAppTheme();
  const t = useT();
  const { user, spendPoints, updateUser } = useUser();
  const insets = useSafeAreaInsets();

  const redeem = (item) => {
    const can = (user.points || 0) >= item.points;
    Alert.alert(
      toVNDTitle(item.title),
      can
        ? `${t('points')}: -${item.points}\n${t('confirm')}?`
        : `${t('points')}: ${user.points || 0}/${item.points}\n${t('noChallenges') || 'Not enough points.'}`,
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: can ? (t('confirm') || 'OK') : 'OK',
          onPress: async () => {
            if (!can) return;
            const ok = await spendPoints(item.points);
            if (ok) {
              const inventory = [ ...(user.inventory || []), { ...item, redeemedAt: new Date().toISOString() } ];
              await updateUser({ inventory });
              Alert.alert('✅', `${(t('exchangeTrash')||'Redeem')}: ${toVNDTitle(item.title)}`);
            } else {
              Alert.alert('⚠️', t('noChallenges') || 'Not enough points.');
            }
          }
        }
      ]
    );
  };

  const TelcoArt = ({ brand, value }) => {
    const b = BRAND[brand] || { bg: isDark ? '#374151' : '#e5e7eb' };
    return (
      <View style={[styles.artBox, { backgroundColor: b.bg }]}>
        <Text style={styles.artValue}>{value}</Text>
        <Text style={styles.artBrand}>{BRAND[brand]?.name || ''}</Text>
      </View>
    );
  };

  const UtilityArt = ({ emoji }) => (
    <View style={[styles.artBox, { backgroundColor: '#111' }]}>
      <Text style={styles.artEmoji}>{emoji}</Text>
    </View>
  );

  const renderItem = ({ item }) => {
    const can = (user.points || 0) >= item.points;

    return (
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        {item.kind === 'telco'
          ? <TelcoArt brand={item.brand} value={item.value} />
          : <UtilityArt emoji={item.emoji} />
        }

        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {toVNDTitle(item.title)}
        </Text>
        <Text style={{ color: '#6b7280', marginTop: 4 }}>{t('points')}: {item.points}</Text>

        <TouchableOpacity
          onPress={() => redeem(item)}
          disabled={!can}
          style={[
            styles.btn,
            { backgroundColor: can ? colors.primary : '#9ca3af' }
          ]}
        >
          <Text style={{ color:'#fff', fontWeight:'900' }}>
            {(t('exchangeTrash') || 'Redeem').split(' ')[0]}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, padding: 12 }}>
      {/* chừa khoảng trống để không dính tai thỏ */}
      <View style={{ height: Math.max(10, insets.top * 0.35) }} />

      {/* Thanh điểm hiện có */}
      <View style={[styles.pointsBar, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Text style={{ fontWeight:'900', color: colors.text }}>
          {t('points')}: {user.points || 0}
        </Text>
        {/* Giữ hiển thị tổng tiền đã quy đổi (cash-out diễn ra ở màn ExchangeGifts) */}
        <Text style={{ marginTop: 4, color: '#6b7280' }}>
          Đã quy đổi: {fmtVND(user.cashRedeemedVND || 0)}
        </Text>
      </View>

      <FlatList
        data={ITEMS}
        numColumns={2}
        keyExtractor={(i)=>i.id}
        columnWrapperStyle={{ gap: 10 }}
        contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
        renderItem={renderItem}
        ListFooterComponent={
          <Text style={{ textAlign:'center', color:'#9ca3af', marginTop: 8 }}>
            {t('viewDetails')}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pointsBar:{ padding: 10, borderRadius: 12, borderWidth: 1, marginBottom: 10 },

  card:{ flex:1, borderRadius:16, padding:10 },

  // “ô minh hoạ” thay ảnh
  artBox:{
    width:'100%',
    height:90,
    borderRadius:12,
    alignItems:'center',
    justifyContent:'center',
  },
  artValue:{ color:'#fff', fontWeight:'900', fontSize:26, lineHeight:28 },
  artBrand:{ color:'#fff', opacity:0.9, marginTop:4, fontWeight:'700' },
  artEmoji:{ color:'#fff', fontSize:34 },

  title:{ fontWeight:'800', marginTop:8 },
  btn:{ alignSelf:'flex-end', paddingHorizontal:12, paddingVertical:8, borderRadius:10, marginTop:8 },
});
