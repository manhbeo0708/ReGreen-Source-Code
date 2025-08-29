// src/screens/AccountScreen.js
import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  Image,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';
import AsyncStorage from '@react-native-async-storage/async-storage'; // NEW: đọc feed cộng đồng

const FEED_KEY = 'communityFeed_v1'; // NEW: kho bài viết cộng đồng
const fmtVND = (n = 0) => `${(Number(n) || 0).toLocaleString('vi-VN')}đ`; // NEW: format tiền

export default function AccountScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { user, updateUser, logout } = useUser();
  const t = useT();

  // Modals
  const [langOpen, setLangOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  // Local form state
  const [name, setName] = useState(user?.name || '');
  const [dob, setDob] = useState(user?.dob || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [gender, setGender] = useState(user?.gender || '');

  // NEW: Accordion state
  const [personalOpen, setPersonalOpen] = useState(true);
  const [walletOpen, setWalletOpen] = useState(true);   // NEW: Ví quy đổi
  const [settingsOpen, setSettingsOpen] = useState(false);

  // NEW: Bài chia sẻ của tôi
  const [myPosts, setMyPosts] = useState([]);
  useEffect(() => {
    const loadMyPosts = async () => {
      try {
        const s = await AsyncStorage.getItem(FEED_KEY);
        const arr = s ? JSON.parse(s) : [];
        const meNames = [user?.name, 'You'].filter(Boolean);
        const mine = arr.filter((p) => meNames.includes(p.author));
        setMyPosts(mine);
      } catch {}
    };
    loadMyPosts();
  }, [user?.name]);

  // Language list
  const langs = useMemo(
    () => [
      { code: 'en', label: 'English' },
      { code: 'ja', label: '日本語' },
      { code: 'vi', label: 'Tiếng Việt' },
      { code: 'ko', label: '한국어' },
      { code: 'zh', label: '中文' },
    ],
    []
  );

  const onSaveInfo = async () => {
    await updateUser({ name: name?.trim() || user.name, dob, phone, gender });
    setInfoOpen(false);
  };

  const onChangeLang = async (code) => {
    await updateUser({ lang: code });
    setLangOpen(false);
  };

  const avatarUri = user?.avatarUri;
  const initials =
    (user?.name && user.name !== 'null//' ? user.name : 'User')
      .split(' ')
      .map((s) => s[0]?.toUpperCase())
      .slice(0, 2)
      .join('') || 'U';

  // ---- Pick avatar by tapping the circle; long press to remove ----
  const pickAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('⚠️', t('confirm') || 'Permission required to access your photos.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        await updateUser({ avatarUri: result.assets[0].uri });
      }
    } catch (e) {
      console.warn(e);
    }
  };

  const removeAvatar = async () => {
    await updateUser({ avatarUri: null });
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentInsetAdjustmentBehavior="always"
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: Math.max(12, insets.top),
          paddingBottom: Math.max(16, insets.bottom) + 16,
          paddingHorizontal: 16,
        }}
      >
        {/* Header */}
        <Text style={[styles.title, { color: colors.text }]}>{t('accountSettings')}</Text>

        {/* Profile card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={pickAvatar}
              onLongPress={removeAvatar}
              style={[styles.avatar, { backgroundColor: isDark ? '#1f2937' : '#e5e7eb' }]}
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
              ) : (
                <Text style={{ color: colors.text, fontWeight: '800' }}>{initials}</Text>
              )}
            </TouchableOpacity>

            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                {user?.name || 'null//'}
              </Text>
              <Text style={{ color: '#6b7280' }}>
                {t('points')}: {user?.points ?? 0}
              </Text>
              {/* NEW: tổng tiền đã quy đổi */}
              <Text style={{ color: '#16a34a', fontWeight: '800', marginTop: 2 }}>
                Đã quy đổi: {fmtVND(user?.cashRedeemedVND || 0)}
              </Text>
              <Text style={{ color: '#9ca3af', fontSize: 12, marginTop: 2 }}>
                {Platform.select({
                  ios: 'Nhấn avatar để đổi, giữ để xoá',
                  android: 'Nhấn avatar để đổi, giữ để xoá',
                  default: '',
                })}
              </Text>
            </View>
          </View>
        </View>

        {/* NEW: Accordion 3 mục */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>

          {/* Trang cá nhân */}
          <TouchableOpacity
            onPress={() => setPersonalOpen((v) => !v)}
            style={styles.acHeader}
            activeOpacity={0.85}
          >
            <View style={styles.rowLeft}>
              <Ionicons name="person-circle-outline" size={20} color={colors.text} />
              <Text style={[styles.rowText, { color: colors.text, marginLeft: 10 }]}>Trang cá nhân</Text>
            </View>
            <Ionicons name={personalOpen ? 'chevron-down' : 'chevron-forward'} size={18} color="#9ca3af" />
          </TouchableOpacity>

          {personalOpen && (
            <View style={styles.acContent}>
              {myPosts.length === 0 ? (
                <Text style={{ color: '#6b7280', fontStyle: 'italic' }}>Chưa có bài chia sẻ.</Text>
              ) : (
                myPosts.map((p) => (
                  <View key={p.id} style={[styles.postCard, { borderColor: colors.border }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={[styles.postAvatar, { backgroundColor: isDark ? '#1f2937' : '#e5e7eb' }]}>
                        <Ionicons name="leaf-outline" size={16} color={colors.text} />
                      </View>
                      <View style={{ marginLeft: 8, flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: '800' }} numberOfLines={1}>
                          {p.author}
                        </Text>
                        <Text style={{ color: '#9ca3af', fontSize: 12 }} numberOfLines={1}>
                          {new Date(p.at).toLocaleString()}
                        </Text>
                      </View>
                    </View>
                    {p.text ? (
                      <Text style={{ color: colors.text, marginTop: 8 }} numberOfLines={3}>
                        {p.text}
                      </Text>
                    ) : null}
                    {p.photo ? (
                      <Image source={{ uri: p.photo }} style={styles.postPhoto} />
                    ) : null}
                  </View>
                ))
              )}
            </View>
          )}

          {/* NEW: Ví quy đổi */}
          <TouchableOpacity
            onPress={() => setWalletOpen((v) => !v)}
            style={[styles.acHeader, { marginTop: 6 }]}
            activeOpacity={0.85}
          >
            <View style={styles.rowLeft}>
              <Ionicons name="wallet-outline" size={20} color={colors.text} />
              <Text style={[styles.rowText, { color: colors.text, marginLeft: 10 }]}>Ví quy đổi</Text>
            </View>
            <Ionicons name={walletOpen ? 'chevron-down' : 'chevron-forward'} size={18} color="#9ca3af" />
          </TouchableOpacity>

          {walletOpen && (
            <View style={styles.acContent}>
              <View style={[styles.walletBox, { borderColor: colors.border, backgroundColor: isDark ? '#0b1220' : '#ecfdf5' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={[styles.walletIcon, { backgroundColor: '#10b981' }]}>
                    <Ionicons name="cash-outline" size={18} color="#fff" />
                  </View>
                  <View style={{ marginLeft: 10 }}>
                    <Text style={{ color: '#065f46', fontWeight: '900', fontSize: 16 }}>Đã quy đổi</Text>
                    <Text style={{ color: '#065f46', fontWeight: '900', fontSize: 22 }}>
                      {fmtVND(user?.cashRedeemedVND || 0)}
                    </Text>
                  </View>
                </View>
                <Text style={{ color: '#6b7280', marginTop: 8 }}>
                  Số tiền bạn đã đổi từ điểm thưởng. Tiếp tục tích điểm để quy đổi nhiều hơn nhé!
                </Text>
              </View>
            </View>
          )}

          {/* Cài đặt tài khoản */}
          <TouchableOpacity
            onPress={() => setSettingsOpen((v) => !v)}
            style={[styles.acHeader, { marginTop: 6 }]}
            activeOpacity={0.85}
          >
            <View style={styles.rowLeft}>
              <Ionicons name="settings-outline" size={20} color={colors.text} />
              <Text style={[styles.rowText, { color: colors.text, marginLeft: 10 }]}>Cài đặt tài khoản</Text>
            </View>
            <Ionicons name={settingsOpen ? 'chevron-down' : 'chevron-forward'} size={18} color="#9ca3af" />
          </TouchableOpacity>

          {settingsOpen && (
            <View style={styles.acContent}>
              {/* 3 hàng gốc: Edit info, Language, Logout */}
              <TouchableOpacity
                onPress={() => {
                  setName(user?.name || '');
                  setDob(user?.dob || '');
                  setPhone(user?.phone || '');
                  setGender(user?.gender || '');
                  setInfoOpen(true);
                }}
                style={styles.row}
              >
                <View style={styles.rowLeft}>
                  <Ionicons name="create-outline" size={20} color={colors.text} />
                  <Text style={[styles.rowText, { color: colors.text, marginLeft: 10 }]}>{t('editPersonalInfo')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setLangOpen(true)} style={styles.row}>
                <View style={styles.rowLeft}>
                  <Ionicons name="language-outline" size={20} color={colors.text} />
                  <Text style={[styles.rowText, { color: colors.text, marginLeft: 10 }]}>{t('language')}</Text>
                </View>
                <Text style={{ color: '#6b7280', marginRight: 6 }}>
                  {(langs.find((l) => l.code === user?.lang) || langs[2]).label}
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
              </TouchableOpacity>

              <TouchableOpacity onPress={logout} style={styles.row}>
                <View style={styles.rowLeft}>
                  <Ionicons name="log-out-outline" size={20} color="#ef4444" />
                  <Text style={[styles.rowText, { color: '#ef4444', marginLeft: 10 }]}>{t('logout')}</Text>
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Actions (BẢN GỐC) — giữ nguyên nhưng ẩn để không trùng giao diện */}
        <View style={[styles.card, { backgroundColor: colors.card, display: 'none' }]}>
          {/* giữ nguyên khối cũ */}
        </View>

        {/* Version badge */}
        <View style={{ alignItems: 'flex-end', marginTop: 8 }}>
          <Text style={{ color: '#9ca3af', fontSize: 12 }}>beta test 0.3</Text>
        </View>
      </ScrollView>

      {/* Modal: Language list */}
      <Modal visible={langOpen} transparent animationType="fade" onRequestClose={() => setLangOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLangOpen(false)} />
        <View style={styles.modalWrap}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? 'rgba(22,31,46,0.96)' : 'rgba(255,255,255,0.96)',
                borderColor: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.65)',
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: isDark ? '#e5e7eb' : '#111' }]}>{t('selectLanguage')}</Text>
            {langs.map((l) => {
              const active = user?.lang === l.code;
              return (
                <TouchableOpacity
                  key={l.code}
                  onPress={() => onChangeLang(l.code)}
                  style={[styles.langItem, active && { borderColor: '#111' }]}
                >
                  <Text style={{ color: isDark ? '#e5e7eb' : '#111', fontWeight: active ? '800' : '600' }}>
                    {l.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              onPress={() => setLangOpen(false)}
              style={[styles.okBtnOutline, { borderColor: isDark ? '#e5e7eb' : '#111' }]}
            >
              <Text style={{ color: isDark ? '#e5e7eb' : '#111', fontWeight: '700' }}>{t('cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal: Personal info */}
      <Modal visible={infoOpen} transparent animationType="fade" onRequestClose={() => setInfoOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setInfoOpen(false)} />
        <View style={styles.modalWrap}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? 'rgba(22,31,46,0.96)' : 'rgba(255,255,255,0.96)',
                borderColor: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.65)',
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: isDark ? '#e5e7eb' : '#111' }]}>{t('editPersonalInfo')}</Text>

            {/* Name */}
            <Text style={[styles.label, { color: isDark ? '#c7ccd3' : '#374151' }]}>Tên hiển thị</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Nhập tên của bạn"
              placeholderTextColor="#9ca3af"
              style={[styles.input, { color: isDark ? '#e5e7eb' : '#111', borderColor: isDark ? '#374151' : '#d1d5db' }]}
            />

            {/* DOB */}
            <Text style={[styles.label, { color: isDark ? '#c7ccd3' : '#374151' }]}>{t('birthday')}</Text>
            <TextInput
              value={dob}
              onChangeText={setDob}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#9ca3af"
              style={[styles.input, { color: isDark ? '#e5e7eb' : '#111', borderColor: isDark ? '#374151' : '#d1d5db' }]}
            />

            {/* Phone */}
            <Text style={[styles.label, { color: isDark ? '#c7ccd3' : '#374151' }]}>{t('phone')}</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="09xxxxxxxx"
              placeholderTextColor="#9ca3af"
              style={[styles.input, { color: isDark ? '#e5e7eb' : '#111', borderColor: isDark ? '#374151' : '#d1d5db' }]}
            />

            {/* Gender */}
            <Text style={[styles.label, { color: isDark ? '#c7ccd3' : '#374151' }]}>{t('gender')}</Text>
            <View style={{ flexDirection: 'row' }}>
              {['Nam', 'Nữ', 'Khác'].map((g) => {
                const active = gender === g;
                return (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setGender(g)}
                    style={[
                      styles.chip,
                      active
                        ? { backgroundColor: isDark ? '#111827' : '#111', borderColor: 'transparent' }
                        : { backgroundColor: 'transparent', borderColor: isDark ? '#374151' : '#d1d5db' },
                    ]}
                  >
                    <Text style={{ color: active ? '#fff' : (isDark ? '#e5e7eb' : '#111'), fontWeight: '700' }}>
                      {g}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12 }}>
              <TouchableOpacity
                onPress={() => setInfoOpen(false)}
                style={[styles.okBtnOutline, { borderColor: isDark ? '#e5e7eb' : '#111', marginRight: 8 }]}
              >
                <Text style={{ color: isDark ? '#e5e7eb' : '#111', fontWeight: '700' }}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onSaveInfo} style={[styles.okBtnSolid, { backgroundColor: '#111' }]}>
                <Text style={{ color: '#fff', fontWeight: '800' }}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', marginBottom: 12 },
  card: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 54, height: 54, resizeMode: 'cover' },
  name: { fontSize: 18, fontWeight: '800' },

  row: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomColor: '#00000010',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rowText: { fontSize: 15, fontWeight: '700' },

  // NEW: Accordion
  acHeader: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomColor: '#00000010',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  acContent: { paddingTop: 10 },

  // NEW: Post preview
  postCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  postAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  postPhoto: { width: '100%', height: 160, borderRadius: 10, marginTop: 8, backgroundColor: '#e5e7eb' },

  // NEW: Wallet box
  walletBox: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 12,
  },
  walletIcon: {
    width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center'
  },

  // Modal shared
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.25)' },
  modalWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    width: '92%',
    maxWidth: 420,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10 },

  langItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    marginBottom: 6,
  },
  okBtnOutline: {
    marginTop: 10,
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  okBtnSolid: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },

  // Info form
  label: { marginTop: 8, marginBottom: 6, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.select({ ios: 10, android: 8 }),
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    marginRight: 8,
  },

  // (giữ) Ghost button placeholder nếu cần dùng chỗ khác
  ghostBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 8, borderRadius: 10, borderWidth: 0, opacity: 0.9 },
  ghostBtnText: { fontWeight: '700' },
});
