// src/screens/CommunityScreen.js
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Image, TouchableOpacity, Modal, Pressable,
  TextInput, Alert, Platform, KeyboardAvoidingView, ScrollView, Animated // ✅ ADDED Animated
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from '../theme';
import { useUser } from '../context/UserContext';
import { useT } from '../i18n';

// ====== keys cũ ======
const FEED_KEY = 'communityFeed_v1';
const CMT_KEY  = 'communityComments_v1';

// ✅ ADDED: key theo ngày để “ảnh mới mỗi ngày”
const dayStamp = () => new Date().toISOString().slice(0,10).replace(/-/g,'');
const FEED_KEY_DAILY = `${FEED_KEY}_${dayStamp()}`;

const STOCK_AVATARS = {
  'Van BTA':      'https://i.pravatar.cc/150?img=12',
  'Hieu Thu Hai': 'https://i.pravatar.cc/150?img=13',
  'Binh Gold':    'https://i.pravatar.cc/150?img=14',
  'Yua Mikami':   'https://i.pravatar.cc/150?img=15',
  'Emi Fukada':   'https://i.pravatar.cc/150?img=16',
};

const STOCK_PHOTOS = [
  'https://images.unsplash.com/photo-1484406566174-9da000fda645?w=1200&q=80',
  'https://images.unsplash.com/photo-1520975624749-6611b7772cc7?w=1200&q=80',
  'https://images.unsplash.com/photo-1520973792530-7885a7443701?w=1200&q=80',
  'https://images.unsplash.com/photo-1484291470158-b8f8d608850d?w=1200&q=80',
  'https://images.unsplash.com/photo-1520975422988-2bbb1d23f3b1?w=1200&q=80',
];

