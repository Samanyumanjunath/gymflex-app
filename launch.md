 GymFlex: Launch Plan (2-3 Weeks)                                                                                                                                                                          Context

 GymFlex is a demo-ready React Native gym marketplace app. Gym owners liked the concept in demos.
 Goal: launch on Play Store + App Store within 2-3 weeks. The app has working auth, consumer flow,
 partner flow, and admin flow — but payment is mocked, security is open, and store assets don't
 exist.

---

 Current Blockers (Must Fix Before Launch)

 ┌────────────────────────────────┬─────────────┬───────────────────────────────────────────────┐
 │            Blocker             │  Severity   │                     Where                     │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ Payment is a 2s setTimeout —   │ 🔴 Critical │ app/(consumer)/checkout.tsx                   │
 │ no Razorpay                    │             │                                               │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ RLS policies fully open        │             │                                               │
 │ (anyone can read/write all     │ 🔴 Critical │ supabase/migrations/002_fix_gyms_for_demo.sql │
 │ data)                          │             │                                               │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ QR token uses btoa() —         │ 🔴 Critical │ src/store/bookings.ts                         │
 │ trivially forgeable            │             │                                               │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ Supabase credentials exposed   │ 🔴 Critical │ .env.example                                  │
 │ in .env.example                │             │                                               │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ No privacy policy or terms of  │ 🔴 Store    │ Not created                                   │
 │ service                        │ blocker     │                                               │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ No crash reporting or          │ 🟡 High     │ Not integrated                                │
 │ analytics                      │             │                                               │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ No store listing assets        │ 🔴 Store    │ Not created                                   │
 │ (screenshots, descriptions)    │ blocker     │                                               │
 ├────────────────────────────────┼─────────────┼───────────────────────────────────────────────┤
 │ No production EAS build tested │ 🟡 High     │ eas.json only has preview profile             │
 └────────────────────────────────┴─────────────┴───────────────────────────────────────────────┘

---

 WEEK 1: Security + Payments + Legal

 Day 1-2: Security Hardening

1. Credential Rotation (2h)

- Rotate Supabase anon key in Dashboard → Settings → API
- Update .env with new key
- Scrub .env.example to use placeholders only

2. RLS Policy Restoration (4-6h)

- New migration to drop all open demo policies from 002
- Create helper function is_admin() that checks users.role
- New RLS policies:
  - gyms: public SELECT, INSERT/UPDATE for admin only, partners read own gym via phone match
  - gym_bookings: users see own bookings via user_phone, partners see their gym's bookings
  - users: read/update own row only
- Files: New migration supabase/migrations/010_production_rls.sql

3. QR Token Security (3-4h)

- Replace btoa() in src/store/bookings.ts with HMAC-SHA256 via Supabase Edge Function
- New Edge Function: supabase/functions/generate-qr-token/index.ts
- Scanner in src/store/partner.ts validates by calling Edge Function instead of atob()

 Day 2-4: Razorpay Integration

 Architecture (3 new components):

1. Edge Function create-order — server-side Razorpay order creation (key_secret never on client)
2. Client checkout — replace setTimeout with react-native-razorpay SDK call
3. Edge Function verify-payment — validate payment signature, then create booking + QR token

 Files to modify:

- app/(consumer)/checkout.tsx — replace mock with Razorpay SDK
- src/store/bookings.ts — createBooking() calls Edge Functions
- New: supabase/functions/create-order/index.ts
- New: supabase/functions/verify-payment/index.ts
- package.json — add react-native-razorpay

 Critical: react-native-razorpay is a native module → must switch from Expo Go to EAS dev builds.
 Plan 2-3h for this transition.

 Fallback: If SDK has Expo SDK 54 compat issues, use Razorpay Standard Checkout in a WebView (worse
 UX but works).

 Day 4-5: Legal Documents

 Privacy Policy — must cover:

- Data collected: phone, name, city, booking history, payment info
- Storage: Supabase (hosted in AWS)
- Third parties: Razorpay (payments), Twilio (OTP)
- User rights: data deletion, access requests
- India-specific: IT Act 2000, SPDI Rules 2011
- Contact email for requests

 Terms of Service — must cover:

