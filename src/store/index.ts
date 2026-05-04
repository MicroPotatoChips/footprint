import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CHECKIN_DISTANCE, DEFAULT_LOCATION } from '../constants';
import { CheckInItem, FilterType, UserProfile } from '../types';
import { canCheckIn, getDistance } from '../utils';

type Coordinates = { latitude: number; longitude: number };

interface AppState {
  items: CheckInItem[];
  userProfile: UserProfile;
  currentLocation: Coordinates | null;
  timelineFilter: FilterType;
  addItem: (item: Omit<CheckInItem, 'id' | 'createdAt' | 'distance' | 'isVisited'>) => CheckInItem;
  updateItem: (id: string, updates: Partial<CheckInItem>) => void;
  deleteItem: (id: string) => void;
  setCurrentLocation: (location: Coordinates) => void;
  setTimelineFilter: (filter: FilterType) => void;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  visitedCount: () => number;
  wishlistCount: () => number;
  cityCount: () => number;
  filteredItems: () => CheckInItem[];
}

const DEFAULT_PROFILE: UserProfile = {
  nickname: '旅行者',
  avatar: 'https://api.dicebear.com/7.x/adventurer/png?seed=traveler',
  bio: '记录生活，收藏世界',
};

const now = new Date('2026-04-20T16:30:00').getTime();

const MOCK_ITEMS: CheckInItem[] = [
  {
    id: 'west-lake-bridge',
    name: '西湖断桥',
    latitude: 30.25906,
    longitude: 120.1477,
    city: '杭州市西湖区',
    address: '北山街与白堤交叉口',
    distance: 23,
    isVisited: true,
    images: [
      'https://picsum.photos/seed/west-lake-bridge/600/420',
      'https://picsum.photos/seed/west-lake-water/600/420',
      'https://picsum.photos/seed/west-lake-tree/600/420',
    ],
    note: '春天的断桥真的太美了，湖面波光粼粼，下次还要再来。',
    tags: ['杭州', '西湖', '桥梁'],
    createdAt: now,
  },
  {
    id: 'lingyin-temple',
    name: '灵隐寺',
    latitude: 30.24064,
    longitude: 120.10295,
    city: '杭州市西湖区',
    address: '法云弄1号',
    distance: 3500,
    isVisited: true,
    images: [
      'https://picsum.photos/seed/lingyin-temple/600/420',
      'https://picsum.photos/seed/lingyin-path/600/420',
      'https://picsum.photos/seed/lingyin-roof/600/420',
    ],
    note: '古木参天，香火很旺，适合慢慢走。',
    tags: ['杭州', '古迹'],
    createdAt: new Date('2026-04-20T10:15:00').getTime(),
  },
  {
    id: 'the-bund',
    name: '外滩',
    latitude: 31.23968,
    longitude: 121.4998,
    city: '上海市黄浦区',
    address: '中山东一路',
    distance: 170000,
    isVisited: false,
    images: [
      'https://picsum.photos/seed/shanghai-bund/600/420',
      'https://picsum.photos/seed/bund-night/600/420',
    ],
    note: '想在傍晚去看一次江边夜景。',
    tags: ['夜景', '旅行清单'],
    createdAt: new Date('2026-03-15T19:45:00').getTime(),
  },
  {
    id: 'oriental-pearl',
    name: '东方明珠',
    latitude: 31.2397,
    longitude: 121.4998,
    city: '上海市浦东新区',
    address: '世纪大道1号',
    distance: 170000,
    isVisited: false,
    images: ['https://picsum.photos/seed/oriental-pearl/600/420'],
    note: '计划找一个晴天登塔，看看黄浦江两岸。',
    tags: ['城市', '旅行清单'],
    createdAt: new Date('2026-03-15T18:20:00').getTime(),
  },
];

const getItemDistance = (from: Coordinates | null, item: Pick<CheckInItem, 'latitude' | 'longitude'>) => {
  const base = from ?? DEFAULT_LOCATION;
  return getDistance(base.latitude, base.longitude, item.latitude, item.longitude);
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      items: MOCK_ITEMS,
      userProfile: DEFAULT_PROFILE,
      currentLocation: DEFAULT_LOCATION,
      timelineFilter: 'all',

      addItem: (itemData) => {
        const state = get();
        const distance = getItemDistance(state.currentLocation, itemData);
        const isVisited = canCheckIn(distance);
        const duplicate = state.items.find(
          (item) =>
            Math.abs(item.latitude - itemData.latitude) < 0.0001 &&
            Math.abs(item.longitude - itemData.longitude) < 0.0001
        );

        if (duplicate) {
          const updatedItem: CheckInItem = {
            ...duplicate,
            ...itemData,
            images: itemData.images.length > 0 ? itemData.images : duplicate.images,
            note: itemData.note || duplicate.note,
            distance,
            isVisited: duplicate.isVisited || isVisited,
            createdAt: Date.now(),
          };

          set({
            items: [updatedItem, ...state.items.filter((item) => item.id !== duplicate.id)],
          });
          return updatedItem;
        }

        const newItem: CheckInItem = {
          ...itemData,
          id: `${Date.now()}`,
          distance,
          isVisited,
          createdAt: Date.now(),
        };

        set({ items: [newItem, ...state.items] });
        return newItem;
      },

      updateItem: (id, updates) => {
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        }));
      },

      deleteItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }));
      },

      setCurrentLocation: (location) => {
        set((state) => ({
          currentLocation: location,
          items: state.items.map((item) => {
            const distance = getDistance(location.latitude, location.longitude, item.latitude, item.longitude);
            return {
              ...item,
              distance,
              isVisited: item.isVisited || distance <= CHECKIN_DISTANCE,
            };
          }),
        }));
      },

      setTimelineFilter: (filter) => {
        set({ timelineFilter: filter });
      },

      updateUserProfile: (profile) => {
        set((state) => ({
          userProfile: { ...state.userProfile, ...profile },
        }));
      },

      visitedCount: () => get().items.filter((item) => item.isVisited).length,
      wishlistCount: () => get().items.filter((item) => !item.isVisited).length,
      cityCount: () => new Set(get().items.map((item) => item.city)).size,
      filteredItems: () => {
        const { items, timelineFilter } = get();
        if (timelineFilter === 'visited') {
          return items.filter((item) => item.isVisited);
        }
        if (timelineFilter === 'wishlist') {
          return items.filter((item) => !item.isVisited);
        }
        return items;
      },
    }),
    {
      name: 'travel-checkin-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        items: state.items,
        userProfile: state.userProfile,
      }),
    }
  )
);
