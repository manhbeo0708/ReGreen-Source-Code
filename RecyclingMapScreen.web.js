// src/screens/RecyclingMapScreen.web.js
import React, { useRef } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapView, Marker } from 'expo-maps';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';

const HN_CENTER = { lat: 21.0278, lng: 105.8342 };
const RAW_POINTS = [
  { id: 'fpt',     title: 'Gần ĐH FPT Hòa Lạc', lat: 21.011,  lng: 105.525 },
  { id: 'hoankiem',title: 'Điểm tái chế Hồ Gươm', lat: 21.0285, lng: 105.852 },
  { id: 'westlake',title: 'Điểm tái chế Hồ Tây',  lat: 21.057,  lng: 105.818 },
  { id: 'mydinh',  title: 'Điểm tái chế Mỹ Đình', lat: 21.028,  lng: 105.778 },
];

export default function RecyclingMapScreenWeb() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const mapRef = useRef(null);

  return (
    <SafeAreaView edges={['left','right','bottom']} style={{ flex:1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>
        <MapView ref={mapRef} style={{ flex:1 }} initialCameraPosition={{ center: HN_CENTER, zoom: 12 }} userLocation={{ enabled: true }}>
          {RAW_POINTS.map(p => (
            <Marker key={p.id} position={{ lat: p.lat, lng: p.lng }} title={p.title}
              onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`, '_blank')}
            />
          ))}
        </MapView>

        {/* FABs ngay dưới header custom */}
        <View pointerEvents="box-none" style={[styles.fabCol, { top: (insets.top + 84) }]}>
          <TouchableOpacity style={[styles.fab, { backgroundColor: '#fff' }]} onPress={()=>{
            if (!navigator.geolocation) return;
            navigator.geolocation.getCurrentPosition(
              (pos) => mapRef.current?.setCamera({ center: { lat: pos.coords.latitude, lng: pos.coords.longitude }, zoom: 14 }),
              ()=>{},
              { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 }
            );
          }} activeOpacity={0.9}>
            <Ionicons name="locate-outline" size={20} color="#111" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.fab, { backgroundColor: '#fff' }]} onPress={() => mapRef.current?.setCamera({ center: HN_CENTER, zoom: 12 })} activeOpacity={0.9}>
            <MaterialCommunityIcons name="arrow-expand-all" size={20} color="#111" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fabCol: { position: 'absolute', right: 16, gap: 10 },
  fab: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 12px rgba(0,0,0,0.15)' }
});