// i18n rút gọn dạng ngắn
const relTime = (ts, tt) => {
  const d = Date.now() - ts;
  const m = Math.round(d / 60000);
  if (m < 1) return (tt?.('justNowShort')) || 'just now';
  if (m < 60) return `${m}${(tt?.('minutesShort')) || 'm'}`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}${(tt?.('hoursShort')) || 'h'}`;
  const day = Math.round(h / 24);
  return `${day}${(tt?.('daysShort')) || 'd'}`;
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randName = () => pick(Object.keys(STOCK_AVATARS));

// ✅ ADDED: helper để ảnh “mới mỗi ngày” (bypass cache)
const withDay = (url) => `${url}${url.includes('?') ? '&' : '?'}d=${dayStamp()}`;

// ✅ ADDED: seed feed theo ngày
const generateDailySeed = () => ([
  {
    id: 'p1',
    author: 'Van BTA',
    avatar: STOCK_AVATARS['Van BTA'],
    text: 'Nhặt 10 chai nhựa ở công viên sáng nay ♻️ Mọi người cùng làm nhé!',
    photo: withDay(pick(STOCK_PHOTOS)),
    liked: false, likes: 23, comments: 2, shares: 2,
    at: Date.now() - 2 * 3600 * 1000,
  },
  {
    id: 'p2',
    author: 'Hieu Thu Hai',
    avatar: STOCK_AVATARS['Hieu Thu Hai'],
    text: 'Đem giấy vụn đi tái chế ở trường, vừa sạch nhà vừa có ích 📚',
    photo: withDay(pick(STOCK_PHOTOS)),
    liked: true, likes: 55, comments: 1, shares: 5,
    at: Date.now() - 5 * 3600 * 1000,
  },
  {
    id: 'p3',
    author: 'Binh Gold',
    avatar: STOCK_AVATARS['Binh Gold'],
    text: 'Cuối tuần cùng team dọn rác bờ sông. Khá mệt mà vui 😄',
    photo: withDay(pick(STOCK_PHOTOS)),
    liked: false, likes: 12, comments: 0, shares: 1,
    at: Date.now() - 22 * 3600 * 1000,
  },
]);

export default function CommunityScreen() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const t = useT();

  // feed
  const [posts, setPosts] = useState([]);
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeText, setComposeText] = useState('');
  const [composeImg, setComposeImg] = useState(null);

  // ✅ ADDED: pull-to-refresh + ảnh fade-in
  const [refreshing, setRefreshing] = useState(false);
  const fadeMapRef = useRef({}); // { [postId]: Animated.Value }

  // comments
  const [comments, setComments] = useState({}); // { [postId]: Array<Comment> }
  const [cmtOpen, setCmtOpen] = useState(false);
  const [cmtTarget, setCmtTarget] = useState(null); // post object
  const [cmtText, setCmtText] = useState('');

  const meName = user?.name && user.name !== 'null//' ? user.name : 'You';
  const meAvatar = user?.avatarUri || 'https://i.pravatar.cc/150?img=3';

  // ====== LOAD FEED CŨ (giữ nguyên) ======
  const loadFeed = useCallback(async () => {
    try {
      const s = await AsyncStorage.getItem(FEED_KEY);
      if (s) {
        setPosts(JSON.parse(s));
      } else {
        const seed = [
          {
            id: 'p1',
            author: 'Van BTA',
            avatar: STOCK_AVATARS['Van BTA'],
            text: 'Nhặt 10 chai nhựa ở công viên sáng nay ♻️ Mọi người cùng làm nhé!',
            photo: pick(STOCK_PHOTOS),
            liked: false, likes: 23, comments: 2, shares: 2,
            at: Date.now() - 2 * 3600 * 1000,
          },
          {
            id: 'p2',
            author: 'Hieu Thu Hai',
            avatar: STOCK_AVATARS['Hieu Thu Hai'],
            text: 'Đem giấy vụn đi tái chế ở trường, vừa sạch nhà vừa có ích 📚',
            photo: pick(STOCK_PHOTOS),
            liked: true, likes: 55, comments: 1, shares: 5,
            at: Date.now() - 5 * 3600 * 1000,
          },
          {
            id: 'p3',
            author: 'Binh Gold',
            avatar: STOCK_AVATARS['Binh Gold'],
            text: 'Cuối tuần cùng team dọn rác bờ sông. Khá mệt mà vui 😄',
            photo: pick(STOCK_PHOTOS),
            liked: false, likes: 12, comments: 0, shares: 1,
            at: Date.now() - 22 * 3600 * 1000,
          },
        ];
        setPosts(seed);
        try { await AsyncStorage.setItem(FEED_KEY, JSON.stringify(seed)); } catch {}
      }
    } catch {}
  }, []);

  // ✅ ADDED: LOAD FEED THEO NGÀY (không xoá loader cũ — chỉ chạy thêm để override nếu có)
  const loadFeedDaily = useCallback(async () => {
    try {
      const s = await AsyncStorage.getItem(FEED_KEY_DAILY);
      if (s) {
        setPosts(JSON.parse(s));
        return;
      }
      const seed = generateDailySeed();
      setPosts(seed);
      try { await AsyncStorage.setItem(FEED_KEY_DAILY, JSON.stringify(seed)); } catch {}
    } catch {}
  }, []);

  const loadComments = useCallback(async () => {
    try {
      const s = await AsyncStorage.getItem(CMT_KEY);
      setComments(s ? JSON.parse(s) : {});
    } catch { setComments({}); }
  }, []);

  const saveFeed = useCallback(async (arr) => {
    setPosts(arr);
    try { await AsyncStorage.setItem(FEED_KEY, JSON.stringify(arr)); } catch {}
    try { await AsyncStorage.setItem(FEED_KEY_DAILY, JSON.stringify(arr)); } catch {} // ✅ ADDED
  }, []);

  const saveComments = useCallback(async (obj) => {
    setComments(obj);
    try { await AsyncStorage.setItem(CMT_KEY, JSON.stringify(obj)); } catch {}
  }, []);

  useEffect(() => { loadFeed(); loadComments(); }, [loadFeed, loadComments]);
  useEffect(() => { loadFeedDaily(); }, [loadFeedDaily]); // ✅ ADDED

  const toggleLike = (id) => {
    saveFeed(posts.map(p => {
      if (p.id !== id) return p;
      const liked = !p.liked;
      return { ...p, liked, likes: Math.max(0, p.likes + (liked ? 1 : -1)) };
    }));
  };

  const share = () => Alert.alert('✅', t('shareSuccess') || 'Đã chia sẻ!');

  const openComposer = () => { setComposeOpen(true); setComposeText(''); setComposeImg(null); };

  // ====== PICK IMAGE CŨ (GIỮ NGUYÊN) ======
  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: [ImagePicker.MediaType.Images],
      mediaTypes: ImagePicker.MediaTypeOptions ? ImagePicker.MediaTypeOptions.Images : (ImagePicker.MediaType?.Images || undefined),
      quality: 0.85,
    });
    if (!res.canceled && res.assets?.[0]?.uri) setComposeImg(res.assets[0].uri);
  };

  // ✅ ADDED: pick ảnh “an toàn” (fix mediaTypes), dùng ở header + nút mới trong composer
  const pickImageSafe = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions ? ImagePicker.MediaTypeOptions.Images : undefined,
      allowsMultipleSelection: false,
      quality: 0.9,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setComposeImg(res.assets[0].uri);
      setComposeOpen(true);
    }
  };

  // ✅ ADDED: chụp từ camera
  const pickImageCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchCameraAsync({
      quality: 0.9,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setComposeImg(res.assets[0].uri);
      setComposeOpen(true);
    }
  };

  const postNow = async () => {
    if (!composeText.trim() && !composeImg) {
      Alert.alert('⚠️', t('composeEmptyWarn') || 'Viết gì đó hoặc chọn ảnh nhé!');
      return;
    }
    const newPost = {
      id: String(Date.now()),
      author: meName,
      avatar: meAvatar,
      text: composeText.trim(),
      photo: composeImg || undefined,
      liked: false, likes: 0, comments: 0, shares: 0,
      at: Date.now(),
    };
    await saveFeed([newPost, ...posts]);

    // seed comment mẫu dưới post mới (cho có “người thật” rep)
    const botName = randName();
    const bot = {
      id: `cmt-${Date.now()}-bot`,
      author: botName,
      avatar: STOCK_AVATARS[botName],
      text: 'Tuyệt lắm! Cùng giữ phố sạch nhé 💚',
      at: Date.now() + 1500,
    };
    const nextCmt = { ...(comments || {}) };
    nextCmt[newPost.id] = [bot];
    await saveComments(nextCmt);

    setComposeOpen(false);
    setComposeText('');
    setComposeImg(null);
  };

  // DELETE: new — menu xoá bài viết của chính mình
  const onPostMenu = async (item) => {
    if (item?.author !== meName) {
      Alert.alert('ℹ️', t('notYourPost') || 'Bạn chỉ có thể xoá bài của chính mình.');
      return;
    }
    Alert.alert(
      t('confirm') || 'Xác nhận',
      t('deleteThisPost') || 'Bạn muốn xoá bài viết này?',
      [
        { text: t('cancel') || 'Huỷ', style: 'cancel' },
        {
          text: t('remove') || 'Xoá',
          style: 'destructive',
          onPress: async () => {
            const nextPosts = posts.filter(p => p.id !== item.id);
            await saveFeed(nextPosts);
            const nextCmts = { ...(comments || {}) };
            if (nextCmts[item.id]) { delete nextCmts[item.id]; }
            await saveComments(nextCmts);
          }
        }
      ]
    );
  };

  // mở modal bình luận
  const openCommentsModal = (post) => {
    setCmtTarget(post);
    setCmtText('');
    setCmtOpen(true);
  };

  const submitComment = async () => {
    if (!cmtTarget) return;
    if (!cmtText.trim()) return;

    const item = {
      id: `cmt-${Date.now()}`,
      author: meName,
      avatar: meAvatar,
      text: cmtText.trim(),
      at: Date.now(),
    };

    const arr = comments[cmtTarget.id] ? [...comments[cmtTarget.id]] : [];
    arr.unshift(item);

    // cập nhật số lượng bình luận trên feed
    const updated = posts.map(p => p.id === cmtTarget.id ? { ...p, comments: arr.length } : p);
    await saveFeed(updated);

    // lưu comments
    const next = { ...comments, [cmtTarget.id]: arr };
    await saveComments(next);
    setCmtText('');

    // auto reply của “người thật”
    setTimeout(async () => {
      const name = randName();
      const rep = {
        id: `cmt-${Date.now()}-rep`,
        author: name,
        avatar: STOCK_AVATARS[name],
        text: 'Hay quá, cảm ơn bạn đã chia sẻ! 🌱',
        at: Date.now(),
      };
      const nowArr = next[cmtTarget.id] ? [...next[cmtTarget.id]] : [];
      nowArr.unshift(rep);
      const merged = { ...next, [cmtTarget.id]: nowArr };
      await saveComments(merged);
      await saveFeed(posts.map(p => p.id === cmtTarget.id ? { ...p, comments: nowArr.length } : p));
    }, 1200);
  };

  // ✅ ADDED: pull-to-refresh
  const onRefresh = async () => {
    try {
      setRefreshing(true);
      const seed = generateDailySeed();
      await saveFeed(seed);
    } finally {
      setRefreshing(false);
    }
  };

  // ---------- UI ----------

  const renderHeader = () => (
    <LinearGradient
      colors={[colors.primary, '#10b981']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[styles.gHeader, { paddingTop: insets.top + 8 }]}
    >
      <View style={styles.gHeaderRow}>
        <View style={styles.gLeft}>
          <View style={styles.gBadge}>
            <Ionicons name="leaf-outline" size={14} color="#064e3b" />
            <Text style={styles.gBadgeTxt}>Eco</Text>
          </View>
          <Text style={styles.gTitle}>{t('community')}</Text>
          <Text style={styles.gSub}>Chia sẻ khoảnh khắc xanh cùng mọi người</Text>
        </View>

        {/* ✅ ADDED: nút Upload nhanh + Refresh */}
        <View style={{ flexDirection:'row', alignItems:'center' }}>
          <TouchableOpacity
            onPress={pickImageCamera}
            style={[styles.headerBtn,{ backgroundColor:'rgba(255,255,255,0.22)' }]}
            accessibilityRole="button" accessibilityLabel="camera-upload"
          >
            <Ionicons name="camera-outline" size={18} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={pickImageSafe}
            style={[styles.headerBtn,{ backgroundColor:'rgba(255,255,255,0.22)', marginLeft:8 }]}
            accessibilityRole="button" accessibilityLabel="library-upload"
          >
            <Ionicons name="image-outline" size={18} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onRefresh}
            style={[styles.headerBtn,{ backgroundColor:'rgba(255,255,255,0.22)', marginLeft:8 }]}
            accessibilityRole="button" accessibilityLabel="refresh"
          >
            <Ionicons name="refresh" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );

  const renderItem = ({ item }) => {
    // ✅ ADDED: fade-in cho ảnh
    if (!fadeMapRef.current[item.id]) fadeMapRef.current[item.id] = new Animated.Value(0);
    const fade = fadeMapRef.current[item.id];

    const cmtCount = comments?.[item.id]?.length ?? item.comments ?? 0;
    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {/* header */}
        <View style={{ flexDirection:'row', alignItems:'center' }}>
          <Image source={{ uri: item.avatar }} style={styles.avatar} />
          <View style={{ marginLeft: 10, flex:1 }}>
            <Text style={{ color: colors.text, fontWeight:'800' }}>{item.author}</Text>
            <Text style={{ color: '#9ca3af', fontSize: 12 }}>{relTime(item.at, t)}</Text>
          </View>
          {/* DELETE: new — nút mở menu xoá */}
          <TouchableOpacity
            onPress={() => onPostMenu(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="post-menu"
          >
            <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* text */}
        {item.text ? (
          <Text style={{ color: colors.text, marginTop: 10 }}>{item.text}</Text>
        ) : null}

        {/* photo */}
        {item.photo ? (
          <Animated.Image
            source={{ uri: item.photo }}
            style={[styles.photo, styles.photoAuto, { opacity: fade }]} // ✅ ADDED photoAuto + fade
            onLoad={() => Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }).start()}
            resizeMode="cover"
          />
        ) : null}

        {/* actions */}
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => toggleLike(item.id)} style={styles.actionBtn} accessibilityRole="button" accessibilityLabel="like">
            <Ionicons name={item.liked ? 'heart' : 'heart-outline'} size={20} color={item.liked ? '#ef4444' : colors.text} />
            <Text style={[styles.actionTxt, { color: colors.text }]}>{item.likes}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => openCommentsModal(item)} style={styles.actionBtn} accessibilityRole="button" accessibilityLabel="comment">
            <Ionicons name="chatbubble-outline" size={20} color={colors.text} />
            <Text style={[styles.actionTxt, { color: colors.text }]}>{cmtCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={share} style={styles.actionBtn} accessibilityRole="button" accessibilityLabel="share">
            <Ionicons name="share-social-outline" size={20} color={colors.text} />
            <Text style={[styles.actionTxt, { color: colors.text }]}>{item.shares}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['left','right']} style={{ flex:1, backgroundColor: colors.bg }}>
      {/* Header xanh gradient (đẹp + không đè tai thỏ) */}
      {renderHeader()}

      <FlatList
        data={posts}
        keyExtractor={(i)=>i.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 12, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshing={refreshing}              // ✅ ADDED
        onRefresh={onRefresh}               // ✅ ADDED
        removeClippedSubviews               // ✅ ADDED: mượt hơn
        initialNumToRender={5}              // ✅ ADDED
        windowSize={7}                      // ✅ ADDED
      />

      {/* FAB viết bài (giữ nguyên) */}
      <TouchableOpacity onPress={openComposer} activeOpacity={0.9} style={[styles.fab, { backgroundColor: '#22c55e', bottom: 20 + Math.max(insets.bottom, 8) }]} accessibilityRole="button" accessibilityLabel="compose">
        <Ionicons name="create-outline" size={22} color="#fff" />
      </TouchableOpacity>

      {/* Composer modal */}
      <Modal visible={composeOpen} transparent animationType="fade" onRequestClose={()=>setComposeOpen(false)}>
        <Pressable style={styles.backdrop} onPress={()=>setComposeOpen(false)} />
        <View style={styles.modalWrap}>
          <View style={[styles.modalCard, { backgroundColor: isDark ? '#111827' : '#fff', borderColor: isDark ? '#374151' : '#e5e7eb' }]}>
            <View style={{ flexDirection:'row', alignItems:'center' }}>
              <Image source={{ uri: meAvatar }} style={styles.avatar} />
              <Text style={{ marginLeft: 10, fontWeight:'800', color: colors.text }}>{meName}</Text>
            </View>

            <TextInput
              value={composeText}
              onChangeText={setComposeText}
              placeholder={t('composePlaceholder') || 'Bạn đang nghĩ gì?'}
              placeholderTextColor="#9ca3af"
              multiline
              style={[styles.input, { color: colors.text }]}
            />

            {composeImg ? <Image source={{ uri: composeImg }} style={[styles.photo, styles.photoAuto]} /> : null}

            <View style={{ flexDirection:'row', justifyContent:'space-between', marginTop: 10 }}>
              {/* Nhóm nút chọn ảnh */}
              <View style={{ flexDirection:'row' }}>
                {/* nút cũ (giữ nguyên gọi pickImage) */}
                <TouchableOpacity
                  onPress={pickImage}
                  style={[styles.smallBtn, { backgroundColor: isDark ? '#1f2937' : '#e5e7eb', marginRight: 8 }]}
                  accessibilityRole="button" accessibilityLabel="add-image-old"
                >
                  <Ionicons name="image-outline" size={18} color={colors.text} />
                  <Text style={{ marginLeft: 6, fontWeight:'700', color: colors.text }}>{t('choosePhoto') || 'Ảnh'}</Text>
                </TouchableOpacity>

                {/* ✅ ADDED: nút mới dùng pickImageSafe */}
                <TouchableOpacity
                  onPress={pickImageSafe}
                  style={[styles.smallBtn, { backgroundColor: isDark ? '#1f2937' : '#e5e7eb', marginRight: 8 }]}
                  accessibilityRole="button" accessibilityLabel="add-image-safe"
                >
                  <Ionicons name="images-outline" size={18} color={colors.text} />
                  <Text style={{ marginLeft: 6, fontWeight:'700', color: colors.text }}>Thư viện</Text>
                </TouchableOpacity>

                {/* ✅ ADDED: chụp từ camera */}
                <TouchableOpacity
                  onPress={pickImageCamera}
                  style={[styles.smallBtn, { backgroundColor: isDark ? '#1f2937' : '#e5e7eb' }]}
                  accessibilityRole="button" accessibilityLabel="add-image-camera"
                >
                  <Ionicons name="camera-outline" size={18} color={colors.text} />
                  <Text style={{ marginLeft: 6, fontWeight:'700', color: colors.text }}>Camera</Text>
                </TouchableOpacity>
              </View>

              {/* Nhóm nút hủy/đăng */}
              <View style={{ flexDirection:'row' }}>
                <TouchableOpacity onPress={()=>setComposeOpen(false)} style={[styles.smallBtn, { backgroundColor:'#9ca3af', marginRight: 8 }]} accessibilityRole="button" accessibilityLabel="cancel">
                  <Text style={{ color:'#fff', fontWeight:'800' }}>{t('cancel') || 'Huỷ'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={postNow} style={[styles.smallBtn, { backgroundColor:'#111' }]} accessibilityRole="button" accessibilityLabel="post">
                  <Text style={{ color:'#fff', fontWeight:'800' }}>{t('post') || 'Đăng'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal bình luận */}
      <Modal visible={cmtOpen} transparent animationType="fade" onRequestClose={() => setCmtOpen(false)}>
        <Pressable style={styles.backdrop} onPress={()=>setCmtOpen(false)} />
        <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} style={styles.cmtWrap}>
          <View style={[styles.cmtCard, { backgroundColor: isDark ? '#0b1220' : '#fff', borderColor: isDark ? '#263041' : '#e5e7eb' }]}>
            {/* header modal */}
            <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginBottom: 8 }}>
              <Text style={{ fontWeight:'900', fontSize:16, color: colors.text }}>Bình luận</Text>
              <TouchableOpacity onPress={()=>setCmtOpen(false)} style={{ padding: 6 }}>
                <Ionicons name="close" size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ paddingBottom: 8 }}>
              {(comments[cmtTarget?.id] || []).map(cm => (
                <View key={cm.id} style={{ flexDirection:'row', marginBottom: 10 }}>
                  <Image source={{ uri: cm.avatar }} style={{ width: 32, height: 32, borderRadius: 16, marginRight: 8 }} />
                  <View style={{ flex:1 }}>
                    <Text style={{ color: colors.text, fontWeight:'800' }}>{cm.author}</Text>
                    <Text style={{ color: colors.text, marginTop: 2 }}>{cm.text}</Text>
                    <Text style={{ color:'#9ca3af', fontSize: 12, marginTop: 2 }}>{relTime(cm.at, t)}</Text>
                  </View>
                </View>
              ))}
              {(comments[cmtTarget?.id] || []).length === 0 ? (
                <Text style={{ color:'#6b7280' }}>Hãy là người bình luận đầu tiên!</Text>
              ) : null}
            </ScrollView>

            {/* input */}
            <View style={{ flexDirection:'row', alignItems:'center', marginTop: 8 }}>
              <Image source={{ uri: meAvatar }} style={{ width: 32, height: 32, borderRadius: 16, marginRight: 8 }} />
              <TextInput
                value={cmtText}
                onChangeText={setCmtText}
                placeholder="Viết bình luận…"
                placeholderTextColor="#9ca3af"
                style={[styles.cmtInput, { color: colors.text, borderColor: isDark ? '#263041' : '#e5e7eb' }]}
              />
              <TouchableOpacity onPress={submitComment} style={[styles.sendBtn, { backgroundColor: '#111' }]}>
                <Ionicons name="send" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Header gradient “màu mè”
  gHeader: {
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingBottom: 14,
    marginBottom: 6,
    overflow: 'hidden'
  },
  gHeaderRow: { paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gLeft: { flex: 1, paddingRight: 8 },
  gBadge: { flexDirection:'row', alignItems:'center', alignSelf:'flex-start', backgroundColor:'#a7f3d0', paddingHorizontal:8, paddingVertical:4, borderRadius:999 },
  gBadgeTxt: { marginLeft:6, fontWeight:'800', color:'#064e3b', fontSize:12 },
  gTitle: { color:'#fff', fontWeight:'900', fontSize:20, marginTop:8 },
  gSub: { color:'#e6fffa', marginTop:4, fontWeight:'600' },
  gRightBlob: {
    width: 72, height: 72, borderRadius: 36, backgroundColor:'rgba(255,255,255,0.25)',
    transform:[{ translateY: 8 }], opacity: 0.6
  },
  headerBtn:{ width:36, height:36, borderRadius:18, alignItems:'center', justifyContent:'center' }, // ✅ ADDED

  header:{ paddingHorizontal:16, paddingBottom:12, borderBottomLeftRadius:16, borderBottomRightRadius:16 },
  headerTitle:{ color:'#fff', fontWeight:'900', fontSize:18 },

  card:{ borderRadius:14, padding:12, borderWidth:1 },
  avatar:{ width:36, height:36, borderRadius:18, backgroundColor:'#e5e7eb' },
  photo:{ width:'100%', height:240, borderRadius:12, marginTop:10, backgroundColor:'#e5e7eb' },
  photoAuto:{}, // ✅ ADDED: giữ nguyên height hiện có, không thay đổi layout
  actions:{ flexDirection:'row', justifyContent:'space-around', marginTop:8 },
  actionBtn:{ flexDirection:'row', alignItems:'center', paddingVertical:6, paddingHorizontal:10, borderRadius:10 },
  actionTxt:{ marginLeft:6, fontWeight:'700' },

  fab:{ position:'absolute', right:16, width:54, height:54, borderRadius:27, alignItems:'center', justifyContent:'center', shadowColor:'#000', shadowOpacity:0.25, shadowRadius:10, shadowOffset:{width:0,height:6}, elevation:8 },

  backdrop:{ position:'absolute', top:0,left:0,right:0,bottom:0, backgroundColor:'rgba(0,0,0,0.25)' },
  modalWrap:{ position:'absolute', top:0,left:0,right:0,bottom:0, alignItems:'center', justifyContent:'center', padding:16 },
  modalCard:{ width:'94%', maxWidth:520, borderRadius:14, borderWidth:1, padding:12 },
  input:{ marginTop:8, minHeight:80, textAlignVertical:'top', fontWeight:'600' },

  // comments modal
  cmtWrap:{ position:'absolute', left:0, right:0, top:0, bottom:0, alignItems:'center', justifyContent:'center', padding:16 },
  cmtCard:{ width:'96%', maxWidth:560, borderWidth:1, borderRadius:14, padding:12 },
  cmtInput:{ flex:1, borderWidth:1, borderRadius:10, paddingHorizontal:12, paddingVertical:8, marginRight:8 },
  sendBtn:{ width:40, height:40, borderRadius:10, alignItems:'center', justifyContent:'center' },
});
