// src/screens/ClassificationScreen.js
import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import Constants from 'expo-constants';
import { useAppTheme } from '../theme';
import { useT } from '../i18n';
import { useUser } from '../context/UserContext';

// --- Lấy API key “robust”: chấp nhận nhiều kiểu đặt tên ---
function getGeminiKey() {
  const ex = Constants?.expoConfig?.extra || Constants?.manifest?.extra || {};
  return ex.GEMINI_API_KEY || ex.geminiApiKey || ex.geminiAPIkey || '';
}

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

// ---- helper: đọc file -> base64 an toàn trên iOS/Android/Web (Expo) ----
async function uriToBase64(uri) {
  // Expo FileSystem là cách ổn định nhất trên native
  try {
    const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
    return b64;
  } catch (e) {
    // fallback tối thiểu (hiếm khi cần)
    const res = await fetch(uri);
    const blob = await res.blob();
    const arrBuf = await blob.arrayBuffer();
    // RN không có btoa mặc định; nhưng FileSystem ở trên đã handle. Giữ fallback để phòng hờ web.
    // Ở đây trả rỗng nếu thất bại.
    return '';
  }
}

// Cố gắng trích JSON nếu model lỡ trả kèm lời
function extractJson(text) {
  if (!text) return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  const slice = text.slice(start, end + 1);
  try { return JSON.parse(slice); } catch { return null; }
}

async function classifyWithGemini(imageUri, locale = 'vi') {
  const GEMINI_KEY = getGeminiKey();
  if (!GEMINI_KEY) {
    throw new Error('Missing Gemini API key. Hãy thêm vào app.json -> expo.extra.GEMINI_API_KEY (hoặc geminiApiKey / geminiAPIkey).');
  }

  const b64 = await uriToBase64(imageUri);

  const systemPrompt = {
    vi: 'Hãy xác định vật liệu rác tái chế (nhựa/kim loại/giấy/thủy tinh/hữu cơ/khác). Trả về JSON duy nhất: {"material":"...","confidence":0..1} và CHỈ JSON.',
    en: 'Detect recyclable material (plastic/metal/paper/glass/organic/other). Return ONLY JSON: {"material":"...","confidence":0..1}',
    ja: 'リサイクル材質（プラ/金属/紙/ガラス/有機/その他）を判定。JSONのみ: {"material":"...","confidence":0..1} を返す。',
    ko: '재활용 소재(플라스틱/금속/종이/유리/유기물/기타) 판별. JSON만 반환: {"material":"...","confidence":0..1}',
    zh: '识别可回收材质（塑料/金属/纸/玻璃/有机/其他）。仅返回 JSON：{"material":"...","confidence":0..1}',
  }[locale] || 'Detect recyclable material. Return ONLY JSON: {"material":"...","confidence":0..1}';

  // đoán MIME (mặc định jpeg)
  const lower = (imageUri || '').toLowerCase();
  const mime = lower.endsWith('.png') ? 'image/png' : 'image/jpeg';

  const body = {
    contents: [{
      role: 'user',
      parts: [
        { text: systemPrompt },
        { inline_data: { mime_type: mime, data: b64 } }
      ]
    }]
  };

  const resp = await fetch(`${GEMINI_URL}?key=${GEMINI_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const txt = await resp.text().catch(()=> '');
    throw new Error(`Gemini ${resp.status}: ${txt}`);
  }

  const json = await resp.json();
  const fullText = (json?.candidates?.[0]?.content?.parts || [])
    .map(p => p.text)
    .filter(Boolean)
    .join('\n');

  const parsed = extractJson(fullText);
  if (parsed) {
    return {
      material: String(parsed.material || 'other'),
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence ?? 0))),
    };
  }
  // fallback an toàn
  return { material: 'other', confidence: 0 };
}

export default function ClassificationScreen(){
  const { colors, isDark } = useAppTheme();
  const t = useT();
  const { user } = useUser();
  const [uri, setUri] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Vì expo-image-picker cũ cảnh báo: dùng MediaType mới, fallback sang MediaTypeOptions nếu cần
  const mediaImages = ImagePicker?.MediaType?.Images ?? ImagePicker?.MediaTypeOptions?.Images;

  const askLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission', t('grantCamera') || 'Cần quyền để truy cập thư viện.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: mediaImages,
      quality: 0.85,
      allowsEditing: false,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setUri(res.assets[0].uri);
      setResult(null);
    }
  };

  const askCamera = async () => {
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    if (cam.status !== 'granted') {
      Alert.alert('Permission', t('grantCamera') || 'Cần quyền camera.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: mediaImages,
      quality: 0.85,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setUri(res.assets[0].uri);
      setResult(null);
    }
  };

  const analyze = async () => {
    if (!uri) return;
    try {
      setLoading(true);
      const locale = user?.lang || 'vi';
      const out = await classifyWithGemini(uri, locale);
      setResult(out);
    } catch (e) {
      Alert.alert('AI error', String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, padding:16 }}>
      <View style={{ flexDirection:'row', gap:10 }}>
        <TouchableOpacity onPress={askLibrary} style={[styles.btn, { backgroundColor: colors.primary }]}>
          <Text style={styles.btnText}>{t('pickImage') || 'Chọn ảnh'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={askCamera} style={[styles.btn, { backgroundColor: '#111' }]}>
          <Text style={styles.btnText}>{t('takePhoto') || 'Chụp ảnh'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={analyze}
          disabled={!uri || loading}
          style={[styles.btn, { backgroundColor: (!uri || loading) ? '#9ca3af' : colors.primary }]}
        >
          <Text style={styles.btnText}>
            {loading ? (t('analyzing') || 'Đang phân tích…') : (t('analyze') || 'Phân tích')}
          </Text>
        </TouchableOpacity>
      </View>

      {uri ? (
        <Image source={{ uri }} style={{ width:'100%', height:220, marginTop:12, borderRadius:12 }} />
      ) : (
        <Text style={{ marginTop:12, color:'#6b7280' }}>{t('viewDetails')}</Text>
      )}

      {loading ? <ActivityIndicator style={{ marginTop:12 }} color={isDark ? '#e5e7eb' : '#111'} /> : null}

      {result ? (
        <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <Text style={{ fontWeight:'900', color: colors.text }}>
            {t('result') || 'Kết quả'}: {result.material}
          </Text>
          <Text style={{ marginTop:6, color:'#6b7280' }}>
            {t('confidence') || 'Độ tin cậy'}: {(result.confidence * 100).toFixed(1)}%
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  btn:{ paddingHorizontal:14, paddingVertical:10, borderRadius:10 },
  btnText:{ color:'#fff', fontWeight:'900' },
  card:{ marginTop:12, borderWidth:1, borderRadius:12, padding:12 }
});
