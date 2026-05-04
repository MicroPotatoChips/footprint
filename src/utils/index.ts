import { CheckInItem, TimelineGroup } from '../types';

export function getDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadius = 6371000;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadius * c);
}

export function canCheckIn(distance: number): boolean {
  return distance <= 200;
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${month}月${day}日 ${hours}:${minutes}`;
}

export function formatFullDate(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}年${month}月${day}日 ${hours}:${minutes}`;
}

export function formatMonth(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
}

export function formatDistance(distance: number): string {
  if (distance < 1000) {
    return `${distance} 米`;
  }

  return `${(distance / 1000).toFixed(distance < 10000 ? 1 : 0)} 公里`;
}

export function groupByMonth(items: CheckInItem[]): TimelineGroup[] {
  const groups = items.reduce<Record<string, CheckInItem[]>>((acc, item) => {
    const month = formatMonth(item.createdAt);
    acc[month] = acc[month] ? [...acc[month], item] : [item];
    return acc;
  }, {});

  return Object.entries(groups)
    .map(([month, groupItems]) => ({
      month,
      items: [...groupItems].sort((a, b) => b.createdAt - a.createdAt),
    }))
    .sort((a, b) => b.items[0].createdAt - a.items[0].createdAt);
}

export function exportToJSON(items: CheckInItem[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: 1,
      items,
    },
    null,
    2
  );
}