- Pass refund policy (non-refundable after check-in, refundable if unused within 24h)
- Liability limitations
- Gym partner responsibilities
- Dispute resolution

 Hosting: GitHub Pages or Notion public page. Add URLs to Profile screen.

 Day 5-7: Booking Schema Cleanup + Testing

- Add razorpay_order_id, razorpay_payment_id columns to gym_bookings
- Add user_id uuid column for proper user linking
- Drop unused bookings table from 001_schema.sql
- End-to-end testing of payment flow with Razorpay test mode
- File: New migration supabase/migrations/011_production_bookings.sql

---

 WEEK 2: Analytics + Store Prep + Submission

 Day 8-9: Crash Reporting + Analytics

 Sentry (3-4h):

- npx expo install @sentry/react-native
- Add plugin to app.json
- Initialize in app/_layout.tsx
- Configure source maps in eas.json

 Basic Analytics (2-3h):

- Create events table in Supabase (lightweight, no new dependency)
- Track: app_opened, gym_viewed, checkout_started, payment_completed, qr_shown, qr_scanned

 Day 9-10: Production Builds

 Android:

- Update eas.json production profile: "buildType": "app-bundle" (AAB required for Play Store)
- Run eas build --platform android --profile production
- EAS manages signing key automatically

 iOS:

- Add buildNumber to app.json iOS config
- Run eas build --platform ios --profile production
- EAS manages provisioning profiles + certificates

 Day 10-12: Store Listing Assets

 Screenshots (5-8 per platform):

1. Discovery screen — "Find gyms near you"
2. Gym detail with passes — "Pay only for what you use"
3. Checkout with payment — "Pay securely via UPI"
4. QR pass with countdown — "Check in via QR"
5. Partner dashboard — "Grow your gym business"

 Feature Graphic (Android): 1024x500 banner with GymFlex branding

 Store Copy:

- Short description (80 chars): "Pay-per-use gym passes. No contracts. Check in via QR."
- Category: Health & Fitness
- Keywords: gym, fitness, pay per use, gym pass, workout, QR checkin, bengaluru, chennai

 Day 12-14: Submit to Stores

 Google Play:

- Create app in Play Console → internal testing track first → production
- Upload AAB, fill listing, data safety form, content rating questionnaire
- Review: typically 1-3 days (up to 7 for new apps)
- Note: gym access is a real-world service → Razorpay is fine, no Google Play billing needed

 Apple App Store:

- Create app in App Store Connect
- Upload IPA, fill metadata, privacy nutrition labels
- Critical: Provide test phone number + OTP in review notes so Apple can test the full flow
- Review: 1-2 days (first submissions can take up to a week)
- Note: physical service exemption (Guidelines 3.1.3) → Razorpay is allowed

---

 WEEK 3: Launch + Marketing

 Day 15-16: Partner Acquisition (Parallel from Day 1)

 Target: 8-12 gyms (2-3 per city)

 Playbook:

- Bengaluru/Mysore: Walk into independent gyms in Koramangala, HSR, Indiranagar, JP Nagar
- Chennai/Coimbatore: Google Maps → call → WhatsApp video demo
- Pitch: "Your 9-12 PM slots are empty. We send paying customers. Zero cost — we take 20%
  commission on bookings we bring."
- Sweetener: 0% commission first month + "Founding Partner" badge + featured placement

 Onboarding per gym (~15 min):

1. Admin creates gym via admin portal
2. Upload 3-5 photos
3. Set owner's phone → partner auto-detected on first login

 Day 16-18: Soft Launch

1. Day 16: Internal test — 5-10 friends make real bookings at real gyms
2. Day 17: Closed beta — 50-100 users via WhatsApp
3. Day 19: Public launch only after zero payment/booking bugs confirmed

 Day 17-21: Marketing (Zero Budget)

 Instagram Reels (highest ROI for 21-35 urban fitness demographic):

