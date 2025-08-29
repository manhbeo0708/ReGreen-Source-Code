// src/screens/MessagesListScreen.js
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useT } from '../i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const CONTACTS = [
  { id: 'thao',  name: 'Thảo',  color: '#22c55e' },
  { id: 'tu',    name: 'Tú',    color: '#06b6d4' },
  { id: 'tung',  name: 'Tùng',  color: '#f59e0b' },
  { id: 'thang', name: 'Thắng', color: '#a855f7' },
  { id: 'nam',   name: 'Nam',   color: '#ef4444' },
];

// ChatScreen cũng dùng key này để lưu tin nhắn gần nhất
const PREVIEW_KEY = 'chatPreviews'; // { [contactId]: { text, at } }

export default function MessagesListScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const t = useT();

  const [previews, setPreviews] = useState({}); // map id -> { text, at }

  const loadPreviews = useCallback(async () => {
    try {
      const s = await AsyncStorage.getItem(PREVIEW_KEY);
      setPreviews(s ? JSON.parse(s) : {});
    } catch {
      setPreviews({});
    }
  }, []);

  // Mỗi lần màn hình được focus thì reload preview
  useFocusEffect(
    useCallback(() => {
      loadPreviews();
    }, [loadPreviews])
  );

  // Lần đầu mount
  useEffect(() => {
    loadPreviews();
  }, [loadPreviews]);

  // (tuỳ chọn) sắp xếp theo thời gian tin gần nhất
  const data = [...CONTACTS].sort((a, b) => {
    const ta = previews?.[a.id]?.at || 0;
    const tb = previews?.[b.id]?.at || 0;
    return tb - ta; // mới lên trước
  });

  const renderItem = ({ item }) => {
    const prevText = previews?.[item.id]?.text || ''; // nếu không có => không hiển thị gì
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigation.navigate('Chat', { id: item.id, name: item.name, color: item.color })}
        style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <View style={[styles.avatar, { backgroundColor: item.color }]}>
          <Text style={{ color:'#fff', fontWeight:'900' }}>{item.name[0]}</Text>
        </View>

        <View style={{ flex:1 }}>
          <Text style={{ color: colors.text, fontWeight:'800', fontSize:16 }}>{item.name}</Text>

          {/* Chỉ hiện preview khi đã có tin gần nhất, KHÔNG hiển thị “Nhập tin nhắn…” */}
          {prevText ? (
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ color: isDark ? '#9ca3af' : '#6b7280', marginTop: 2 }}
            >
              {prevText}
            </Text>
          ) : null}
        </View>

        <Ionicons name="chevron-forward" size={18} color={isDark ? '#e5e7eb' : '#111'} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header nội bộ để luôn sync i18n */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 12, backgroundColor: colors.primary }
        ]}
      >
        <View style={{ flexDirection:'row', alignItems:'center' }}>
          <Ionicons name="chatbubbles-outline" size={22} color="#fff" />
          <Text style={styles.headerTitle}>{t('tips')}</Text>
        </View>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 12 }}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  headerTitle: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 18,
    marginLeft: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 12,
  },
});
