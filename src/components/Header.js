import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';

function initials(name) {
  const n = String(name || '').trim();
  if (!n || n === 'null//') return 'GR';
  const parts = n.split(' ');
  return ((parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
}

export default function Header() {
  const insets = useSafeAreaInsets();
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { user } = useUser();
  const t = useT();

  return (
    <View style={{ backgroundColor: colors.primary }}>
      <LinearGradient colors={[colors.primary, colors.primaryDark]} style={[styles.wrap, { paddingTop: insets.top + 12 }]}>
        {/* Brand row */}
        <View style={styles.brandRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialCommunityIcons name="recycle-variant" size={24} color="#fff" />
            <Text style={styles.brandText}>ReGreen</Text>
          </View>
          <View style={styles.right}>
            <TouchableOpacity onPress={toggleTheme} style={styles.icon}>
              <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={22} color="#fff" />
            </TouchableOpacity>
            <Ionicons name="search" size={22} color="#fff" style={styles.icon} />
            <Ionicons name="notifications-outline" size={22} color="#fff" style={styles.icon} />
            <Ionicons name="cart-outline" size={22} color="#fff" />
          </View>
        </View>

        {/* User row */}
        <View style={[styles.userRow]}>
          <View style={styles.left}>
            <View style={[styles.avatar, { backgroundColor: '#d1fae5' }]}>
              {user.avatarUri
                ? <Image source={{ uri: user.avatarUri }} style={{ width: '100%', height: '100%', borderRadius: 18 }} />
                : <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>{initials(user.name)}</Text>}
            </View>
            <View>
              <Text style={styles.name}>{user.name}</Text>
              <Text style={styles.points}>{(user.points ?? 0).toLocaleString()} {t('points')}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Decorative wave bottom */}
      <Svg width="100%" height="20" viewBox="0 0 100 20" preserveAspectRatio="none">
        <Path d="M0 0 L100 0 L100 10 Q50 26 0 10 Z" fill={colors.primaryDark} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', paddingHorizontal: 16, paddingBottom: 14 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandText: { color: '#fff', fontWeight: '800', marginLeft: 8, fontSize: 16 },
  userRow: { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  left: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 10, overflow: 'hidden' },
  name: { color: '#fff', fontWeight: '700' },
  points: { color: '#eaffea', fontSize: 12, marginTop: 2 },
  right: { flexDirection: 'row', alignItems: 'center' },
  icon: { marginRight: 14 }
});
