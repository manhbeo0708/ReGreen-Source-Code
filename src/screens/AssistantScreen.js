// src/screens/AssistantScreen.js
import React, { useRef, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, Platform,
  Image, ActivityIndicator, KeyboardAvoidingView, Alert
} from 'react-native';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAppTheme } from '../theme';
import { useT } from '../i18n';
import { useUser } from '../context/UserContext';

const GEMINI_KEY =
  Constants.expoConfig?.extra?.GEMINI_API_KEY ||
  Constants.manifest?.extra?.GEMINI_API_KEY;

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

async function askGemini(prompt) {
  if (!GEMINI_KEY) throw new Error('Thiếu GEMINI_API_KEY trong app.json -> expo.extra.GEMINI_API_KEY');

  const res = await fetch(`${GEMINI_URL}?key=${GEMINI_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}: ${text}`);
  }

  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const text = parts.map(p => p.text).filter(Boolean).join('\n').trim();
  return text || '…';
}

export default function AssistantScreen() {
  const { colors, isDark } = useAppTheme();
  const t = useT();
  const { user } = useUser();
  const lang = user?.lang || 'vi';

  const [msgs, setMsgs] = useState([
    { id: 'hi', from: 'bot', text: t('assistant_hi') || 'Xin chào! Mình là Trợ lý ảo 🌿' }
  ]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef(null);

  const scrollToBottom = () => {
    listRef.current?.scrollToOffset?.({ offset: 1e9, animated: true });
  };

  const buildPrompt = (userInput) => {
    const persona = {
      en: `You are a helpful eco assistant. Be concise and friendly in English.`,
      vi: `Bạn là trợ lý ảo thân thiện về môi trường. Trả lời ngắn gọn, tự nhiên bằng tiếng Việt.`,
      ja: `あなたはフレンドリーなエコ・アシスタントです。日本語で簡潔に回答してください。`,
      ko: `당신은 친절한 친환경 비서입니다. 한국어로 간결하게 답하세요.`,
      zh: `你是一位友好的环保助手。请用中文简洁回答。`,
    }[lang] || `Bạn là trợ lý ảo thân thiện về môi trường. Trả lời ngắn gọn.`;

    const pts = user?.points || 0;
    return `${persona}
User points: ${pts}
User said: "${userInput}"
If the user asks for a photo/image, just reply with the exact token [[IMAGE]]. Otherwise reply in one or two sentences.`;
  };

  const onPickImage = async () => {
    try {
      const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!granted) return Alert.alert('Permission', 'Cần quyền Thư viện ảnh');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
      if (result.canceled) return;
      const uri = result.assets?.[0]?.uri;
      if (!uri) return;

      setMsgs(old => [...old, { id: String(Date.now()), from: 'me', imageUri: uri }]);
      setTimeout(scrollToBottom, 10);

      setTyping(true);
      const reply = await askGemini(buildPrompt('[User sent an image]'));
      setMsgs(old => [...old, { id: `b-${Date.now()}`, from: 'bot', text: reply }]);
    } catch (e) {
      Alert.alert('Image error', String(e?.message || e));
    } finally {
      setTyping(false);
      setTimeout(scrollToBottom, 10);
    }
  };

  const send = async () => {
    const value = text.trim();
    if (!value) return;

    const myMsg = { id: String(Date.now()), from: 'me', text: value };
    setMsgs(old => [...old, myMsg]);
    setText('');
    setTimeout(scrollToBottom, 10);

    try {
      setTyping(true);
      const reply = await askGemini(buildPrompt(value));
      if (reply.includes('[[IMAGE]]')) {
        setMsgs(old => [...old, { id: `b-${Date.now()}`, from: 'bot', text: t('assistant_image_ack') || 'Đã gửi ảnh (giả lập).' }]);
      } else {
        setMsgs(old => [...old, { id: `b-${Date.now()}`, from: 'bot', text: reply }]);
      }
    } catch (e) {
      Alert.alert('AI error', String(e?.message || e));
    } finally {
      setTyping(false);
      setTimeout(scrollToBottom, 10);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1, padding: 12 }}>
        <FlatList
          ref={listRef}
          data={msgs}
          keyExtractor={(m) => m.id}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 8 }}
          renderItem={({ item }) => {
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
                <View style={[styles.bubble, { backgroundColor: isDark ? '#1f2937' : '#e5e7eb', flexDirection: 'row', alignItems: 'center' }]}>
                  <ActivityIndicator size="small" color={isDark ? '#e5e7eb' : '#111'} />
                  <Text style={{ marginLeft: 8, color: isDark ? '#e5e7eb' : '#111', fontWeight: '600' }}>
                    {lang === 'en' ? 'Typing…' : lang === 'ja' ? '入力中…' : lang === 'ko' ? '입력 중…' : lang === 'zh' ? '正在输入…' : 'Đang nhập…'}
                  </Text>
                </View>
              </View>
            ) : null
          }
          onContentSizeChange={scrollToBottom}
        />

        <View style={[styles.inputRow, { borderColor: isDark ? '#374151' : '#d1d5db', backgroundColor: colors.card }]}>
          <TouchableOpacity onPress={onPickImage} style={styles.iconBtn}>
            <Ionicons name="image-outline" size={22} color={isDark ? '#e5e7eb' : '#111'} />
          </TouchableOpacity>

          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t('assistant_placeholder') || 'Nhập câu hỏi cho Trợ lý ảo…'}
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            onSubmitEditing={send}
            returnKeyType="send"
          />

          <TouchableOpacity onPress={send} style={[styles.sendBtn, { backgroundColor: colors.primary }]}>
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '78%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  imageMsg: { width: 220, height: 220, borderRadius: 12, backgroundColor: '#e5e7eb' },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12,
    paddingHorizontal: 8, paddingVertical: Platform.select({ ios: 8, android: 6 })
  },
  iconBtn: { padding: 8, marginRight: 2 },
  input: { flex: 1, marginHorizontal: 6, fontWeight: '600', paddingVertical: 6 },
  sendBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
});
