# GymFlex Launch Tracker

**Goal:** Play Store + App Store launch in 3 weeks
**Start Date:** 2026-04-01 (Day 1)
**Target Launch:** 2026-04-21

---

## WEEK 1 — Security + Payments + Legal

### Day 1 (Apr 1) — Bug Fixes + DB Production Prep
- [x] Fix: Partner dashboard not showing new bookings in real-time (added Supabase Realtime subscription + useFocusEffect)
- [x] Fix: `Invalid Refresh Token` error (added `onAuthStateChange` listener + graceful session cleanup)
- [x] Fix: Any gym owner could scan & approve any gym's QR pass (added gym ownership validation)
- [x] Razorpay KYC — already done
- [x] Production schema migration (012): PostGIS extension, city/contact_phone/open_time/close_time columns, spatial index, reviews table, seed data cleanup
- [x] Removed all mock gym data (MOCK_GYMS array deleted, gyms store is Supabase-only now)
- [x] Added location-based gym filtering (PostGIS `gyms_within_radius` RPC function, expo-location for GPS)
- [x] Added city filter chips on home screen (All/Bengaluru/Chennai/Coimbatore/Mysore)
- [x] Updated admin onboarding: contact phone, lat/lng, city, open/close time saved to DB
- [x] Multi-photo gallery on gym detail screen (swipeable with dot indicators)
- [x] Contact phone on gym detail (tap to call)
- [x] Distance badge on gym cards when location available
- [x] Empty state for no gyms ("We're onboarding gyms — check back soon!")
- [ ] Apply for Apple Developer Program ($99)
- [ ] Begin gym partner outreach in Bengaluru

### Day 2 (Apr 2) — Security Hardening
- [ ] Rotate Supabase anon key (manual: Supabase Dashboard → Settings → API → Reveal anon key → Regenerate)
- [x] Scrub `.env.example` (replaced real credentials with placeholders)
- [x] Write production RLS policies (`supabase/migrations/010_production_rls.sql` — ready to run on prod)
- [x] Seed demo gyms for Bengaluru + Mysore (`supabase/migrations/013_seed_demo_gyms.sql`)
- [ ] Run `013_seed_demo_gyms.sql` in Supabase SQL Editor (demo project)
- [ ] Test RLS: verify users can't read others' bookings (run 010 on prod only)

### Day 3 (Apr 4) — Razorpay Edge Functions
- [x] Create `supabase/functions/create-order/index.ts` Edge Function
- [x] Create `supabase/functions/verify-payment/index.ts` Edge Function (HMAC-SHA256 QR + booking insert)
- [x] Add `razorpay_order_id`, `razorpay_payment_id` columns — `011_bookings_razorpay.sql`
- [x] Updated `eas.json`: production → AAB, development → APK dev client
- [x] Created `PROD-SWITCH-CHECKLIST.md` — full demo→prod migration guide
- [ ] Run `011_bookings_razorpay.sql` in Supabase SQL Editor (demo project)
- [ ] Set Edge Function secrets in Supabase Dashboard: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `QR_HMAC_SECRET`
- [ ] Deploy Edge Functions: `supabase functions deploy create-order` + `supabase functions deploy verify-payment`
- [ ] Build EAS dev client: `eas build --platform android --profile development`

### Day 4 (Apr 4) — Razorpay Client Integration
- [x] Replace mock payment in `checkout.tsx` with Razorpay SDK (react-native-razorpay)
- [x] Update `bookings.ts` — added `saveVerifiedBooking` (skips Supabase re-insert, edge fn handles it)
- [ ] Test end-to-end payment flow (Razorpay test mode) — **requires EAS dev client build**

### Day 5 (Apr 5) — QR Security + Legal
- [x] Replace `btoa()` QR tokens with HMAC-SHA256 (verify-payment edge function, v:2 tokens)
- [x] Create `validate-qr` edge function (HMAC verify + DB check + mark used) — deployed
- [x] Update partner QR scanner to validate via `validate-qr` edge function (handles both v1+v2)
- [ ] Draft Privacy Policy
- [ ] Draft Terms of Service

### Day 6 (Apr 6) — Legal + Schema
- [ ] Host Privacy Policy & ToS (GitHub Pages or Notion)
- [ ] Link legal docs from Profile screen
- [ ] Add `razorpay_order_id`, `razorpay_payment_id` to `gym_bookings`
- [ ] Clean up dual booking tables

### Day 7 (Apr 7) — Week 1 QA
- [ ] Full payment flow test (consumer → partner dashboard)
- [ ] RLS verification across all roles
- [ ] QR scan flow test (generate → scan → "already used" on re-scan)
- [ ] Fix any bugs from testing

---

## WEEK 2 — Analytics + Store Prep + Submission

