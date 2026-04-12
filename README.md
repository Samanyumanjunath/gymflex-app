# GymFlex

GymFlex is a marketplace for day passes at gyms — consumers discover and book drop-in sessions at local gyms, while gym owners get a real-time analytics dashboard and QR-based entry management. Think of it as Airbnb for gym access.

---

## Auth Setup

GymFlex uses **real Supabase phone OTP auth**. To set up demo/test credentials:

1. **Supabase Dashboard → Authentication → Phone** — enable phone auth provider
2. **Add test phone numbers** with fixed OTPs (e.g. `+916362547052` → OTP `123456`)
3. **Set admin role** — in the `users` table, set `role = 'admin'` for your admin user's row
4. **Partner phones** — any phone registered as a gym owner via admin onboarding is auto-detected as `partner`

| Role | How to Set Up |
|------|---------------|
| Admin | Set `role = 'admin'` in `users` table for the user |
| Partner | Admin onboards a gym with the owner's phone number |
| Consumer | Any other phone number |

**To create a partner account**: Log in as admin → "Onboard New Gym" → fill gym details + set an owner phone number. That phone is now a partner — log in with it on any device.

---

## How to Run

```bash
cd gymflex-app
npx expo start --clear
```

Scan the QR code with **Expo Go** (iOS or Android). The app targets Expo SDK 54 — make sure your Expo Go version supports it.

For cross-network testing (friend in another city):
```bash
npx expo start --tunnel
```

---

## Supabase Setup

Copy `.env.example` to `.env` and fill in your project credentials:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your-anon-key
```

Run these migrations **in order** in the Supabase SQL Editor (Dashboard → SQL Editor):

1. `supabase/migrations/001_schema.sql` — base `gyms` table
2. `supabase/migrations/002_fix_gyms_for_demo.sql` — drop FK, open RLS for demo
3. `supabase/migrations/003_partner_phones.sql` — partner phone lookup
4. `supabase/migrations/004_gym_bookings.sql` — bookings table + open RLS
5. `supabase/migrations/006_user_roles.sql` — adds `role` column to `users` table + opens RLS

> **Skip any migration and things will break silently.** All five must be run.

### Supabase Storage

Create a **public** storage bucket called `gym-photos` in Supabase Dashboard → Storage. This is required for gym photo uploads during admin onboarding.

---

## Demo Flow

### Admin

1. Log in with your admin phone number + OTP
2. Admin Dashboard → tap "Onboard New Gym"
3. Fill in gym details + set owner phone
4. Gym appears in the list — it's now live in Supabase (cross-device)

### Partner (gym owner perspective)

1. Log in with the phone the admin just registered
2. Auto-detected as partner → profile auto-created from gym owner name
3. Routed to Partner Dashboard — shows real bookings from Supabase
4. Dashboard KPIs (revenue, check-ins, this-week) are computed from live booking data
5. Bookings tab → pull to refresh → see new bookings appear
6. Tap "Scan QR" FAB → scan a consumer's QR pass → booking marked as `used`

### Consumer

1. Log in with any phone number not registered as admin/partner
2. Profile setup (name + city)
3. Home screen: browse gyms (mock gyms + any admin-onboarded gyms from Supabase)
4. Tap a gym → choose a pass type (Day / 3-Day / 5-Visit)
5. Checkout → mock 2s payment → success animation
6. QR Pass screen: live countdown, scannable QR code
7. My Passes tab → tap any active pass to reopen QR

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | React Native + Expo SDK 54 |
| Routing | Expo Router v4 (file-based) |
| State | Zustand v5 |
| UI | React Native Paper v5 (MD3) |
| Backend | Supabase (Postgres + RLS) |
| Auth | Supabase Phone OTP (real SMS or test numbers) |
| Payment | Mocked — 2s delay + success animation |
| QR | `react-native-qrcode-svg` (display) + `expo-camera` (scanner) |

---

## Project Structure

```
gymflex-app/
├── app/
│   ├── _layout.tsx              # Root layout: PaperProvider + SplashScreen + Stack
│   ├── index.tsx                # Smart redirect based on session + user role
│   ├── (auth)/                  # login, otp, profile-setup
│   ├── (admin)/                 # dashboard, onboard-gym
│   ├── (consumer)/              # home, gym-detail, checkout, qr-pass, history, profile
│   └── (gym-partner)/           # dashboard, bookings, availability, payouts, qr-scanner
├── src/
│   ├── api/supabase.ts          # Supabase client + photo upload helper
│   ├── config/
│   │   ├── mock-data.ts         # MOCK_GYMS — 8 gyms across 4 cities
│   │   └── theme.ts             # Dark theme config
│   ├── store/
│   │   ├── auth.ts              # Real Supabase auth, resolveRole() → admin / partner / user
│   │   ├── admin.ts             # Gym CRUD → Supabase gyms table
│   │   ├── gyms.ts              # Supabase gyms + mock gyms merged
│   │   ├── bookings.ts          # Consumer bookings → AsyncStorage + Supabase
│   │   └── partner.ts           # Partner gym + bookings from Supabase
│   └── types/database.ts
├── supabase/
│   ├── migrations/              # 001–006, run in order
│   └── rls-policies.sql
└── index.ts                     # Entry point — imports url polyfill first
```

---

## Known Limitations

- **Mock payment**: No Razorpay integration. Payment always succeeds after a 2-second delay.
- **QR encoding**: `btoa()` used for token generation — fine for demo, not production.
- **Mock gyms**: `MOCK_GYMS` are client-side only — they're merged with Supabase gyms in the consumer listing.
- **Admin role**: Must be set manually in the `users` table in Supabase.

---

## Build for Device (EAS)

`eas.json` is configured. To build:

```bash
# Install EAS CLI
npm install -g eas-cli
eas login

# Android APK (for sharing without Play Store)
eas build --profile preview --platform android

# iOS (TestFlight — requires Apple Developer account)
eas build --profile production --platform ios
```
