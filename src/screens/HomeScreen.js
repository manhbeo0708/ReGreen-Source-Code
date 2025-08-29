import React, { useRef, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Platform, TouchableOpacity, useWindowDimensions } from 'react-native';
import Header from '../components/Header';
import IconTile from '../components/IconTile';
import ActionCard from '../components/ActionCard';
import { useAppTheme } from '../theme';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useT } from '../i18n';

export default function HomeScreen() {
  const nav = useNavigation();
  const { colors } = useAppTheme();
  const t = useT();
  const listRef = useRef(null);
  const [scrollX, setScrollX] = useState(0);
  const { width } = useWindowDimensions();

  // ✅ THÊM: flag để ẩn ô icon nhỏ “Đổi rác lấy tiền thưởng”
  const SHOW_CASH_TILE = false;

  const cards = [
    {
      key: 'gifts',
      icon: <MaterialCommunityIcons name="gift-outline" size={24} color={colors.primary} />,
      title: t('exchangeTrash') || 'Đổi điểm',
      subtitle: 'Đổi rác lấy tiền thưởng',
      onPress: () => nav.navigate('ExchangeGifts'),
    },
    {
      key: 'pickup',
      icon: <Ionicons name="calendar-outline" size={24} color={colors.primary} />,
      title: t('schedulePickup'),
      subtitle: 'Đặt lịch thu gom',
      onPress: () => nav.navigate('SchedulePickup'),
    },
    {
      key: 'ai',
      icon: <MaterialCommunityIcons name="image-search-outline" size={24} color={colors.primary} />,
      title: t('aiClassification'),
      subtitle: 'Nhận diện rác tái chế',
      onPress: () => nav.navigate('Classification'),
    },
  ];

  const ITEM_W = 240;
  const STEP = ITEM_W + 12;

  const scrollBy = (delta) => {
    try {
      const next = Math.max(0, scrollX + delta);
      listRef.current?.scrollToOffset({ offset: next, animated: true });
      setScrollX(next);
    } catch {}
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 24 }}>
      <Header />

      <View style={{ width: '100%', maxWidth: 430, alignSelf: 'center' }}>
        {/* Hàng icon tắt/bật nhanh */}
        <View style={styles.tileRow}>
          <IconTile
            icon={<Ionicons name="bar-chart-outline" size={22} color={colors.primary} />}
            label={t('dataReporting')}
            onPress={() => nav.navigate('DataReporting')}
          />

          <IconTile
            icon={<Ionicons name="people-outline" size={22} color={colors.primary} />}
            label={t('community')}
            onPress={() => nav.navigate('Community')}
          />

          {/* 🔁 Ô icon “Đổi rác lấy tiền thưởng” bọc bởi flag, nên mặc định ẩn đi */}
          {SHOW_CASH_TILE && (
            <IconTile
              icon={<Ionicons name="cash-outline" size={22} color={colors.primary} />}
              label="Đổi rác lấy tiền thưởng"
              onPress={() => nav.navigate('ExchangeGifts')}
            />
          )}

          <IconTile
            icon={<Ionicons name="map-outline" size={22} color={colors.primary} />}
            label={t('recyclingMap')}
            onPress={() => nav.navigate('RecyclingMap')}
          />
        </View>

        {/* Carousel hành động */}
        <View style={{ position: 'relative' }}>
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <ScrollView
              ref={listRef}
              horizontal
              showsHorizontalScrollIndicator
              onScroll={(e) => setScrollX(e.nativeEvent.contentOffset.x)}
              scrollEventThrottle={16}
            >
              <View style={{ flexDirection: 'row' }}>
                {cards.map((c) => (
                  <ActionCard key={c.key} icon={c.icon} title={c.title} subtitle={c.subtitle} onPress={c.onPress} />
                ))}
              </View>
            </ScrollView>
          </View>

          {Platform.OS === 'web' && (
            <>
              <TouchableOpacity
                onPress={() => scrollBy(-STEP)}
                style={[styles.arrow, { left: 8, backgroundColor: 'rgba(0,0,0,0.3)' }]}
              >
                <Ionicons name="chevron-back" size={18} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => scrollBy(STEP)}
                style={[styles.arrow, { right: 8, backgroundColor: 'rgba(0,0,0,0.3)' }]}
              >
                <Ionicons name="chevron-forward" size={18} color="#fff" />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Card Cộng đồng */}
        <View style={{ paddingHorizontal: 16, marginTop: 10 }}>
          <TouchableOpacity
            onPress={() => nav.navigate('Community')}
            activeOpacity={0.9}
            style={{
              borderRadius: 14,
              padding: 12,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
            }}
            accessibilityRole="button"
            testID="home-community-card"
          >
            <Text style={{ color: colors.text, fontWeight: '800' }}>
              {t('community') || 'Cộng đồng'}
            </Text>
            <Text style={{ color: '#6b7280', marginTop: 4 }}>
              Chia sẻ khoảnh khắc xanh của bạn 🌱
            </Text>
          </TouchableOpacity>
        </View>

        {/* Learn more */}
        <View style={{ padding: 16 }}>
          <Text style={{ color: '#6b7280', fontWeight: '700', marginBottom: 8 }}>{t('learnMore')}</Text>
          <View style={[styles.learnCard, { backgroundColor: colors.card }]}>
            <View style={{ height: 92, backgroundColor: colors.bgSoft, borderRadius: 10, marginBottom: 10 }} />
            <View style={{ alignItems: 'flex-start' }}>
              <View className="btn" style={styles.btn}>
                <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('viewDetails')}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tileRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 12 },
  learnCard: {
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#e6f7ec' },
  arrow: { position: 'absolute', top: 24, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
