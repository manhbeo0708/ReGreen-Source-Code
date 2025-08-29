import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Modal, Pressable, Platform, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';

export default function LoginScreen({ navigation }) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { login, updateUser, user } = useUser();
  const t = useT();

  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const [langOpen, setLangOpen] = useState(false);

  const langs = useMemo(
    () => [
      { code: 'vi', label: 'Tiếng Việt' },
      { code: 'en', label: 'English' },
      { code: 'ja', label: '日本語' },
      { code: 'ko', label: '한국어' },
      { code: 'zh', label: '中文' },
    ],
    []
  );

  const doLogin = async () => {
    if (!username?.trim()) { Alert.alert(t('login'), t('username') + ' ?'); return; }
    await login({ username: username.trim() });
  };

  const onChangeLang = async (code) => {
    await updateUser({ lang: code });
    setLangOpen(false);
  };

  const currentLangLabel = (langs.find(l => l.code === user?.lang) || langs[0]).label;

  return (
    <SafeAreaView edges={['top','left','right','bottom']} style={{ flex:1, backgroundColor: colors.bg }}>
      {/* Header xanh “ReGreen” */}
      <View style={[styles.headerWrap, { paddingTop: insets.top + 18 }]}>
        <View style={[styles.headerCard, { backgroundColor: colors.primary }]}>
          {/* ribbon chéo */}
          <View style={styles.ribbon} />
          {/* vòng tròn mờ */}
          <View style={[styles.bubble, { top: -24, right: -24, backgroundColor: 'rgba(255,255,255,0.16)' }]} />
          <View style={[styles.bubble, { bottom: -18, left: -18, width: 120, height: 120, backgroundColor: 'rgba(255,255,255,0.10)' }]} />

          <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center' }}>
            <View style={{ flexDirection:'row', alignItems:'center' }}>
              <Ionicons name="leaf-outline" size={26} color="#fff" />
              <Text style={styles.brand}>ReGreen</Text>
            </View>

            {/* chọn ngôn ngữ nhanh */}
            <TouchableOpacity onPress={() => setLangOpen(true)} style={styles.langBtn}>
              <Ionicons name="globe-outline" size={18} color="#0f172a" />
              <Text style={{ marginLeft: 6, color: '#0f172a', fontWeight:'800', fontSize:12 }}>{currentLangLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Form đăng nhập */}
      <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
        <View style={[styles.inputGroup, { borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card }]}>
          <Ionicons name="person-outline" size={18} color="#6b7280" />
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder={t('username')}
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            autoCapitalize="none"
            returnKeyType="next"
          />
        </View>

        <View style={[styles.inputGroup, { borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card, marginTop: 10 }]}>
          <Ionicons name="lock-closed-outline" size={18} color="#6b7280" />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={t('password')}
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            secureTextEntry
          />
        </View>

        {/* Quên mật khẩu */}
        <TouchableOpacity
          onPress={() => Alert.alert(t('forgotPassword'), 'Tính năng demo – liên hệ admin để đặt lại mật khẩu.')}
          style={{ alignSelf:'flex-end', marginTop: 8 }}
        >
          <Text style={{ color: isDark ? '#e5e7eb' : '#111', fontWeight:'700' }}>{t('forgotPassword')}</Text>
        </TouchableOpacity>

        {/* Nút xanh full: Đăng nhập */}
        <TouchableOpacity onPress={doLogin} style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 12 }]}>
          <Text style={styles.primaryBtnText}>{t('login')}</Text>
        </TouchableOpacity>

        {/* Link dưới: Đăng ký */}
        <TouchableOpacity onPress={() => navigation.navigate('SignUp')} style={{ marginTop: 12, alignSelf:'center' }}>
          <Text style={{ color: isDark ? '#e5e7eb' : '#111', fontWeight:'800' }}>{t('signup')}</Text>
        </TouchableOpacity>
      </View>

      {/* Modal chọn ngôn ngữ */}
      <Modal visible={langOpen} transparent animationType="fade" onRequestClose={() => setLangOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLangOpen(false)} />
        <View style={styles.modalWrap}>
          <View style={[styles.modalCard, { backgroundColor: isDark ? 'rgba(22,31,46,0.96)' : 'rgba(255,255,255,0.96)',
            borderColor: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.65)' }]}>
            <Text style={[styles.modalTitle, { color: isDark ? '#e5e7eb' : '#111' }]}>{t('selectLanguage')}</Text>
            {langs.map((l) => {
              const active = user?.lang === l.code;
              return (
                <TouchableOpacity key={l.code} onPress={() => onChangeLang(l.code)}
                  style={[styles.langItem, active && { borderColor:'#111' }]}>
                  <Text style={{ color: isDark ? '#e5e7eb' : '#111', fontWeight: active ? '800' : '600' }}>{l.label}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity onPress={() => setLangOpen(false)} style={[styles.okBtnOutline, { borderColor: isDark ? '#e5e7eb' : '#111' }]}>
              <Text style={{ color: isDark ? '#e5e7eb' : '#111', fontWeight:'700' }}>{t('cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  headerWrap: { paddingHorizontal: 16 },
  headerCard: { borderRadius: 20, padding: 16, overflow: 'hidden', minHeight: 120, position: 'relative' },
  brand: { color:'#fff', fontSize:20, fontWeight:'900', marginLeft: 8 },
  ribbon: {
    position:'absolute', left: '-15%', top: 30, width: '130%', height: 56,
    backgroundColor: 'rgba(255,255,255,0.12)', transform:[{ rotate: '-8deg' }], borderRadius: 18
  },
  bubble: { position:'absolute', width: 90, height: 90, borderRadius: 999 },

  inputGroup: {
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: Platform.select({ ios: 12, android: 8 }),
    flexDirection: 'row', alignItems: 'center'
  },
  input: { marginLeft: 8, flex: 1, fontWeight: '700' },

  primaryBtn: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color:'#fff', fontWeight:'900', fontSize:16 },

  backdrop: { position:'absolute', top:0, left:0, right:0, bottom:0, backgroundColor:'rgba(0,0,0,0.25)' },
  modalWrap: { position:'absolute', left:0, right:0, top:0, bottom:0, alignItems:'center', justifyContent:'center', padding: 24 },
  modalCard: {
    borderWidth: 1, borderRadius: 16, padding: 16, width: '92%', maxWidth: 420,
    shadowColor:'#000', shadowOpacity:0.15, shadowRadius:12, shadowOffset:{width:0, height:6}, elevation:6,
  },
  modalTitle: { fontSize: 18, fontWeight:'800', marginBottom: 10 },
  langItem: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, borderColor:'transparent', marginBottom: 6 },
  okBtnOutline: { marginTop: 10, alignSelf:'flex-end', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
});
