# GymFlex — Build Progress

## Status: Phase 4 — Demo Ready (Sprint in Progress)

---

## Project Location
`C:\Users\Samanyu\Documents\GymFlex\gymflex-app\`

## How to Run
```bash
cd "C:\Users\Samanyu\Documents\GymFlex\gymflex-app"
npx expo start --clear
```
Scan QR with **Expo Go** on iOS/Android. For remote testing: `npx expo start --tunnel`

---

## Tech Stack (locked)
| Layer | Choice |
|---|---|
| Framework | React Native + Expo SDK **54** |
| Routing | Expo Router v4 (file-based) |
| State | Zustand v5 |
| UI | React Native Paper v5 (MD3) + plain RN Text for chips/labels |
| Backend | Supabase (Postgres + RLS + Storage) |
| Auth | **Real Supabase Phone OTP** — test numbers configured in Supabase Auth dashboard |
| Payment | **Fully mocked** — 2s delay + success animation, no Razorpay |
| QR | `react-native-qrcode-svg` + `react-native-svg` (display), `expo-camera` (scanner) |
| Storage | `@react-native-async-storage/async-storage` (profile cache + bookings). Gyms stored in Supabase for cross-device sync. |
| React Native | 0.77.3 (matches Expo Go SDK 54 runtime) |

## Key Decisions Made
- **SDK 54** (not 51 as in PRD) — Expo Go on iOS only supports 54+
- **Real Supabase phone auth** — test phone numbers configured in Supabase Auth dashboard (no mock auth)
- **Admin role set in DB** — `users.role = 'admin'` set manually in Supabase, not hardcoded
- **Partner auto-detection** — phone matched against `gyms.owner_id LIKE 'phone::%'`; partner profile auto-created on first login (skips profile-setup)
- **Returning users skip profile-setup** — profile fetched from `users` table on OTP verify
- **react-native-paper `Text`** causes font-flash on chips → use plain RN `Text` for all labels/chips
- **No SecureStore** — replaced with AsyncStorage to avoid TurboModule init issues in Expo Go
- `react-native-url-polyfill/auto` must be imported in `index.ts` (entry point), NOT in `supabase.ts`
- Gym data: pre-loaded from `MOCK_GYMS` in store initial state (Supabase fallback, not primary)
- Bookings: written to Supabase `gym_bookings` table on checkout (fire-and-forget); also cached in AsyncStorage for offline access
- **Single gyms table**: admin-onboarded gyms write directly to Supabase `gyms` table. `owner_id` stores `"phone::ownerName"` as text.
- **Cross-device sync**: gym onboarding and role detection use Supabase, so gyms onboarded on Android are visible on iOS and vice versa
- **Splash screen**: `expo-splash-screen` controls hide timing — waits for auth initialization

---

## Role-Based Auth System

### Three Roles
| Role | How Determined | Landing Screen |
|---|---|---|
| **Admin** | `role = 'admin'` in `users` table (set manually in Supabase) | `/(admin)/dashboard` |
| **Partner** | Phone registered by admin during gym onboarding (matched via `gyms.owner_id`) | `/(gym-partner)/dashboard` |
| **User** | All other phone numbers | `/(consumer)/home` |

### Auth Flow
1. Enter phone number → Send OTP (real Supabase SMS or test number)
2. Enter OTP → Verify with Supabase
3. If returning user (profile in `users` table) → skip profile-setup, go straight to home
4. If partner phone (exists in `gyms.owner_id`) → auto-create profile, skip profile-setup
5. New user → profile setup (name + city) → role auto-detected → routed to correct dashboard

### Storage Keys
- `@gymflex_user_cache` — cached user profile (includes `role` field)
- `@gymflex_bookings` — consumer booking history

### Supabase Tables
- `users` — user profiles with `role` column (`admin`/`partner`/`user`)
- `gyms` — single table for ALL gyms. `owner_id` is text: `"phone::ownerName"` for admin-onboarded gyms. Open RLS policies (demo mode).
- `gym_bookings` — all consumer bookings. Columns: `id`, `gym_id`, `gym_name`, `user_phone`, `pass_type`, `price`, `status` (`active`/`used`/`expired`), `booked_at`, `valid_until`.

### Supabase Storage
- `gym-photos` bucket (public) — gym photos uploaded during admin onboarding

---

## File Structure (current)
```
gymflex-app/
├── app/
│   ├── _layout.tsx                  # Root: PaperProvider + SplashScreen + Stack
│   ├── index.tsx                    # Smart redirect: !session→login, !user→profile-setup, role→dashboard
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx                # Phone input with +91 prefix
│   │   ├── otp.tsx                  # 6-digit OTP boxes, resend cooldown
│   │   └── profile-setup.tsx        # Name + city → creates profile in Supabase
│   ├── (admin)/
│   │   ├── _layout.tsx              # Stack layout
│   │   ├── dashboard.tsx            # Gym list, stats, "Onboard New Gym" CTA
│   │   └── onboard-gym.tsx          # Gym details + owner phone + photo upload
│   ├── (consumer)/
│   │   ├── _layout.tsx              # Custom tab bar: Discover / My Passes / Profile
│   │   ├── home.tsx                 # Gym list, search, error banner + retry
│   │   ├── history.tsx              # Booking history
│   │   ├── profile.tsx              # User info, sign out
│   │   ├── checkout.tsx             # Order summary, mock payment
│   │   ├── gym-detail/[id].tsx      # Gym details, pass selector
│   │   └── qr-pass/[bookingId].tsx  # QR code, countdown
│   └── (gym-partner)/
│       ├── _layout.tsx              # Custom tab bar, partner role guard
│       ├── dashboard.tsx            # KPIs, bar chart, recent bookings
│       ├── bookings.tsx             # Booking list with filter tabs
│       ├── availability.tsx         # Hourly slot calendar (Mon-Sun)
│       ├── payouts.tsx              # Payout tracking + bank settings
│       └── qr-scanner.tsx           # expo-camera QR scanner
├── src/
│   ├── api/supabase.ts              # Supabase client + uploadGymPhoto()
│   ├── config/
│   │   ├── mock-data.ts
│   │   └── theme.ts
│   ├── store/
│   │   ├── auth.ts                  # Real Supabase auth, resolveRole(), auto-create partner profile
│   │   ├── admin.ts                 # AdminGym CRUD — writes to Supabase gyms table + photo upload
│   │   ├── gyms.ts                  # Reads from Supabase gyms table + mock data fallback + error state
│   │   ├── bookings.ts              # Consumer bookings → AsyncStorage + Supabase
│   │   └── partner.ts              # Partner gym + bookings from Supabase, async QR scan
│   └── types/database.ts
├── supabase/
│   ├── migrations/001_schema.sql
│   ├── migrations/002_fix_gyms_for_demo.sql
│   ├── migrations/003_partner_phones.sql
│   ├── migrations/004_gym_bookings.sql
│   ├── migrations/005_seed_gyms.sql
│   ├── migrations/006_user_roles.sql
│   ├── migrations/008_seed_demo_data.sql
│   └── rls-policies.sql
└── ...config files
```

---

## Phase Status

### Phase 1 — Foundation (Complete)
- Expo SDK 54 project scaffolded
- Supabase schema + RLS policies written
- Auth flow (login → OTP → profile setup)
- Zustand stores: auth, gyms, bookings
- Bottom tab navigation (Discover / My Passes / Profile)
- Dark theme configured

### Phase 2 — Consumer Core (Complete)
- Home screen: gym cards with images, search
- Gym detail screen: hero, amenities grid, pass selector
- Checkout: order summary, mock 2s payment, success animation
- QR pass screen: real scannable QR, live countdown timer, status badge
- History screen: booking list, tap active → reopen QR
- 8 mock gyms across Bengaluru, Chennai, Coimbatore, Mysore

### Phase 3 — Gym Partner App (Complete)
- Partner dashboard: KPIs, bar chart, activity feed, Scan QR FAB
- Bookings list with filter tabs
- Availability slot calendar (Mon-Sun)
- Payouts tracking + bank settings
- QR scanner with expo-camera

### Phase 3.5 — Role-Based Auth & Admin Portal (Complete)
- 3 roles: admin (DB), partner (auto-detected), user (default)
- Admin dashboard: view onboarded gyms, stats, remove gyms
- Admin onboarding form: gym details + owner phone + photo upload → partner auto-created
- Role detection: `resolveRole()` checks `users.role` in DB, then queries `gyms.owner_id`
- Auto-routing: `app/index.tsx` routes to correct dashboard based on `user.role`
- Cross-device sync via Supabase

### Phase 3.75 — Real Bookings & DB Sync (Complete)
- `gym_bookings` table in Supabase
- Consumer checkout writes to Supabase
- Partner store reads real bookings from Supabase
- Revenue KPIs from live data
- `scanQR` marks booking `used` in Supabase (async with cross-device fallback)
- Partner bookings screen: pull to refresh

### Phase 4 — Polish & Demo Prep (In Progress)

**Done:**
- Real gym photos in mock data (Unsplash URLs)
- Working QR scanner with expo-camera
- Full Mon-Sun availability screen
- EAS build config (eas.json)
- Supabase seed data (005 + 008)
- Splash screen with expo-splash-screen (waits for auth init)
- Real Supabase phone OTP auth (removed mock auth)
- Returning users skip profile-setup
- Partner phones auto-create profile (skip profile-setup)
- Gym photo upload during admin onboarding (expo-image-picker + Supabase Storage)
- Error states for gym loading (error banner + retry)
- Cross-device QR scanning (Supabase fallback lookup)

**Remaining:**
- Demo data: availability slots seeded in Supabase
- Final QA pass

### Phase 5 — QA & Builds
- EAS build for Android APK (`eas build --profile preview --platform android`)
- iOS build requires Apple Developer account
- Final bug fixes

---

## Known Issues / Watch-Outs
1. `disableEventLoopOnBridgeless` console.error is a known Expo SDK 54 / RN 0.77 warning — harmless, ignore
2. **REQUIRED**: Run migrations in order in Supabase SQL Editor (001 through 006)
3. **REQUIRED**: Create `gym-photos` public storage bucket in Supabase Dashboard → Storage
4. `react-native-paper Text` flashes on first render → always use plain RN `Text` for chips/labels
5. `btoa()` used for QR token encoding — fine for demo, replace with proper HMAC in production
6. Admin role must be set manually: `UPDATE users SET role = 'admin' WHERE phone = '+91XXXXXXXXXX'`
7. Mock gyms (MOCK_GYMS) are client-side only — they're merged with Supabase gyms in consumer listing
8. Payment is mocked — no Razorpay integration yet
