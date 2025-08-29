// src/screens/RecyclingMapScreen.js
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, Platform, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useT } from '../i18n';

const HN_CENTER = { latitude: 21.0278, longitude: 105.8342 };
const EDGE = { top: 60, right: 60, bottom: 60, left: 60 };

const RAW_POINTS = [
  { id: 'fpt',     title: 'Gần ĐH FPT Hòa Lạc', lat: 21.011,  lng: 105.525,  tag: 'electronics' },
  { id: 'hoankiem',title: 'Điểm tái chế Hồ Gươm', lat: 21.0285, lng: 105.852, tag: 'plastic' },
  { id: 'westlake',title: 'Điểm tái chế Hồ Tây',  lat: 21.057,  lng: 105.818, tag: 'paper' },
  { id: 'mydinh',  title: 'Điểm tái chế Mỹ Đình', lat: 21.028,  lng: 105.778, tag: 'plastic' },
];

function distanceKm(a, b) {
  const R = 6371;
  const dLat = (b.latitude - a.latitude) * Math.PI / 180;
  const dLng = (b.longitude - a.longitude) * Math.PI / 180;
  const la1 = a.latitude * Math.PI / 180;
  const la2 = b.latitude * Math.PI / 180;
  const x = Math.sin(dLat/2)**2 + Math.sin(dLng/2)**2 * Math.cos(la1) * Math.cos(la2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
}

export default function RecyclingMapScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const mapRef = useRef(null);

  const [mapType, setMapType] = useState('standard');
  const [activeId, setActiveId] = useState(null);

  const [hasLoc, setHasLoc] = useState(false);
  const [myLoc, setMyLoc] = useState(null);
  const [region, setRegion] = useState({
    ...HN_CENTER,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  });

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const pos = await Location.getCurrentPositionAsync({});
      const me = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setMyLoc(me);
      setHasLoc(true);
      mapRef.current?.animateToRegion({ ...me, latitudeDelta: 0.05, longitudeDelta: 0.05 }, 600);
    })();
  }, []);

  const points = RAW_POINTS;

  const sorted = useMemo(() => {
    if (!myLoc) return points;
    return [...points].sort((a, b) => {
      const da = distanceKm(myLoc, { latitude: a.lat, longitude: a.lng });
      const db = distanceKm(myLoc, { latitude: b.lat, longitude: b.lng });
      return da - db;
    });
  }, [points, myLoc]);

  const fitAll = () => {
    if (!mapRef.current || points.length === 0) return;
    mapRef.current.fitToCoordinates(
      points.map(p => ({ latitude: p.lat, longitude: p.lng })),
      { edgePadding: EDGE, animated: true }
    );
  };

  const openDirections = (lat, lng, label = '') => {
    const url = Platform.select({
      ios:  `http://maps.apple.com/?daddr=${lat},${lng}`,
      android: `geo:0,0?q=${lat},${lng}(${encodeURIComponent(label || 'Điểm tái chế')})`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    });
    Linking.openURL(url);
  };

  const centerOn = (p) => {
    setActiveId(p.id);
    mapRef.current?.animateCamera({ center: { latitude: p.lat, longitude: p.lng }, zoom: 15 }, { duration: 400 });
  };

  return (
    <SafeAreaView edges={['left','right','bottom']} style={{ flex:1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>
        <MapView
          ref={mapRef}
          style={{ flex:1 }}
          mapType={mapType}
          initialRegion={region}
          showsUserLocation={hasLoc}
          showsMyLocationButton={false}
          onRegionChangeComplete={setRegion}
        >
          {sorted.map(p => (
            <Marker
              key={p.id}
              coordinate={{ latitude: p.lat, longitude: p.lng }}
              pinColor={activeId === p.id ? '#ef4444' : colors.primary}
              onPress={() => setActiveId(p.id)}
            >
              <Callout onPress={() => openDirections(p.lat, p.lng, p.title)}>
                <View style={{ maxWidth: 240 }}>
                  <Text style={{ fontWeight: '800' }}>{p.title}</Text>
                  <Text style={{ marginTop: 4, color: '#6b7280' }}>Chạm để mở chỉ đường</Text>
                </View>
              </Callout>
            </Marker>
          ))}
        </MapView>

        {/* FABs: đặt ngay dưới header mới */}
        <View pointerEvents="box-none" style={[styles.fabCol, { top: (insets.top + 84) }]}>
          <TouchableOpacity
            style={[styles.fab, { backgroundColor: '#fff' }]}
            onPress={() => {
              const target = myLoc
                ? { ...myLoc, latitudeDelta: 0.05, longitudeDelta: 0.05 }
                : region;
              mapRef.current?.animateToRegion(target, 600);
            }}
            activeOpacity={0.9}
          >
            <Ionicons name="locate-outline" size={20} color="#111" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.fab, { backgroundColor: '#fff' }]}
            onPress={() => setMapType(prev =>
              prev === 'standard' ? (Platform.OS === 'android' ? 'terrain' : 'satellite') : 'standard'
            )}
            activeOpacity={0.9}
          >
            <Ionicons name={mapType === 'standard' ? 'planet-outline' : 'layers-outline'} size={20} color="#111" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.fab, { backgroundColor: '#fff' }]}
            onPress={fitAll}
            activeOpacity={0.9}
          >
            <MaterialCommunityIcons name="arrow-expand-all" size={20} color="#111" />
          </TouchableOpacity>
        </View>

        {/* Cards dưới giữ */}
        <View style={styles.cardsWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
            {sorted.map((p) => {
              const sel = activeId === p.id;
              const dist = myLoc ? distanceKm(myLoc, { latitude: p.lat, longitude: p.lng }) : null;
              return (
                <TouchableOpacity
                  key={p.id}
                  activeOpacity={0.9}
                  onPress={() => centerOn(p)}
                  style={[
                    styles.card,
                    { backgroundColor: '#fff' },
                    sel && { borderColor: '#111', borderWidth: 1 }
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={[styles.dot, { backgroundColor: sel ? '#ef4444' : colors.primary }]} />
                    <Text style={{ fontWeight: '900', color: '#111', flexShrink: 1 }} numberOfLines={1}>{p.title}</Text>
                  </View>
                  <Text style={{ color: '#6b7280', marginTop: 6 }} numberOfLines={1}>
                    {dist ? `${dist.toFixed(1)} km` : '—'}
                  </Text>

                  <View style={{ flexDirection: 'row', marginTop: 10 }}>
                    <TouchableOpacity onPress={() => openDirections(p.lat, p.lng, p.title)} style={[styles.actionBtn, { backgroundColor: '#111' }]}>
                      <Ionicons name="navigate" size={14} color="#fff" />
                      <Text style={styles.actionTxt}>Chỉ đường</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => centerOn(p)} style={[styles.actionBtn, { backgroundColor: '#e5e7eb' }]}>
                      <Ionicons name="map-outline" size={14} color="#111" />
                      <Text style={[styles.actionTxt, { color: '#111' }]}>Xem</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fabCol: { position: 'absolute', right: 16, gap: 10 },
  fab: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4 },

  cardsWrap: { position: 'absolute', left: 0, right: 0, bottom: 14 },
  card: {
    width: 220,
    borderRadius: 16,
    padding: 12,
    marginRight: 12,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 5
  },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginRight: 8 },
  actionTxt: { color: '#fff', fontWeight: '800', fontSize: 12 }
});
