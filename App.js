// App.js
import React from 'react';
import { View, Text, TouchableOpacity, Animated, Easing, Image } from 'react-native';
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import HomeScreen from './src/screens/HomeScreen';
import SchedulePickupScreen from './src/screens/SchedulePickupScreen';
import ClassificationScreen from './src/screens/ClassificationScreen';
import ExchangeGiftsScreen from './src/screens/ExchangeGiftsScreen';
import DataReportingScreen from './src/screens/DataReportingScreen';
import StoreScreen from './src/screens/StoreScreen';
import ChallengesScreen from './src/screens/ChallengesScreen';

import MessagesListScreen from './src/screens/MessagesListScreen';
import ChatScreen from './src/screens/ChatScreen';
import AccountScreen from './src/screens/AccountScreen';

// ✅ NEW: cộng đồng
import CommunityScreen from './src/screens/CommunityScreen';

// ✅ NEW: bản đồ tái chế (bản đồ thật)
import RecyclingMapScreen from './src/screens/RecyclingMapScreen';

import LoginScreen from './src/screens/LoginScreen';
import CompleteNameScreen from './src/screens/CompleteNameScreen';
import SignUpScreen from './src/screens/SignUpScreen';

import { ThemeProvider, useAppTheme } from './src/theme';
import { UserProvider, useUser } from './src/context/UserContext';
import { useT } from './src/i18n';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ---- Navigation ref để FAB có thể navigate từ ngoài screen ----
const navRef = createNavigationContainerRef();

/* ✅ AppLogo chỉ dùng cho INTRO.
   Hãy đặt ảnh logo của bạn tại: ./assets/gr-logo.png (PNG nền trong suốt là đẹp nhất) */
const AppLogo = ({ size = 56, style }) => (
  <Image source={require('./assets/gr-logo.png')} style={[{ width: size, height: size, resizeMode: 'contain' }, style]} />
);

function CenterTabButton({ children, onPress }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const BAR_HEIGHT = 62 + Math.max(0, insets.bottom);
  const BTN = 64;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={{
        position: 'absolute',
        left: '50%',
        bottom: (BAR_HEIGHT - BTN) / 2,
        transform: [{ translateX: -BTN / 2 }],
        zIndex: 10
      }}
    >
      <View
        style={{
          width: BTN, height: BTN, borderRadius: BTN / 2,
          backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center',
          shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
          elevation: 6
        }}
      >
        {children}
        <Text style={{ color: '#fff', fontSize: 11, marginTop: 3 }}>Home</Text>
      </View>
    </TouchableOpacity>
  );
}

/** Stack riêng cho Messages: tiêu đề Chat sẽ lấy theo route.params.name (tên liên hệ) */
function MessagesStack() {
  const StackMsg = createNativeStackNavigator();
  const { colors } = useAppTheme();
  const t = useT();
  const { user } = useUser(); // để remount khi đổi ngôn ngữ

  return (
    <StackMsg.Navigator key={`msg-${user?.lang || 'vi'}`}>
      <StackMsg.Screen
        name="MessagesList"
        component={MessagesListScreen}
        options={{ headerShown: false }}
      />
      <StackMsg.Screen
        name="Chat"
        component={ChatScreen}
        options={({ route }) => ({
          title: route?.params?.name || t('tips'),
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerBackTitleVisible: false
        })}
      />
    </StackMsg.Navigator>
  );
}

function Tabs() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const t = useT();
  const { user } = useUser(); // remount khi đổi ngôn ngữ
  const BAR_HEIGHT = 62 + Math.max(0, insets.bottom);

  return (
    <Tab.Navigator
      key={`tabs-${user?.lang || 'vi'}`}
      initialRouteName="Home"
      lazy={false}                         // preload screens
      detachInactiveScreens={false}       // giữ mounted để chuyển mượt
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#555',
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: BAR_HEIGHT,
          paddingBottom: 8 + Math.max(0, insets.bottom / 2),
          paddingTop: 8,
          position: 'relative',
          overflow: 'visible',
          backgroundColor: colors.bg
        }
      }}
    >
      <Tab.Screen
        name="Store"
        component={StoreScreen}
        options={{
          tabBarLabel: t('store'),
          tabBarIcon: ({ color, size }) => <Ionicons name="bag-outline" color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="Challenges"
        component={ChallengesScreen}
        options={{
          tabBarLabel: t('challenges'),
          tabBarIcon: ({ color, size }) => <Ionicons name="leaf-outline" color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: '',
          // ❗ KHÔNG dùng logo ở trong app nữa — để icon mặc định màu trắng
          tabBarIcon: () => <MaterialCommunityIcons name="recycle-variant" color="#fff" size={28} />,
          tabBarButton: (props) => <CenterTabButton {...props} />
        }}
      />
      <Tab.Screen
        name="Messages"
        component={MessagesStack}
        options={{
          tabBarLabel: t('tips'),
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles-outline" color={color} size={size} />
        }}
      />
      <Tab.Screen
        name="Account"
        component={AccountScreen}
        options={{
          tabBarLabel: t('account'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" color={color} size={size} />
        }}
      />
    </Tab.Navigator>
  );
}

// --- NEW: Header gradient riêng cho màn Khám phá (RecyclingMap) ---
function MapHeader({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const t = useT();

  return (
    <LinearGradient
      colors={[colors.primary, '#10b981']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{
        paddingTop: insets.top + 6,
        paddingBottom: 12,
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 10,
      }}
    >
      <View style={{ paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
          style={{ padding: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.18)' }}
        >
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </TouchableOpacity>

        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18, letterSpacing: 0.2 }}>
          {t('recyclingMap') || 'Khám phá'}
        </Text>

        {/* spacer để cân với nút back */}
        <View style={{ width: 36, height: 36 }} />
      </View>
    </LinearGradient>
  );
}

/* =======================
   ✅ Intro overlay 1–2s (animated)
   ======================= */
function IntroOverlay() {
  const { colors } = useAppTheme();
  const fade = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(0.92)).current;

  React.useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.delay(450),
      Animated.timing(fade, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [fade, scale]);

  return (
    <LinearGradient
      colors={[colors.primary, '#10b981']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
    >
      <Animated.View style={{ alignItems: 'center', transform: [{ scale }], opacity: fade }}>
        {/* Logo chỉ xuất hiện ở đây */}
        <AppLogo size={64} />
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 22, letterSpacing: 0.5, marginTop: 10 }}>
          ReGreen
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.9)', marginTop: 6, fontWeight: '700' }}>
          Tái chế thông minh 🌱
        </Text>
      </Animated.View>
    </LinearGradient>
  );
}

