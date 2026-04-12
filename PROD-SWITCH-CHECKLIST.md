# GymFlex — Demo → Production Switch Checklist

Complete these steps **before going live** (Day 19). Takes ~2-3 hours if Supabase project is already created.

---

## Step 1: Create & Set Up Production Supabase Project

1. Go to supabase.com → New Project → name it `gymflex-prod`
2. Run these SQL scripts **in order** in the SQL Editor:

```
1. 001_schema.sql
2. (Run the snippet below — replaces 002 without open policies)
3. 003_grant_permissions.sql
4. 004_gym_bookings.sql
5. 006_user_roles.sql
6. 007_add_slot_enabled.sql
7. 009_storage_policies.sql
8. 011_bookings_razorpay.sql      ← adds razorpay columns
9. 012_production_schema.sql      ← PostGIS + gyms_within_radius()
10. 010_production_rls.sql        ← LOCKS DOWN all open policies
```

**Step 2 snippet** (run instead of `002_fix_gyms_for_demo.sql`):
```sql
ALTER TABLE public.gyms DROP CONSTRAINT IF EXISTS gyms_owner_id_fkey;
ALTER TABLE public.gyms ALTER COLUMN owner_id TYPE text USING owner_id::text;
ALTER TABLE public.gyms ALTER COLUMN owner_id DROP NOT NULL;
ALTER TABLE public.gyms ALTER COLUMN lat DROP NOT NULL;
ALTER TABLE public.gyms ALTER COLUMN lng DROP NOT NULL;
DROP TABLE IF EXISTS public.admin_onboarded_gyms CASCADE;
```

**Skip these (demo only):** `005_seed_gyms.sql`, `008_seed_demo_data.sql`, `013_seed_demo_gyms.sql`

3. Create `gym-photos` storage bucket:
   - Storage → New Bucket → name: `gym-photos` → toggle Public → Create

4. Set your phone as admin:
   ```sql
   -- Log in via the app first so your users row exists, then:
   UPDATE users SET role = 'admin' WHERE phone = '+91XXXXXXXXXX';
   ```

---

## Step 2: Set Production Supabase Secrets (Edge Functions)

In the prod Supabase project → Settings → Edge Functions → Add these secrets:

| Secret name | Value | Notes |
|-------------|-------|-------|
| `RAZORPAY_KEY_ID` | `rzp_live_XXXXXXXXXX` | Switch from test to live key |
| `RAZORPAY_KEY_SECRET` | `your_live_secret` | Never put this in app code |
| `QR_HMAC_SECRET` | (random 32+ char string) | Run: `openssl rand -hex 32` |

> `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically — don't add them.

Deploy the Edge Functions to prod:
```bash
supabase functions deploy create-order --project-ref YOUR_PROD_PROJECT_REF
supabase functions deploy verify-payment --project-ref YOUR_PROD_PROJECT_REF
```

---

## Step 3: Switch App to Production Credentials

### For local dev/testing against prod:

Update `.env`:
```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROD_PROJECT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=your_prod_anon_key_here
```

### For EAS production build (recommended — credentials never in git):

1. Set EAS secrets (run once):
```bash
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR_PROD_PROJECT_ID.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_KEY --value "your_prod_anon_key_here"
```

2. The `production` profile in `eas.json` already reads these automatically.

3. Build:
```bash
eas build --platform android --profile production   # → AAB for Play Store
eas build --platform ios --profile production       # → IPA for App Store
```

---

## Step 4: Razorpay Live Mode

1. Razorpay Dashboard → Settings → API Keys → Generate Live Mode Keys
2. Add `rzp_live_XXXXXXXXXX` key_id and secret to Supabase Edge Function secrets (Step 2 above)
3. In `app/(consumer)/checkout.tsx` — the `Razorpay.open()` call uses the `keyId` returned by `create-order`, so switching the secret in Supabase automatically switches to live mode — no app code change needed.

---

## Step 5: Final Verification Checklist

Run through this before pressing "Go Live":

- [ ] Log in with real phone on prod build → OTP works
- [ ] Admin can onboard a gym → gym appears for consumer
- [ ] Consumer can browse gyms → location-based filtering works
- [ ] Consumer taps "Book Now" → Razorpay payment sheet opens (live mode)
- [ ] Complete a real ₹1 test payment → booking appears in history
- [ ] QR code shows → partner can scan and mark used
- [ ] Partner dashboard shows booking in real-time
- [ ] Attempt to scan QR from a different gym → "This pass is for a different gym" error
- [ ] Try reading another user's bookings via Supabase anon key → blocked by RLS

---

## Quick Reference — Project Credentials

| | Demo | Production |
|--|------|------------|
| Supabase URL | Current `.env` value | From prod project settings |
| Supabase anon key | Current `.env` value | From prod project settings |
| Razorpay key | `rzp_test_xxx` | `rzp_live_xxx` |
| Edge Functions | Deployed to demo project | Deploy to prod project |

---

## Rollback Plan

If something goes wrong post-launch:
1. Revert `.env` to demo credentials (or revert EAS secrets)
2. Rebuild and re-submit as a hotfix version
3. Demo project data is preserved — use it as a staging environment going forward
