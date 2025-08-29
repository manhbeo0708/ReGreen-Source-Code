import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const UserCtx = createContext(null);
const STORAGE_KEY = 'userProfile';

const DEFAULT_USER = {
  isLoggedIn: false,
  name: 'null//',
  points: 0,
  avatarUri: null,
  username: null,
  password: null,      // demo only
  lang: 'vi',
  dob: '',
  phone: '',
  gender: '',
  // thử thách: id -> record { startedAt, dueAt, completedAt, level, pointsAwarded }
  challenges: {},
  // Cửa hàng / ví
  inventory: [],
  // Tin nhắn
  contacts: [],        // [{id, name, avatarUri}]
  conversations: []    // [{id, title, participants: ['me', contactId], messages:[{id, from, text, createdAt}]}]
};

const nowIso = () => new Date().toISOString();
const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

// seed dữ liệu tin nhắn lần đầu
function seedContactsAndConvos() {
  const contacts = [
    { id: 'u_ecobot', name: 'EcoBot', avatarUri: null },
    { id: 'u_mod', name: 'Community Mod', avatarUri: null },
    { id: 'u_halin', name: 'Hà Linh', avatarUri: null },
  ];
  const conversations = [
    {
      id: 'c_ecobot',
      title: 'EcoBot',
      participants: ['me', 'u_ecobot'],
      messages: [
        { id: 'm1', from: 'u_ecobot', text: 'Chào bạn! Mình là EcoBot 🤖. Cần trợ giúp về tái chế không?', createdAt: nowIso() },
      ]
    },
    {
      id: 'c_mod',
      title: 'Community Mod',
      participants: ['me', 'u_mod'],
      messages: [
        { id: 'm1', from: 'u_mod', text: 'Nhớ cập nhật thành tích mỗi ngày để nhận thưởng nhé!', createdAt: nowIso() },
      ]
    }
  ];
  return { contacts, conversations };
}

export function UserProvider({ children }) {
  const [user, setUser] = useState(DEFAULT_USER);

  // load từ AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem(STORAGE_KEY);
        if (s) {
          const loaded = { ...DEFAULT_USER, ...JSON.parse(s) };
          // seed lần đầu nếu chưa có tin nhắn
          if (!loaded.conversations || loaded.conversations.length === 0) {
            const seed = seedContactsAndConvos();
            const next = { ...loaded, ...seed };
            setUser(next);
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            return;
          }
          setUser(loaded);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const persist = async (next) => {
    setUser(next);
    try { await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  };

  // ===== Hồ sơ cơ bản =====
  const updateUser = async (patch) => persist({ ...user, ...patch });

  const login = async ({ username }) => {
    // đăng nhập demo → vào màn đặt tên
    const next = {
      ...DEFAULT_USER,
      ...user,
      isLoggedIn: true,
      username,
      name: 'null//',
      points: 0,
    };
    // giữ tin nhắn/contacts nếu đã seed trước đó
    if (!next.conversations || next.conversations.length === 0) {
      const seed = seedContactsAndConvos();
      next.contacts = seed.contacts;
      next.conversations = seed.conversations;
    }
    await persist(next);
  };

  const signUp = async ({ username, password }) => {
    // DEMO ONLY: lưu plain password local
    const next = {
      ...DEFAULT_USER,
      ...user,
      isLoggedIn: true,
      username,
      password,
      name: 'null//',
      points: 0,
    };
    if (!next.conversations || next.conversations.length === 0) {
      const seed = seedContactsAndConvos();
      next.contacts = seed.contacts;
      next.conversations = seed.conversations;
    }
    await persist(next);
  };

  const logout = async () => persist({ ...DEFAULT_USER });

  const completeName = async (name) => {
    await persist({ ...user, name: name?.trim() || 'null//' });
  };

  const addPoints = async (delta) => {
    const nextPoints = Math.max(0, (user.points || 0) + (delta || 0));
    await persist({ ...user, points: nextPoints });
  };

  const spendPoints = async (cost) => {
    const have = user.points || 0;
    if (cost > have) return false;
    await persist({ ...user, points: have - cost });
    return true;
  };

  // ===== Thử thách =====
  // level 1..10 -> thời gian = level ngày, điểm = level*10
  const startChallenge = async (id, level) => {
    const days = Math.max(1, Math.min(10, level));
    const startedAt = nowIso();
    const dueAt = addDays(startedAt, days);
    const ch = { ...(user.challenges || {}) };
    ch[id] = { level, startedAt, dueAt };
    await persist({ ...user, challenges: ch });
  };

  const completeChallenge = async (id, level) => {
    const ch = { ...(user.challenges || {}) };
    const rec = ch[id];
    const now = new Date();
    if (!rec || !rec.startedAt || !rec.dueAt) return false;      // chưa start
    if (rec.completedAt) return false;                            // hoàn thành rồi
    if (now > new Date(rec.dueAt)) return false;                  // quá hạn
    const pts = Math.max(1, Math.min(10, level)) * 10;
    ch[id] = { ...rec, completedAt: nowIso(), pointsAwarded: pts };
    await persist({ ...user, challenges: ch, points: (user.points || 0) + pts });
    return true;
  };

  // ===== Tin nhắn (demo, lưu local) =====
  const startConversationWith = async (contactId) => {
    const exists = (user.conversations || []).find(c => c.participants.includes(contactId));
    if (exists) return exists.id;

    const contact = (user.contacts || []).find(c => c.id === contactId);
    if (!contact) return null;

    const newConv = {
      id: `c_${contactId}_${Date.now()}`,
      title: contact.name,
      participants: ['me', contactId],
      messages: []
    };
    const conversations = [newConv, ...(user.conversations || [])];
    await persist({ ...user, conversations });
    return newConv.id;
  };

  const sendMessage = async (conversationId, text) => {
    if (!text?.trim()) return null;
    const convs = (user.conversations || []).map(c => {
      if (c.id !== conversationId) return c;
      const msg = {
        id: `m_${Date.now()}`,
        from: 'me',
        text: text.trim(),
        createdAt: nowIso()
      };
      return { ...c, messages: [...c.messages, msg] };
    });
    await persist({ ...user, conversations: convs });
    return true;
  };

  return (
    <UserCtx.Provider value={{
      user,
      updateUser,
      login,
      signUp,
      logout,
      completeName,
      addPoints,
      spendPoints,
      startChallenge,
      completeChallenge,
      startConversationWith,
      sendMessage
    }}>
      {children}
    </UserCtx.Provider>
  );
}

export const useUser = () => useContext(UserCtx);
