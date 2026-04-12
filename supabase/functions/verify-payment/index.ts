// verify-payment Edge Function
// 1. Verifies Razorpay payment signature (HMAC-SHA256)
// 2. Generates a secure QR token (HMAC-SHA256, not btoa)
// 3. Inserts the booking record into gym_bookings using service role
//
// Required Supabase secrets:
//   RAZORPAY_KEY_SECRET   — for signature verification
//   QR_HMAC_SECRET        — random 32+ char string for QR token signing
//                           generate with: openssl rand -hex 32
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically by Supabase.
//
// Request  POST /functions/v1/verify-payment
// Body     {
//   razorpayOrderId, razorpayPaymentId, razorpaySignature,
//   bookingId, gymId, passType, passName, amount,
//   userPhone, userName, expiresAt
// }
// Response { success: true, bookingId, qrToken } | { error }

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const RAZORPAY_KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET')!;
const QR_HMAC_SECRET = Deno.env.get('QR_HMAC_SECRET')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ── HMAC-SHA256 using Web Crypto (Deno built-in, no third-party dep) ──────────

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Generates a QR token that can be verified server-side without a DB lookup.
// Format: base64( JSON({ bookingId, gymId, expiresAt, sig, v }) )
// v:2 distinguishes HMAC tokens from the old btoa tokens (v:1).
async function generateQrToken(
  bookingId: string,
  gymId: string,
  expiresAt: string,
): Promise<string> {
  const sig = await hmacHex(QR_HMAC_SECRET, `${bookingId}|${gymId}|${expiresAt}`);
  return btoa(JSON.stringify({ bookingId, gymId, expiresAt, sig, v: 2 }));
}

// ── Main handler ──────────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      bookingId,
      gymId,
      passType,
      passName,
      amount,
      userPhone,
      userName,
      expiresAt,
    } = await req.json();

    // ── 1. Verify Razorpay signature ────────────────────────────────────────
    const expectedSig = await hmacHex(
      RAZORPAY_KEY_SECRET,
      `${razorpayOrderId}|${razorpayPaymentId}`,
    );

    if (expectedSig !== razorpaySignature) {
      console.warn('[verify-payment] Signature mismatch for order:', razorpayOrderId);
      return json({ error: 'Invalid payment signature' }, 400);
    }

    // ── 2. Generate secure QR token ─────────────────────────────────────────
    const qrToken = await generateQrToken(bookingId, gymId, expiresAt);

    // ── 3. Insert booking (service role bypasses RLS) ────────────────────────
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { error: insertError } = await supabase.from('gym_bookings').insert({
      id: bookingId,
      gym_id: gymId,
      user_phone: userPhone,
      user_name: userName,
      pass_name: passName,
      pass_type: passType,
      amount,
      qr_token: qrToken,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      status: 'paid',
      expires_at: expiresAt,
    });

    if (insertError) {
      console.error('[verify-payment] DB insert error:', insertError.message);
      return json({ error: 'Failed to record booking' }, 500);
    }

    return json({ success: true, bookingId, qrToken });
  } catch (e) {
    console.error('[verify-payment] Exception:', e);
    return json({ error: 'Internal server error' }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}
