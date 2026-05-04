export interface CheckInItem {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  city: string;
  address: string;
  distance: number;
  isVisited: boolean;
  images: string[];
  note: string;
  tags: string[];
  createdAt: number;
}

export interface UserProfile {
  nickname: string;
  avatar: string;
  bio: string;
}

export interface MapPoi {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  image?: string;
}

export type FilterType = 'all' | 'visited' | 'wishlist';

export interface TimelineGroup {
  month: string;
  items: CheckInItem[];
}
