import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View, Pressable, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import HomeScreen from '../screens/HomeScreen';
import BalancesScreen from '../screens/BalancesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AddTransactionScreen from '../screens/AddTransactionScreen';
import SignInScreen from '../screens/SignInScreen';
import SignUpScreen from '../screens/SignUpScreen';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const ICON_MAP = {
  Home: { active: 'home', inactive: 'home-outline' },
  Balances: { active: 'stats-chart', inactive: 'stats-chart-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
};

function CustomTabBar({ state, navigation }) {
  const { theme, mode } = useTheme();
  const barBg = mode === 'dark' ? theme.card : '#FFFFFF';
  return (
    <View pointerEvents="box-none" style={tabStyles.wrap}>
      <View style={[tabStyles.bar, { backgroundColor: barBg }]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const meta = ICON_MAP[route.name] || ICON_MAP.Home;
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={[tabStyles.item, focused && { backgroundColor: theme.accent }]}
            >
              <Ionicons
                name={focused ? meta.active : meta.inactive}
                size={18}
                color={focused ? '#FFFFFF' : theme.accent}
              />
              <Text style={[tabStyles.label, { color: focused ? '#FFFFFF' : theme.accent }]}>
                {route.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const tabStyles = StyleSheet.create({
  wrap: {
    position: 'absolute', left: 0, right: 0, bottom: Platform.OS === 'ios' ? 44 : 36,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 6, paddingVertical: 6, borderRadius: 999,
    backgroundColor: '#FFFFFF',
    shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10,
  },
  item: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999,
    marginHorizontal: 2,
  },
  itemActive: {},
  label: { fontWeight: '800', fontSize: 12, marginLeft: 6 },
});

function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Balances" component={BalancesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, loaded } = useAuth();
  if (!loaded) return null;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      {user ? (
        <>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen
            name="AddTransaction"
            component={AddTransactionScreen}
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="SignIn" component={SignInScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
