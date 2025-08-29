// src/screens/ChallengesScreen.js
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable, ScrollView, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import ConfettiCannon from 'react-native-confetti-cannon';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DAILY_LIMIT = 10;
const clampLvl = (lvl) => Math.max(1, Math.min(10, lvl));
const lvlToPts  = (lvl) => clampLvl(lvl) * 10;
const lvlToDays = (lvl) => clampLvl(lvl);

// ----- Daily reset at 12:00 (noon) -----
const RESET_HOUR = 12; // đổi 0 nếu muốn reset lúc 00:00 (giữ nguyên theo yêu cầu "không xoá")
const DAYKEY_STORAGE = 'challenges_daykey_v1';
const pad2 = (n) => String(n).padStart(2, '0');
const getAppDayKey = (date = new Date()) => {
  const d = new Date(date);
  if (d.getHours() < RESET_HOUR) d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

// ----- NEW: Daily reset at 00:00 (midnight) -----
const MIDNIGHT_DAYKEY_STORAGE = 'challenges_midnight_daykey_v1';
const getMidnightDayKey = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

// ----- NEW: Helpers cho đếm ngược tới 00:00 -----
const getNextMidnight = (from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return d;
};
const fmt2 = (n) => String(n).padStart(2, '0');

// Shuffle ngẫu nhiên
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// 10 thử thách – tiêu đề đa ngôn ngữ
function useTemplates(t) {
  return [
    { id: 'c1',  level: 1,  title: t('c1_title')  },
    { id: 'c2',  level: 2,  title: t('c2_title')  },
    { id: 'c3',  level: 3,  title: t('c3_title')  },
    { id: 'c4',  level: 4,  title: t('c4_title')  },
    { id: 'c5',  level: 5,  title: t('c5_title')  },
    { id: 'c6',  level: 6,  title: t('c6_title')  },
    { id: 'c7',  level: 7,  title: t('c7_title')  },
    { id: 'c8',  level: 8,  title: t('c8_title')  },
    { id: 'c9',  level: 9,  title: t('c9_title')  },
    { id: 'c10', level: 10, title: t('c10_title') },
  ];
}

const isSameDay = (a, b) => {
  const da = new Date(a), db = new Date(b);
  return da.getFullYear() === db.getFullYear() &&
         da.getMonth() === db.getMonth() &&
         da.getDate() === db.getDate();
};

function countdown(dueAt, t) {
  if (!dueAt) return t('notStarted');
  const now = new Date();
  const due = new Date(dueAt);
  const ms = due - now;
  if (ms <= 0) return t('expired');
  const days = Math.ceil(ms / (24*3600*1000));
  return `${t('dueIn')} ${days} ${days>1 ? t('days') : t('day')}`;
}

// Segmented control chuyển 2 chế độ (CĂN CHỮ RA GIỮA)
function Segmented({ value, onChange, leftLabel, rightLabel, color }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: '#e5e7eb80',
        borderRadius: 12,
        padding: 4,
        alignItems: 'center',
      }}
    >
      {[
        { key: 'tasks', label: leftLabel },
        { key: 'scan', label: rightLabel },
      ].map((seg) => {
        const on = seg.key === value;
        return (
          <TouchableOpacity
            key={seg.key}
            onPress={() => onChange(seg.key)}
            style={{ flex: 1 }}
            activeOpacity={0.85}
          >
            <View
              style={{
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: on ? color : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  color: on ? '#fff' : '#111',
                  fontWeight: '800',
                  textAlign: 'center',
                  width: '100%',
                }}
              >
                {seg.label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function ChallengesScreen(){
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { user, startChallenge, completeChallenge, updateUser } = useUser();
  const t = useT();
  const templates = useTemplates(t);
  const scrollRef = useRef(null);

  const [mode, setMode] = useState('tasks'); // 'tasks' | 'scan'

  const [congratsOpen, setCongratsOpen] = useState(false);
  const [lastEarned, setLastEarned] = useState(0);
  const [allDoneOpen, setAllDoneOpen] = useState(false);

  const state = user?.challenges || {};
  const now = new Date();

  // Hoàn thành hôm nay
  const completedToday = Object.values(state).filter(r => r?.completedAt && isSameDay(r.completedAt, now)).length;
  const limitReached = completedToday >= DAILY_LIMIT;
  const progress = Math.min(1, completedToday / DAILY_LIMIT);

  // Random thứ tự theo ngôn ngữ (mỗi lần vào màn sẽ xáo lại)
  const randomized = useMemo(() => shuffle(templates), [user?.lang]);

  // Map state
  const cards = useMemo(() => {
    return randomized.map(tmp => {
      const rec = state[tmp.id];
      const started = !!rec?.startedAt;
      const completed = !!rec?.completedAt;
      const expired = started && !completed && new Date(rec?.dueAt) < now;
      return { ...tmp, rec, started, completed, expired };
    });
  }, [state, randomized]);

  // Ẩn đã hoàn thành
  const visibleCards = cards.filter(c => !c.completed);

  // ----- NEW: state đếm ngược HH:MM:SS tới 00:00 -----
  const [midnightCountdown, setMidnightCountdown] = useState('00:00:00');
  useEffect(() => {
    const tick = () => {
      const target = getNextMidnight();
      const now = new Date();
      let ms = target - now;
      if (ms < 0) ms = 0;
      const h = Math.floor(ms / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setMidnightCountdown(`${fmt2(h)}:${fmt2(m)}:${fmt2(s)}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const doStart = async (c) => {
    if (limitReached) { alert(t('tasksLimitReached')); return; }
    await startChallenge(c.id, c.level);
  };

  const doComplete = async (c) => {
    if (limitReached) { alert(t('tasksLimitReached')); return; }
    const pts = lvlToPts(c.level);
    const ok = await completeChallenge(c.id, c.level);
    if (!ok) { alert(t('expired')); return; }

    const after = completedToday + 1;
    if (after >= DAILY_LIMIT) {
      setAllDoneOpen(true);
    } else {
      setLastEarned(pts);
      setCongratsOpen(true);
    }
  };

  // ---------- Scan to earn (expo-camera) ----------
  const [permission, requestPermission] = useCameraPermissions();

  // Chống quét nhiều lần / spam
  const [scanned, setScanned] = useState(false);
  const scanLockRef = useRef(false);
  const lastDataRef = useRef('');
  const lastTimeRef = useRef(0);

  useEffect(() => {
    if (mode === 'scan' && !permission?.granted) {
      requestPermission();
    }
    if (mode !== 'scan') {
      // reset khi rời chế độ quét
      setScanned(false);
      scanLockRef.current = false;
      lastDataRef.current = '';
      lastTimeRef.current = 0;
    }
  }, [mode]);

  // ----- GIỮ NGUYÊN: Auto reset theo "ngày app" dùng mốc 12:00 trưa -----
  useEffect(() => {
    let mounted = true;
    const ensureDay = async () => {
      try {
        const currentKey = getAppDayKey(new Date());
        const storedKey = await AsyncStorage.getItem(DAYKEY_STORAGE);
        if (storedKey !== currentKey) {
          if (storedKey) {
            try { await updateUser?.({ challenges: {} }); } catch {}
          }
          try { await AsyncStorage.setItem(DAYKEY_STORAGE, currentKey); } catch {}
        }
      } catch {}
    };
    ensureDay();
    const id = setInterval(() => { if (mounted) ensureDay(); }, 60 * 1000);
    return () => { mounted = false; clearInterval(id); };
  }, [updateUser]);

  // ----- NEW: Auto reset lúc 00:00 (qua 12 đêm) -----
  useEffect(() => {
    let mounted = true;
    const ensureMidnight = async () => {
      try {
        const currentKey = getMidnightDayKey(new Date());
        const storedKey = await AsyncStorage.getItem(MIDNIGHT_DAYKEY_STORAGE);
        if (storedKey !== currentKey) {
          if (storedKey) {
            try { await updateUser?.({ challenges: {} }); } catch {}
          }
          try { await AsyncStorage.setItem(MIDNIGHT_DAYKEY_STORAGE, currentKey); } catch {}
        }
      } catch {}
    };
    ensureMidnight();
    const id = setInterval(() => { if (mounted) ensureMidnight(); }, 60 * 1000);
    return () => { mounted = false; clearInterval(id); };
  }, [updateUser]);

  const onScan = async ({ data /*, type*/ }) => {
    if (scanLockRef.current) return;

    const nowTs = Date.now();
    // Chặn cùng data trong vòng 1.5s
    if (data === lastDataRef.current && nowTs - lastTimeRef.current < 1500) return;

    scanLockRef.current = true;
    lastDataRef.current = data;
    lastTimeRef.current = nowTs;
    setScanned(true);

    // Demo: bất kỳ mã nào cũng +20 điểm
    const earned = 20;
    await updateUser?.({ points: (user.points || 0) + earned });

    Alert.alert(t('scanToEarn'), `${t('youEarned')} ${earned} ${t('pts')}`, [
      { text: 'OK', onPress: () => {
          setScanned(false);
          scanLockRef.current = false;
        } }
    ]);
  };

  // Popup theo theme + SafeArea
  const modalBg = isDark ? 'rgba(22,31,46,0.96)' : 'rgba(255,255,255,0.96)';
  const modalBorder = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.65)';
  const modalText = isDark ? '#e5e7eb' : '#111';
  const modalSubText = isDark ? '#c7ccd3' : '#4b5563';
  const iconColor = modalText;

  return (
    <SafeAreaView edges={['top','left','right','bottom']} style={{ flex:1, backgroundColor: colors.bg }}>
      {/* Segmented chuyển 2 chế độ */}
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <Segmented
          value={mode}
          onChange={setMode}
          leftLabel={t('tasksToEarn')}
          rightLabel={t('scanToEarn')}
          color={colors.primary}
        />
      </View>

      {mode === 'tasks' ? (
        <ScrollView
          ref={scrollRef}
          style={{ flex:1 }}
          contentContainerStyle={{
            paddingTop: 8,
            paddingBottom: 24 + Math.max(insets.bottom, 16)
          }}
        >
          {/* Taskbar */}
          <View style={[styles.taskbar, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.taskbarText, { color: colors.text }]}>
              {t('today')}: {completedToday}/{DAILY_LIMIT}
            </Text>
            <View style={[styles.progressTrack, { backgroundColor: colors.bgSoft }]}>
              <View style={[styles.progressFill, { width: `${progress*100}%`, backgroundColor: '#111' }]} />
            </View>

            {/* NEW: Đếm ngược tới nhiệm vụ mới lúc 00:00 */}
            <View style={{ alignItems:'center', marginTop: 8 }}>
              <Text style={{ color: colors.text, fontWeight:'800' }}>
                {(t('nextChallengesIn') || 'Nhiệm vụ mới sau')}: {midnightCountdown}
              </Text>
            </View>

            <View style={{ alignItems:'center', marginTop: 10 }}>
              <View style={styles.grabber} />
              <Text style={{ marginTop: 6, color: '#6b7280', fontWeight: '700', fontSize: 12 }}>
                {t('pullToViewTasks')}
              </Text>
              <Ionicons name="chevron-down-outline" size={18} color="#6b7280" style={{ marginTop: 2 }} />
            </View>
          </View>

          <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            {visibleCards.length === 0 ? (
              <View style={{ padding: 24, alignItems:'center' }}>
                <Text style={{ color: colors.text, fontWeight:'800', textAlign:'center' }}>
                  {t('noChallenges')}
                </Text>
              </View>
            ) : (
              visibleCards.map((c) => (
                <View key={c.id} style={[styles.card, { backgroundColor: colors.card }]}>
                  <View style={styles.titleRow}>
                    {/* KHÔNG chạm vào badge, dài thì xuống dòng */}
                    <Text style={[styles.title, { color: colors.text }]}>{c.title}</Text>
                    <View style={[styles.badge, { backgroundColor: '#e6e7e9' }]}>
                      <Text style={{ color: '#111', fontWeight:'700' }}>{t('level')} {c.level}</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', marginTop: 6, alignItems:'center' }}>
                    <MaterialCommunityIcons name="lightning-bolt-outline" size={16} color={'#111'} />
                    <Text style={{ marginLeft: 6, color: '#111', fontWeight:'700' }}>{lvlToPts(c.level)} {t('pts')}</Text>
                    <Text style={{ marginLeft: 10, color: '#6b7280' }}>•</Text>
                    <Text style={{ marginLeft: 10, color: '#6b7280' }}>{lvlToDays(c.level)} {t('days')}</Text>
                  </View>

                  <Text style={{ marginTop: 8, color: c.expired ? '#111' : '#6b7280' }}>
                    {countdown(c.rec?.dueAt, t)}
                  </Text>

                  <View style={{ flexDirection:'row', marginTop: 10 }}>
                    {!c.started && !c.expired && (
                      <TouchableOpacity onPress={() => doStart(c)} style={[styles.btn, { backgroundColor: '#111' }]}>
                        <Text style={styles.btnText}>{t('start')}</Text>
                      </TouchableOpacity>
                    )}

                    {c.started && !c.expired && (
                      <TouchableOpacity onPress={() => doComplete(c)} style={[styles.btn, { backgroundColor: '#111' }]}>
                        <Text style={styles.btnText}>{t('complete')}</Text>
                      </TouchableOpacity>
                    )}

                    {c.expired && (
                      <TouchableOpacity onPress={() => doStart(c)} style={[styles.btn, { backgroundColor: '#111' }]}>
                        <Text style={styles.btnText}>{t('restart')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      ) : (
        // SCAN MODE (expo-camera)
        <View style={{ flex:1, padding: 16 }}>
          {!permission ? (
            <Text style={{ color: colors.text }}>{t('grantCamera')}</Text>
          ) : !permission.granted ? (
            <View style={{ alignItems:'center' }}>
              <Text style={{ color: colors.text, marginBottom: 12 }}>{t('grantCamera')}</Text>
              <TouchableOpacity onPress={requestPermission} style={[styles.btn, { backgroundColor: colors.primary }]}>
                <Text style={styles.btnText}>{t('confirm')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flex:1, borderRadius: 16, overflow:'hidden' }}>
              <CameraView
                style={{ flex:1 }}
                onBarcodeScanned={scanLockRef.current ? undefined : onScan}
                barcodeScannerSettings={{
                  barcodeTypes: [
                    'qr', 'pdf417', 'aztec', 'datamatrix',
                    'code128', 'code39', 'code93', 'codabar', 'itf14',
                    'ean13', 'ean8', 'upc_a', 'upc_e'
                  ]
                }}
              />
              {/* khung gợi ý quét */}
              <View style={[styles.scanHint, { borderColor: '#fff' }]}/>
              <Text style={{ position:'absolute', bottom:16, alignSelf:'center', color:'#fff', fontWeight:'800' }}>
                {t('qrHint')}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Popup chúc mừng */}
      <Modal visible={congratsOpen} transparent animationType="fade" onRequestClose={() => setCongratsOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setCongratsOpen(false)} />
        <View style={[styles.modalWrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
          <View style={[styles.modalCard, { backgroundColor: modalBg, borderColor: modalBorder }]}>
            <View style={{ flexDirection:'row', justifyContent:'center', marginBottom: 10 }}>
              <Ionicons name="happy-outline" size={36} color={iconColor} style={{ marginRight: 8 }} />
              <Ionicons name="thumbs-up-outline" size={36} color={iconColor} />
            </View>
            <Text style={{ fontSize:18, fontWeight:'800', color: modalText, textAlign:'center' }}>
              {t('congratsTitle')}
            </Text>
            <Text style={{ marginTop:6, color: modalSubText, textAlign:'center' }}>
              {t('congratsBody')} — {t('youEarned')} {lastEarned} {t('pts')}.
            </Text>

            <TouchableOpacity onPress={() => setCongratsOpen(false)} style={[styles.okBtnOutline, { borderColor: modalText }]}>
              <Text style={{ color: modalText, fontWeight:'700' }}>{t('ok')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Popup hoàn tất 10/10 + confetti */}
      <Modal visible={allDoneOpen} transparent animationType="fade" onRequestClose={() => setAllDoneOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setAllDoneOpen(false)} />
        <View style={[styles.modalWrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
          <View style={[styles.modalCard, { backgroundColor: modalBg, borderColor: modalBorder }]}>
            <View style={{ flexDirection:'row', justifyContent:'center', marginBottom: 10 }}>
              <Ionicons name="happy-outline" size={36} color={iconColor} style={{ marginRight: 8 }} />
              <Ionicons name="thumbs-up-outline" size={36} color={iconColor} />
            </View>
            <Text style={{ fontSize:18, fontWeight:'800', color: modalText, textAlign:'center' }}>
              {t('allDoneTitle')}
            </Text>
            <Text style={{ marginTop:6, color: modalSubText, textAlign:'center' }}>
              {t('allDoneBody')}
            </Text>

            <TouchableOpacity onPress={() => setAllDoneOpen(false)} style={[styles.okBtnOutline, { borderColor: modalText }]}>
              <Text style={{ color: modalText, fontWeight:'700' }}>{t('ok')}</Text>
            </TouchableOpacity>
          </View>

          <ConfettiCannon count={120} origin={{ x: 0, y: 0 }} fadeOut autoStart />
          <ConfettiCannon count={120} origin={{ x: 400, y: 0 }} fadeOut autoStart />
        </View>
      </Modal>

      {/* Dev helper (ẩn): nhấn giữ để reset thủ công — chỉ thêm, không ảnh hưởng UI */}
      {false && (
        <TouchableOpacity
          onLongPress={async () => {
            try { await updateUser?.({ challenges: {} }); } catch {}
            try { await AsyncStorage.removeItem(DAYKEY_STORAGE); } catch {}
            try { await AsyncStorage.removeItem(MIDNIGHT_DAYKEY_STORAGE); } catch {}
            Alert.alert('✔', 'Đã reset challenges & day key');
          }}
          style={{ position:'absolute', left:8, bottom:8, padding:8, opacity:0.01 }}
        >
          <Text>reset</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  taskbar: { marginHorizontal: 16, padding: 12, borderRadius: 12, borderWidth: 1 },
  taskbarText: { fontWeight:'800', marginBottom: 8 },
  progressTrack: { height: 8, borderRadius: 8, overflow:'hidden' },
  progressFill: { height: 8 },
  grabber: { width: 42, height: 4, borderRadius: 2, backgroundColor: '#d1d5db' },

  card: { borderRadius: 16, padding: 14, marginBottom: 12, shadowColor:'#000', shadowOpacity:0.05, shadowRadius:6, shadowOffset:{width:0,height:3}, elevation:2 },
  titleRow: { flexDirection:'row', alignItems:'flex-start', justifyContent:'space-between' },
  title: { fontWeight:'800', lineHeight: 20, flexShrink: 1, flexGrow: 1, paddingRight: 12, flexWrap:'wrap' },
  badge: { paddingHorizontal:10, paddingVertical:6, borderRadius: 12, marginLeft: 6 },
  btn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, marginRight: 8 },
  btnText: { color:'#fff', fontWeight:'700' },

  backdrop: { position:'absolute', top:0, left:0, right:0, bottom:0, backgroundColor:'rgba(0,0,0,0.25)' },
  modalWrap: { position:'absolute', left:0, right:0, top:0, bottom:0, alignItems:'center', justifyContent:'center' },
  modalCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    shadowColor:'#000', shadowOpacity:0.15, shadowRadius:12, shadowOffset:{width:0, height:6}, elevation:6,
    width: '80%', maxWidth: 360
  },
  okBtnOutline: { marginTop:14, alignSelf:'center', paddingHorizontal:20, paddingVertical:10, borderRadius:10, borderWidth:1 },

  // khung gợi ý khi quét mã
  scanHint:{ position:'absolute', left:'12%', right:'12%', top:'20%', height:'40%', borderWidth:2, borderRadius:12 },
});