- "I visited 5 gyms in Bengaluru for ₹175 each" (POV workout reel)
- "Why I quit my ₹3000/month gym membership" (storytelling)
- "The app that gym owners don't want you to know about" (curiosity hook)
- Post 3-4 reels/week targeting fitness + city lifestyle hashtags

 WhatsApp:

- Personal network + status updates
- Ask partner gyms to share with existing members
- College WhatsApp groups (engineering colleges in target cities)

 Reddit/Twitter:

- r/bangalore, r/chennai, r/india fitness threads
- "I built an app that lets you use any gym without a membership" (founder story)

 Google Maps SEO:

- Partner gyms add "Available on GymFlex for day passes" to their Google Maps description

---

 Deferred to Post-Launch

 These are NOT needed for initial launch:

- Push notifications (users check QR by opening app)
- Referral system (organic growth first, add in Week 4)
- Map view discovery (list view + search works fine)
- Dynamic pricing
- Payout automation (manual bank transfers fine for <100 bookings/month)
- EAS Update / OTA updates (expo-updates not configured)
- Multi-photo carousel on gym detail

---

 Non-Dev Tasks to Start on Day 1 (Parallel)

 ┌──────────────────────────────────────┬─────────────────────────────┬─────────────────────────┐
 │                 Task                 │          Timeline           │       Why urgent        │
 ├──────────────────────────────────────┼─────────────────────────────┼─────────────────────────┤
 │ Apply for Apple Developer Program    │ Takes 24-48h to verify      │ Blocks iOS build        │
 │ ($99)                                │                             │                         │
 ├──────────────────────────────────────┼─────────────────────────────┼─────────────────────────┤
 │ Start Razorpay KYC for live mode     │ Takes 2-5 business days     │ Blocks real payments    │
 ├──────────────────────────────────────┼─────────────────────────────┼─────────────────────────┤
 │ Begin gym partner outreach in        │ Need supply before demand   │ Need min 3 gyms to      │
 │ Bengaluru                            │                             │ launch                  │
 ├──────────────────────────────────────┼─────────────────────────────┼─────────────────────────┤
 │ Draft privacy policy + ToS           │ Required for store          │ Can use templates       │
 │                                      │ submission                  │                         │
 └──────────────────────────────────────┴─────────────────────────────┴─────────────────────────┘

---

 Risk Assessment

 ┌────────────────────────────────────┬─────────────┬───────────────────────────────────────────┐
 │                Risk                │ Probability │                Mitigation                 │
 ├────────────────────────────────────┼─────────────┼───────────────────────────────────────────┤
 │ Razorpay KYC takes >5 days         │ Medium      │ Start Day 1. Use test mode for dev.       │
 │                                    │             │ Fallback: Cashfree                        │
 ├────────────────────────────────────┼─────────────┼───────────────────────────────────────────┤
 │ Apple Dev enrollment delayed       │ Medium      │ Launch Android first if needed            │
 ├────────────────────────────────────┼─────────────┼───────────────────────────────────────────┤
 │ App Store rejection                │ Medium      │ Provide test credentials in review notes. │
 │                                    │             │  Explain physical service exemption       │
 ├────────────────────────────────────┼─────────────┼───────────────────────────────────────────┤
 │ react-native-razorpay + Expo SDK   │ Medium      │ Test Day 2. Fallback: WebView checkout    │
 │ 54 compat issues                   │             │                                           │
 ├────────────────────────────────────┼─────────────┼───────────────────────────────────────────┤
 │ Not enough gym partners            │ Medium      │ Start outreach Day 1. Need min 3 in       │
 │                                    │             │ Bengaluru                                 │
 └────────────────────────────────────┴─────────────┴───────────────────────────────────────────┘

---

 Verification Plan

1. Payment: Complete a test payment end-to-end (Razorpay test mode → booking created → QR
   generated)
2. Security: Attempt to read another user's bookings via Supabase API with anon key → should fail
3. QR: Generate a QR token, scan it with partner app → booking marked as "used". Scan again →"Already checked in" error
4. Stores: Install production build from Play Store internal testing track. Walk through entireconsumer + partner flow
5. Cross-device: Book on Android consumer → verify booking appears on iOS partner dashboard