### Day 8 (Apr 8) — Crash Reporting
- [ ] Install `@sentry/react-native`
- [ ] Configure Sentry in `app/_layout.tsx`
- [ ] Add source maps config to `eas.json`

### Day 9 (Apr 9) — Analytics + Builds
- [ ] Add basic event tracking (Supabase `events` table)
- [ ] Track: `app_opened`, `gym_viewed`, `checkout_started`, `payment_completed`, `qr_scanned`
- [ ] Update `eas.json` production profile (AAB for Android)

### Day 10 (Apr 10) — Production Builds
- [ ] `eas build --platform android --profile production`
- [ ] `eas build --platform ios --profile production`
- [ ] Test production builds on physical devices

### Day 11 (Apr 11) — Store Assets
- [ ] Capture 5-8 screenshots per platform
- [ ] Create Android feature graphic (1024x500)
- [ ] Verify app icon meets store requirements

### Day 12 (Apr 12) — Store Listings
- [ ] Write Play Store listing (short desc, full desc, category)
- [ ] Write App Store listing (subtitle, description, keywords)
- [ ] Complete content rating questionnaire
- [ ] Fill data safety / privacy nutrition labels

### Day 13 (Apr 13) — Submit to Stores
- [ ] Submit Android to Google Play (internal testing → production)
- [ ] Submit iOS to App Store Connect
- [ ] Provide Apple reviewer with test phone + OTP credentials

### Day 14 (Apr 14) — Buffer
- [ ] Respond to any store review feedback
- [ ] Fix rejection issues if any
- [ ] Continue partner onboarding

---

## WEEK 3 — Launch + Marketing

### Day 15 (Apr 15) — Pre-Launch Testing
- [ ] Internal test: 5-10 friends make real bookings at real gyms
- [ ] Verify payment flow with real Razorpay (live mode)
- [ ] Fix any critical bugs

### Day 16 (Apr 16) — Closed Beta
- [ ] Share app with 50-100 users via WhatsApp
- [ ] Collect feedback, monitor Sentry for crashes
- [ ] Hotfix any payment/booking issues

### Day 17 (Apr 17) — Marketing Prep
- [ ] Create Instagram content (3-4 reels)
- [ ] Draft Reddit posts (r/bangalore, r/chennai)
- [ ] Prepare WhatsApp broadcast message

### Day 18 (Apr 18) — Partner Final Push
- [ ] Confirm 8-12 gyms onboarded (2-3 per city)
- [ ] Verify all partner dashboards working
- [ ] Ask partners to share with existing members

### Day 19 (Apr 19) — Public Launch
- [ ] Go live on Play Store + App Store
- [ ] Post Instagram Reels
- [ ] Share on Reddit/Twitter
- [ ] WhatsApp broadcast to network

### Day 20 (Apr 20) — Launch Day +1
- [ ] Monitor crash reports + booking volume
- [ ] Respond to store reviews
- [ ] Fix any reported bugs

### Day 21 (Apr 21) — Launch Day +2
- [ ] Review analytics: signups, bookings, revenue
- [ ] Plan Week 4 priorities (referral system, push notifications)
- [ ] Celebrate!

---

## Non-Dev Tasks (Parallel Track)

| Task | Status | Due | Notes |
|------|--------|-----|-------|
| Apple Developer Program | Not started | Day 1 | $99, takes 24-48h |
| Razorpay KYC | Done | - | Live mode ready |
| Partner outreach — Bengaluru | Not started | Day 1-14 | Target 3 gyms minimum |
| Partner outreach — Chennai | Not started | Day 5-14 | Phone + WhatsApp |
| Partner outreach — Coimbatore | Not started | Day 5-14 | Phone + WhatsApp |
| Partner outreach — Mysore | Not started | Day 5-14 | Phone + WhatsApp |
| Privacy Policy | Not started | Day 5-6 | Required for stores |
| Terms of Service | Not started | Day 5-6 | Required for stores |

---

## Bug Fixes Log

| Date | Bug | Fix | Files |
|------|-----|-----|-------|
| Apr 1 | Partner bookings not updating in real-time | Added Supabase Realtime subscription + useFocusEffect on dashboard | `src/store/partner.ts`, `app/(gym-partner)/dashboard.tsx` |
| Apr 1 | `Invalid Refresh Token` error crashes auth | Added `onAuthStateChange` listener + graceful session cleanup on invalid token | `src/store/auth.ts` |
| Apr 1 | Any gym owner can scan & approve any gym's QR pass | Added gym ownership validation (QR payload + DB check) before approving entry | `src/store/partner.ts` |
| Apr 1 | Production DB overhaul | PostGIS, city/contact/hours columns, location filtering, mock data removed, multi-photo gallery | migration 012, `src/store/gyms.ts`, `admin.ts`, `home.tsx`, `gym-detail/[id].tsx` |
