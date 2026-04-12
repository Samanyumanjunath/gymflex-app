export type PassType = 'daily' | '3day' | '5visit';
export type GymStatus = 'active' | 'inactive' | 'pending';
export type BookingStatus = 'pending' | 'paid' | 'used' | 'cancelled' | 'expired';
export type PayoutStatus = 'pending' | 'processed' | 'failed';

export type UserRole = 'admin' | 'partner' | 'user';

export interface User {
  id: string;
  phone: string;
  name: string;
  city: string;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Gym {
  id: string;
  owner_id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  amenities: string[];
  photos: string[];
  capacity: number | null;
  status: GymStatus;
  rating: number;
  city: string | null;
  contact_phone: string | null;
  open_time: string | null;
  close_time: string | null;
  distance_km?: number;
  created_at: string;
  updated_at: string;
}

export interface AvailabilitySlot {
  id: string;
  gym_id: string;
  date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  booked_count: number;
  created_at: string;
}

export interface Pass {
  id: string;
  type: PassType;
  name: string | null;
  price: number;
  commission_pct: number;
  validity_hours: number;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  user_id: string;
  gym_id: string;
  pass_id: string;
  slot_id: string | null;
  qr_token: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  status: BookingStatus;
  booked_at: string;
  used_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payout {
  id: string;
  gym_id: string;
  period_start: string;
  period_end: string;
  gross_amount: number;
  commission: number;
  net_amount: number;
  status: PayoutStatus;
  razorpay_payout_id: string | null;
  created_at: string;
  processed_at: string | null;
}
