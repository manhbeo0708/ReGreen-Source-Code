import React, { useMemo, useRef, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, Platform,
  Image, ActivityIndicator, KeyboardAvoidingView
} from 'react-native';
import { useAppTheme } from '../theme';
import { useT } from '../i18n';
import { useUser } from '../context/UserContext';

const CONTACTS = [
  { id: 'thao',  name: 'Thảo',  color: '#22c55e' },
  { id: 'tu',    name: 'Tú',    color: '#06b6d4' },
  { id: 'tung',  name: 'Tùng',  color: '#f59e0b' },
  { id: 'thang', name: 'Thắng', color: '#a855f7' },
  { id: 'nam',   name: 'Nam',   color: '#ef4444' },
];

const RANDOM_IMAGES = [
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80',
  'https://images.unsplash.com/photo-1465146633011-14f8e0781093?w=1200&q=80',
  'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=1200&q=80',
  'https://images.unsplash.com/photo-1508711043262-0bdc6a1002b1?w=1200&q=80',
  'https://images.unsplash.com/photo-1528821154947-1aa3d1bb6e45?w=1200&q=80',
  'https://images.unsplash.com/photo-1493815793585-ae6e3c7a2e43?w=1200&q=80',
];

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export default function TipsScreen() {
  const { colors, isDark } = useAppTheme();
  const t = useT();
  const { user } = useUser();
  const lang = user?.lang || 'vi';

  const [active, setActive] = useState(CONTACTS[0].id);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef(null);

  // Khởi tạo threads: mỗi người có 1 lời chào ban đầu
  const initialThreads = useMemo(() => {
    const hi = (name) => {
      switch (lang) {
        case 'en': return `Hi, I’m ${name}! 🌱 How can I help?`;
        case 'ja': return `こんにちは、${name}です！🌱 どうされましたか？`;
        case 'ko': return `안녕하세요, ${name}입니다! 🌱 무엇을 도와드릴까요?`;
        case 'zh': return `你好，我是${name}！🌱 我能帮你做什么？`;
        default:   return `Xin chào, mình là ${name}! 🌱 Mình giúp gì được cho bạn?`;
      }
    };
    const base = {};
    CONTACTS.forEach(c => {
      base[c.id] = [{ id: `greet-${c.id}`, from: 'bot', text: hi(c.name) }];
    });
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const [threads, setThreads] = useState(initialThreads);
  const msgs = threads[active] || [];
  const activeContact = CONTACTS.find(c => c.id === active);

  const aiReplyFor = (input, contactName) => {
    const msg = input.toLowerCase().trim();

    // Gợi ý ảnh -> trả ảnh
    if (/(ảnh|image|hình|photo|pic)/.test(msg)) {
      return { imageUri: pick(RANDOM_IMAGES) };
    }

    // Điểm
    if (/(điểm|points|point|score)/.test(msg)) {
      const pts = user?.points || 0;
      if (lang === 'en') return { text: `You currently have ${pts} points. Keep going! 💪` };
      if (lang === 'ja') return { text: `現在のポイントは ${pts} です。引き続き頑張りましょう！💪` };
      if (lang === 'ko') return { text: `현재 포인트는 ${pts}점이에요. 계속 달려봐요! 💪` };
      if (lang === 'zh') return { text: `你目前有 ${pts} 分。继续加油！💪` };
      return { text: `Bạn đang có ${pts} điểm. Tiếp tục nhé! 💪` };
    }

    // QR / quét
    if (/(qr|mã|scan|quét)/.test(msg)) {
      if (lang === 'en') return { text: `Open “Challenges” → “Scan to earn”, then point the camera at any code.` };
      if (lang === 'ja') return { text: `「チャレンジ」→「スキャンで報酬」からカメラでコードを読み取ってください。` };
      if (lang === 'ko') return { text: `“도전 과제” → “스캔하여 보상”에서 카메라로 코드를 비추면 돼요.` };
      if (lang === 'zh') return { text: `打开“挑战”→“扫码领奖励”，然后用相机对准任意码即可。` };
      return { text: `Vào “Thử thách” → “Quét để nhận thưởng”, rồi đưa camera vào bất kỳ mã nào nhé.` };
    }

    // Cửa hàng
    if (/(cửa hàng|store|đổi|redeem|voucher|thẻ|nạp)/.test(msg)) {
      if (lang === 'en') return { text: `Go to Store to redeem electricity/water discounts or mobile top-up cards.` };
      if (lang === 'ja') return { text: `ストアで電気・水道割引や携帯チャージを交換できますよ。` };
      if (lang === 'ko') return { text: `스토어에서 전기/수도 할인권이나 모바일 충전권으로 교환할 수 있어요.` };
      if (lang === 'zh') return { text: `前往商店可兑换电/水费折扣或手机充值卡。` };
      return { text: `Vào Cửa hàng để đổi voucher giảm tiền điện/nước hoặc thẻ nạp điện thoại nha.` };
    }

    // Chào
    if (/(chào|hello|hi|xin chào|hey|yo|alo)/.test(msg)) {
      if (lang === 'en') return { text: `Hello! ${contactName} here 👋` };
      if (lang === 'ja') return { text: `こんにちは！${contactName}です 👋` };
      if (lang === 'ko') return { text: `안녕하세요! ${contactName}입니다 👋` };
      if (lang === 'zh') return { text: `你好！我是${contactName} 👋` };
      return { text: `Chào bạn! ${contactName} đây 👋` };
    }

    // Ngẫu nhiên gửi ảnh 20%
    if (Math.random() < 0.2) return { imageUri: pick(RANDOM_IMAGES) };

    // Fallback thân thiện
    switch (lang) {
      case 'en': return { text: `Got it! "${input}" — want an image or more details?` };
      case 'ja': return { text: `了解！「${input}」— 画像か詳細が必要ですか？` };
      case 'ko': return { text: `알겠어요! “${input}” — 이미지나 추가 설명이 필요할까요?` };
      case 'zh': return { text: `收到！“${input}”——需要图片或更多说明吗？` };
      default:   return { text: `Mình nhận được: “${input}”. Bạn muốn mình gửi ảnh hay giải thích thêm không?` };
    }
  };

  const scrollToBottom = () => {
    // FlatList không có scrollToEnd chuẩn, dùng offset lớn để “kéo” xuống dưới
    listRef.current?.scrollToOffset?.({ offset: 1e9, animated: true });
  };

  const send = () => {
    if (!text.trim()) return;
    const myMsg = { id: String(Date.now()), from: 'me', text: text.trim() };
    setThreads((old) => ({
      ...old,
      [active]: [ ...(old[active] || []), myMsg ],
    }));
    setText('');
    setTimeout(scrollToBottom, 10);

    // giả lập “đang nhập…”
    setTyping(true);
    const delay = rand(500, 1200);
    setTimeout(() => {
      const c = CONTACTS.find(x => x.id === active);
      const payload = aiReplyFor(myMsg.text, c?.name || '');
      const botMsg = { id: `b-${Date.now()}`, from: 'bot', ...payload };
      setThreads((old) => ({
        ...old,
        [active]: [ ...(old[active] || []), botMsg ],
      }));
      setTyping(false);
      setTimeout(scrollToBottom, 10);
    }, delay);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: 12 }}>
        {/* Hàng user (chọn hội thoại) */}
        <FlatList
          data={CONTACTS}
          horizontal
          keyExtractor={(u)=>u.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 6 }}
          renderItem={({item}) => {
            const on = item.id === active;
            return (
              <TouchableOpacity
                onPress={()=>setActive(item.id)}
                style={[
                  styles.userChip,
                  {
                    borderColor: on ? colors.primary : (isDark ? '#374151' : '#d1d5db'),
                    backgroundColor: on ? colors.primary : 'transparent'
                  }
                ]}
              >
                <View style={[styles.avatar, { backgroundColor: item.color }]}>
                  <Text style={{ color:'#fff', fontWeight:'900' }}>{item.name[0]}</Text>
                </View>
                <Text style={{ color: on ? '#fff' : (isDark ? '#e5e7eb' : '#111'), fontWeight:'800' }}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          }}
        />

        {/* Khung tin nhắn */}
        <FlatList
          ref={listRef}
          data={msgs}
          keyExtractor={(m)=>m.id}
          style={{ flex:1, marginTop: 8 }}
          contentContainerStyle={{ paddingBottom: 8 }}
          renderItem={({item}) => {
            const mine = item.from === 'me';
            const bubbleBg = mine ? '#111' : (isDark ? '#1f2937' : '#e5e7eb');
            const textColor = mine ? '#fff' : (isDark ? '#e5e7eb' : '#111');
            return (
              <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginVertical: 4 }}>
                <View style={[styles.bubble, { backgroundColor: bubbleBg }]}>
                  {item.imageUri ? (
                    <Image source={{ uri: item.imageUri }} style={styles.imageMsg} />
                  ) : (
                    <Text style={{ color: textColor }}>{item.text}</Text>
                  )}
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            typing ? (
              <View style={{ alignItems: 'flex-start', paddingTop: 6 }}>
                <View style={[styles.bubble, { backgroundColor: isDark ? '#1f2937' : '#e5e7eb', flexDirection:'row', alignItems:'center' }]}>
                  <ActivityIndicator size="small" color={isDark ? '#e5e7eb' : '#111'} />
                  <Text style={{ marginLeft: 8, color: isDark ? '#e5e7eb' : '#111', fontWeight:'600' }}>
                    {lang === 'en' ? 'Typing…' : lang === 'ja' ? '入力中…' : lang === 'ko' ? '입력 중…' : lang === 'zh' ? '正在输入…' : 'Đang nhập…'}
                  </Text>
                </View>
              </View>
            ) : null
          }
          onContentSizeChange={scrollToBottom}
        />

        {/* Ô nhập tin nhắn */}
        <View style={[
          styles.inputRow,
          { borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card }
        ]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t('enterMessage')}
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <TouchableOpacity onPress={send} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color:'#fff', fontWeight:'900' }}>{t('send')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  userChip:{
    flexDirection:'row', alignItems:'center',
    borderWidth:1, borderRadius:999, paddingHorizontal:12, paddingVertical:8, marginRight:8
  },
  avatar:{ width:24, height:24, borderRadius:12, alignItems:'center', justifyContent:'center', marginRight:8 },
  bubble:{ maxWidth:'78%', paddingHorizontal:12, paddingVertical:8, borderRadius:14 },
  imageMsg:{ width:220, height:220, borderRadius:12, backgroundColor:'#e5e7eb' },
  inputRow:{
    flexDirection:'row', alignItems:'center', borderWidth:1, borderRadius:12,
    paddingHorizontal:10, paddingVertical: Platform.select({ios:10, android:8})
  },
  input:{ flex:1, marginRight:8, fontWeight:'600' },
  sendBtn:{ paddingHorizontal:14, paddingVertical:10, borderRadius:10 },
});