// ---- App Stack (thêm màn Assistant dưới dạng modal) ----
function AppStack() {
  const { colors } = useAppTheme();
  const t = useT();
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="SchedulePickup" component={SchedulePickupScreen} options={{ title: 'Schedule Trash Pickup' }} />
      <Stack.Screen name="Classification" component={ClassificationScreen} options={{ title: 'AI Classification' }} />
      {/* GIỮ NGUYÊN options cũ, CHỈ THÊM listeners để đổi tiêu đề khi focus */}
      <Stack.Screen
        name="ExchangeGifts"
        component={ExchangeGiftsScreen}
        options={{ title: 'Exchange Trash for Gifts' }}
        listeners={({ navigation }) => ({
          focus: () => {
            navigation.setOptions({ title: t('exchangeTrash') || 'Đổi rác lấy tiền thưởng' });
          },
        })}
      />
      <Stack.Screen name="DataReporting" component={DataReportingScreen} options={{ title: 'Data Reporting' }} />

      {/* ✅ Community: Ẩn header trắng của Stack để chỉ dùng header xanh trong màn */}
      <Stack.Screen
        name="Community"
        component={CommunityScreen}
        options={{ headerShown: false }}
      />

      {/* ✅ Recycling Map: dùng header gradient riêng */}
      <Stack.Screen
        name="RecyclingMap"
        component={RecyclingMapScreen}
        options={{ header: (props) => <MapHeader {...props} /> }}
      />

      {/* Assistant = ChatScreen, mở kiểu modal */}
      <Stack.Screen
        name="Assistant"
        component={ChatScreen}
        options={{
          presentation: 'modal',
          title: t('assistant'),
          headerStyle: { backgroundColor: colors.bg },   // ✅ dùng biến có sẵn, không gọi hook trong options
          headerTintColor: colors.text,
        }}
      />
    </Stack.Navigator>
  );
}

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="SignUp" component={SignUpScreen} />
  </Stack.Navigator>
);

const NameStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="CompleteName" component={CompleteNameScreen} />
  </Stack.Navigator>
);

function RootNavigator() {
  const { user } = useUser();
  if (!user.isLoggedIn) return <AuthStack />;
  if (user.name === 'null//') return <NameStack />;
  return <AppStack />;
}

/** Nút tròn nổi: mở màn Assistant */
function FloatingAssistantButton() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const t = useT();
  const SIZE = 56;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => {
        if (navRef.isReady()) {
          navRef.navigate('Assistant', { name: t('assistant') });
        }
      }}
      style={{
        position: 'absolute',
        right: 16,
        bottom: 90 + Math.max(0, insets.bottom / 2),
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
        zIndex: 999,
      }}
    >
      <MaterialCommunityIcons name="robot-happy-outline" color="#fff" size={26} />
    </TouchableOpacity>
  );
}

// Bọc StatusBar + FloatingAssistantButton (chỉ hiện ở Home)
function AppInner() {
  const navTheme = {
    ...DefaultTheme,
    colors: { ...DefaultTheme.colors }
  };

  const [showFab, setShowFab] = React.useState(false);

  // ✅ NEW: intro 1–2s
  const [showIntro, setShowIntro] = React.useState(true);
  React.useEffect(() => {
    const t = setTimeout(() => setShowIntro(false), 1600);
    return () => clearTimeout(t);
  }, []);

  // Lấy tên route đang active sâu nhất trong cây navigator
  const getActiveRouteName = (state) => {
    if (!state) return '';
    const route = state.routes[state.index ?? 0];
    if (route.state) return getActiveRouteName(route.state);
    return route.name;
  };

  const updateFabVisibility = () => {
    try {
      const state = navRef.getRootState?.();
      const active = getActiveRouteName(state);
      // chỉ show ở đúng màn Home
      setShowFab(active === 'Home');
    } catch {
      setShowFab(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer
        ref={navRef}
        theme={navTheme}
        onReady={updateFabVisibility}
        onStateChange={updateFabVisibility}
      >
        {/* ẨN HOÀN TOÀN THANH TRẠNG THÁI */}
        <StatusBar hidden translucent backgroundColor="transparent" />
        <RootNavigator />
      </NavigationContainer>

      {showFab ? <FloatingAssistantButton /> : null}

      {/* ✅ Intro overlay chỉ hiện logo ở đây */}
      {showIntro ? <IntroOverlay /> : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <UserProvider>
          <AppInner />
        </UserProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
