// src/screens/ChatScreen.js
import React, { useRef, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, Platform,
  Image, ActivityIndicator, KeyboardAvoidingView, Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme';
import { useT } from '../i18n';
import { useUser } from '../context/UserContext';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';

const RANDOM_IMAGES = [
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&q=80',
  'https://images.unsplash.com/photo-1465146633011-14f8e0781093?w=1200&q=80',
  'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=1200&q=80',
  'https://images.unsplash.com/photo-1508711043262-0bdc6a1002b1?w=1200&q=80',
  'https://images.unsplash.com/photo-1528821154947-1aa3d1bb6e45?w=1200&q=80',
  'https://images.unsplash.com/photo-1493815793585-ae6e3c7a2e43?w=1200&q=80',
];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// --- Read API key robustly ---
function getGeminiKey() {
  const ex = Constants?.expoConfig?.extra || Constants?.manifest?.extra || {};
  return ex.GEMINI_API_KEY || ex.geminiApiKey || ex.geminiAPIkey || '';
}

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

async function askGemini(prompt) {
  const key = getGeminiKey();
  if (!key) throw new Error('Thiếu GEMINI_API_KEY trong app.json -> expo.extra.GEMINI_API_KEY');

  const res = await fetch(`${GEMINI_URL}?key=${key}`, {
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

export default function ChatScreen({ route }) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const t = useT();
  const { user } = useUser();
  const listRef = useRef(null);

  const contactId = route?.params?.id || 'assistant';
  const contactName = route?.params?.name || 'Green Bot';
  const lang = user?.lang || 'vi';

  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);

  // Voice record
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const scrollToBottom = () => {
    listRef.current?.scrollToOffset?.({ offset: 1e9, animated: true });
  };

  // Lưu preview tin nhắn cho màn MessagesList
  const saveLastMessage = async (preview) => {
    try { await AsyncStorage.setItem(`lastMsg:${contactId}`, String(preview).slice(0, 160)); } catch {}
  };

  const buildPrompt = (userInput) => {
    const localeTip = {
      en: `You are ${contactName}, a friendly recycling assistant. Reply concisely in English.`,
      vi: `Bạn là ${contactName}, một trợ lý thân thiện về tái chế. Trả lời ngắn gọn bằng tiếng Việt.`,
      ja: `あなたは${contactName}、リサイクルに詳しいフレンドリーなアシスタントです。日本語で簡潔に返答してください。`,
      ko: `${contactName}라는 친근한 재활용 도우미입니다. 한국어로 간결하게 답하세요.`,
      zh: `你是${contactName}，一位友好的回收助手。请用中文简洁回答。`,
    }[lang] || `Bạn là ${contactName}, một trợ lý thân thiện về tái chế. Trả lời ngắn gọn.`;

    const points = user?.points || 0;

    return `${localeTip}
User points: ${points}
User said: "${userInput}"

If the user asks for an image/photo, just say: "[[IMAGE]]" (exact token).
Otherwise, reply helpfully in one or two sentences.`;
  };

  const aiReply = async (userInputFallback) => {
    try {
      setTyping(true);
      const reply = await askGemini(buildPrompt(userInputFallback));
      if (reply.includes('[[IMAGE]]')) {
        const botMsg = { id: `b-${Date.now()}`, from: 'bot', imageUri: pick(RANDOM_IMAGES) };
        setMsgs((old) => [...old, botMsg]);
        saveLastMessage('[Photo]');
      } else {
        const botMsg = { id: `b-${Date.now()}`, from: 'bot', text: reply };
        setMsgs((old) => [...old, botMsg]);
        saveLastMessage(reply);
      }
    } catch (e) {
      console.warn(e);
      Alert.alert('AI error', String(e?.message || e));
    } finally {
      setTyping(false);
      setTimeout(scrollToBottom, 10);
    }
  };

  const send = async () => {
    const value = text.trim();
    if (!value) return;
    const myMsg = { id: String(Date.now()), from: 'me', text: value };
    setMsgs((old) => [...old, myMsg]);
    setText('');
    saveLastMessage(value);
    setTimeout(scrollToBottom, 10);
    await aiReply(value);
  };

  // ==== Gửi ảnh ====
  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Quyền ảnh', 'Bạn cần cấp quyền thư viện ảnh để gửi hình.');
      return;
    }
    const mediaType = ImagePicker?.MediaType?.Images ?? ImagePicker?.MediaTypeOptions?.Images;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: mediaType,
      quality: 0.85,
      allowsMultipleSelection: false,
    });
    if (res.canceled) return;
    const uri = res.assets?.[0]?.uri;
    if (!uri) return;

    const myMsg = { id: String(Date.now()), from: 'me', imageUri: uri };
    setMsgs((old) => [...old, myMsg]);
    saveLastMessage('[Image]');
    setTimeout(scrollToBottom, 10);
    await aiReply('I just sent you an image.');
  };

  // ==== Ghi âm / gửi voice (expo-av) ====
  const toggleRecord = async () => {
    if (isRecording) {
      // stop
      try { await recording.stopAndUnloadAsync(); } catch {}
      const uri = recording?.getURI?.();
      setIsRecording(false);
      setRecording(null);
      if (uri) {
        const myMsg = { id: String(Date.now()), from: 'me', audioUri: uri };
        setMsgs((old) => [...old, myMsg]);
        saveLastMessage('[Voice]');
        setTimeout(scrollToBottom, 10);
        await aiReply('I just sent you a voice message.');
      }
      return;
    }

    // start
    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Quyền micro', 'Bạn cần cấp quyền micro để ghi âm.');
      return;
    }
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    });
    const rec = new Audio.Recording();
    try {
      await rec.prepareToRecordAsync(Audio.RECORDING_OPTIONS_PRESET_HIGH_QUALITY);
      await rec.startAsync();
      setRecording(rec);
      setIsRecording(true);
    } catch (e) {
      console.warn(e);
      Alert.alert('Record error', String(e?.message || e));
    }
  };

  const playAudio = async (uri) => {
    try {
      const { sound } = await Audio.Sound.createAsync({ uri });
      await sound.playAsync();
      sound.setOnPlaybackStatusUpdate((s) => {
        if (s.isLoaded && s.didJustFinish) sound.unloadAsync();
      });
    } catch (e) {
      console.warn(e);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: colors.bg }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 12 }}>
        {/* Khung hội thoại */}
        <FlatList
          ref={listRef}
          data={msgs}
          keyExtractor={(m) => m.id}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 8 }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const mine = item.from === 'me';
            const bubbleBg = mine ? '#111' : (isDark ? '#1f2937' : '#e5e7eb');
            const textColor = mine ? '#fff' : (isDark ? '#e5e7eb' : '#111');
            return (
              <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginVertical: 4 }}>
                <View style={[styles.bubble, { backgroundColor: bubbleBg }]}>
                  {item.imageUri ? (
                    <Image source={{ uri: item.imageUri }} style={styles.imageMsg} />
                  ) : item.audioUri ? (
                    <TouchableOpacity
                      onPress={() => playAudio(item.audioUri)}
                      style={{ flexDirection:'row', alignItems:'center' }}
                    >
                      <Ionicons name="play-circle" size={22} color={textColor} />
                      <Text style={{ color: textColor, marginLeft: 8, fontWeight:'700' }}>
                        Voice message
                      </Text>
                    </TouchableOpacity>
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

        {/* Ô nhập + nút ảnh + voice + gửi */}
        <View
          style={[
            styles.inputRow,
            {
              borderColor: isDark ? '#374151' : '#d1d5db',
              backgroundColor: colors.card,
              paddingBottom: Platform.OS === 'ios' ? 10 : 8,
              marginBottom: Math.max(insets.bottom - 6, 0)
            }
          ]}
        >
          {/* Nút gửi ảnh */}
          <TouchableOpacity onPress={pickImage} style={[styles.toolBtn, { backgroundColor: isDark ? '#111827' : '#eef2f7' }]}>
            <Ionicons name="image-outline" size={20} color={isDark ? '#e5e7eb' : '#111'} />
          </TouchableOpacity>

          {/* Nút voice: đỏ khi đang ghi */}
          <TouchableOpacity
            onPress={toggleRecord}
            style={[
              styles.toolBtn,
              { backgroundColor: isRecording ? '#ef4444' : (isDark ? '#111827' : '#eef2f7') }
            ]}
          >
            <Ionicons name={isRecording ? 'mic' : 'mic-outline'} size={20} color={isRecording ? '#fff' : (isDark ? '#e5e7eb' : '#111')} />
          </TouchableOpacity>

          {/* Ô nhập */}
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t('enterMessage')}
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: isDark ? '#e5e7eb' : '#111' }]}
            onFocus={() => setTimeout(scrollToBottom, 50)}
            onSubmitEditing={send}
            returnKeyType="send"
            autoCapitalize="sentences"
          />

          {/* Gửi */}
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
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    gap: 8
  },
  toolBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center'
  },
  input: { flex: 1, fontWeight: '600', paddingVertical: Platform.select({ ios: 8, android: 6 }) },
  sendBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 }
});
