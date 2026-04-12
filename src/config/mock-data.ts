import type { Pass } from '../types/database';

export const MOCK_PASSES: Pass[] = [
  {
    id: 'pass-daily',
    type: 'daily',
    name: 'Day Pass',
    price: 175,
    commission_pct: 25,
    validity_hours: 24,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'pass-3day',
    type: '3day',
    name: '3-Day Pass',
    price: 475,
    commission_pct: 20,
    validity_hours: 72,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
  },
  {
    id: 'pass-5visit',
    type: '5visit',
    name: '5-Visit Pass',
    price: 725,
    commission_pct: 20,
    validity_hours: 720,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
  },
];

// Consistent card gradient per gym (index-based)
export const GYM_GRADIENTS = [
  ['#1a1a2e', '#16213e'],
  ['#0f3460', '#1a1a2e'],
  ['#1b1b2f', '#162447'],
  ['#1f2833', '#0a3d62'],
  ['#2c003e', '#1a1a2e'],
  ['#0d324d', '#1b1b2f'],
  ['#002b36', '#073642'],
  ['#1a1a2e', '#0f3460'],
];

export const AMENITY_ICONS: Record<string, string> = {
  'Dumbbells': '🏋️',
  'Cardio': '🏃',
  'Free Weights': '💪',
  'AC': '❄️',
  'WiFi': '📶',
  'Parking': '🅿️',
  'Lockers': '🔒',
};
