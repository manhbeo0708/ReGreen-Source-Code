import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';
import { useAppTheme } from '../theme';

export default function CompleteNameScreen({ navigation }) {
  const { user, completeName } = useUser();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();

  const [name, setName] = useState('');

  const confirm = async () => {
    if (!name.trim()) { return; }
    await completeName(name.trim());
    // Sau khi đặt tên xong, RootNavigator sẽ đưa vào Tabs
  };

  return (
    <SafeAreaView edges={['top','left','right','bottom']} style={{ flex:1 }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16 }}>
        {/* KHÔNG có tiêu đề "Complete your name", KHÔNG có mô tả null/// */}
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Đặt tên hiển thị"
          placeholderTextColor="#9ca3af"
          style={[
            styles.input,
            { color: isDark ? '#e5e7eb' : '#111', borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card }
          ]}
        />
        <TouchableOpacity onPress={confirm} style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 16 }]}>
          <Text style={styles.primaryBtnText}>{t('confirm')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: Platform.select({ ios: 12, android: 10 }), fontWeight:'700' },
  primaryBtn: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color:'#fff', fontWeight:'900', fontSize:16 },
});
