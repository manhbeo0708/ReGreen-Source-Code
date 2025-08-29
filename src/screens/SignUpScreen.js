import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Platform, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';

export default function SignUpScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { login } = useUser();
  const t = useT();

  const [username, setUsername] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');

  const doSignup = async () => {
    if (!username.trim() || !pw || !pw2) { alert(t('signup') + ': ' + t('confirm')); return; }
    if (pw !== pw2) { alert('Mật khẩu xác nhận không khớp'); return; }

    // Thông báo thành công rồi mới login để chuyển sang màn đặt tên
    Alert.alert(t('signup'), t('signupSuccess'), [
      { text: 'OK', onPress: async () => { await login({ username: username.trim() }); } }
    ]);
  };

  return (
    <SafeAreaView edges={['top','left','right','bottom']} style={{ flex:1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16 }}>
        <Text style={{ fontSize: 22, fontWeight:'900', color: colors.text, marginBottom: 16 }}>{t('signup')}</Text>

        <View style={[styles.inputGroup, { borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card }]}>
          <Ionicons name="person-outline" size={18} color="#6b7280" />
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder={t('username')}
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            autoCapitalize="none"
          />
        </View>

        <View style={[styles.inputGroup, { borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card, marginTop: 10 }]}>
          <Ionicons name="lock-closed-outline" size={18} color="#6b7280" />
          <TextInput
            value={pw}
            onChangeText={setPw}
            placeholder={t('password')}
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            secureTextEntry
          />
        </View>

        <View style={[styles.inputGroup, { borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card, marginTop: 10 }]}>
          <Ionicons name="lock-closed-outline" size={18} color="#6b7280" />
          <TextInput
            value={pw2}
            onChangeText={setPw2}
            placeholder={t('confirmPassword')}  // 👈 đa ngôn ngữ
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            secureTextEntry
          />
        </View>

        <TouchableOpacity onPress={doSignup} style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 16 }]}>
          <Text style={styles.primaryBtnText}>{t('signup')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  inputGroup: {
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: Platform.select({ ios: 12, android: 8 }),
    flexDirection: 'row', alignItems: 'center'
  },
  input: { marginLeft: 8, flex: 1, fontWeight: '700' },
  primaryBtn: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color:'#fff', fontWeight:'900', fontSize:16 },
});
