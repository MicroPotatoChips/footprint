import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { COLORS } from '../constants';
import { DetailScreen, LocationScreen, MapScreen, ProfileScreen, TimelineScreen } from '../screens';

export type RootStackParamList = {
  Main: undefined;
  Detail: { itemId: string };
  Location: { searchResults?: any[] };
};

export type MainTabParamList = {
  Map: undefined;
  Location: { searchResults?: any[] };
  Timeline: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const MainTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: COLORS.secondary,
      tabBarInactiveTintColor: COLORS.textTertiary,
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '700',
        marginTop: 2,
      },
      tabBarStyle: {
        backgroundColor: COLORS.card,
        borderTopColor: COLORS.border,
        borderTopWidth: 1,
        elevation: 8,
        height: 66,
        paddingBottom: 8,
        paddingTop: 6,
        shadowColor: COLORS.black,
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      tabBarIcon: ({ color, focused, size }) => {
        const icons = {
          Map: focused ? 'map' : 'map-outline',
          Location: focused ? 'location' : 'location-outline',
          Timeline: focused ? 'calendar' : 'calendar-outline',
          Profile: focused ? 'person' : 'person-outline',
        } as const;
        return <Ionicons name={icons[route.name]} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Map" component={MapScreen} options={{ tabBarLabel: '地图' }} />
    <Tab.Screen name="Location" component={LocationScreen} options={{ tabBarLabel: '打卡/清单' }} />
    <Tab.Screen name="Timeline" component={TimelineScreen} options={{ tabBarLabel: '时间线' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: '我的' }} />
  </Tab.Navigator>
);

export const AppNavigator: React.FC = () => (
  <NavigationContainer>
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen name="Detail" component={DetailScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);