// validate-qr Edge Function
// Validates a QR token (v1 = legacy btoa, v2 = HMAC-SHA256) and marks the booking as used.
// Called by the gym-partner QR scanner.
//
// Required secrets: QR_HMAC_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (auto-injected)
//
// Request  POST /functions/v1/validate-qr
// Body     { token: string, gymId: string }
// Response { success: true, message, userName, passType } | { error }

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const QR_HMAC_SECRET = Deno.env.get('QR_HMAC_SECRET')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    const { token, gymId } = await req.json();

    if (!token || !gymId) {
      return json({ error: 'token and gymId are required' }, 400);
    }

    // ── Decode QR token ────────────────────────────────────────────────────
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(atob(token));
    } catch {
      return json({ error: 'Invalid QR code' }, 400);
    }

    const { bookingId, gymId: tokenGymId, expiresAt, sig, v } = payload as {
      bookingId: string;
      gymId: string;
      expiresAt: string;
      sig?: string;
      v: number;
    };

    // ── Gym ownership check ────────────────────────────────────────────────
    if (tokenGymId && tokenGymId !== gymId) {
      return json({ error: 'This pass is for a different gym' }, 403);
    }

    // ── HMAC verification for v2 tokens ────────────────────────────────────
    if (v === 2) {
      if (!sig) {
        return json({ error: 'Invalid QR: missing signature' }, 400);
      }
      const expected = await hmacHex(QR_HMAC_SECRET, `${bookingId}|${tokenGymId}|${expiresAt}`);
      if (expected !== sig) {
        console.warn('[validate-qr] HMAC mismatch for booking:', bookingId);
        return json({ error: 'Invalid QR: signature mismatch' }, 400);
      }
    }

    // ── Expiry check ───────────────────────────────────────────────────────
    if (expiresAt && new Date(expiresAt) < new Date()) {
      return json({ error: 'Pass expired' }, 200 );
      // Note: returning 200 so the scanner can show the message gracefully
    }

    // ── DB lookup ─────────────────────────────────────────────────────────
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: booking, error: fetchError } = await supabase
      .from('gym_bookings')
      .select('id, status, user_name, pass_type, gym_id')
      .eq('id', bookingId)
      .single();

    if (fetchError || !booking) {
      return json({ error: 'QR not recognized' }, 200);
    }

    // Secondary gym check via DB record (extra security)
    if (booking.gym_id !== gymId) {
      return json({ error: 'This pass is for a different gym' }, 200);
    }

    if (booking.status === 'used') {
      return json({ error: 'Already used', userName: booking.user_name }, 200);
    }
    if (booking.status === 'expired') {
      return json({ error: 'Pass expired', userName: booking.user_name }, 200);
    }

    // ── Mark as used ──────────────────────────────────────────────────────
    const usedAt = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('gym_bookings')
      .update({ status: 'used', used_at: usedAt })
      .eq('id', bookingId);

    if (updateError) {
      console.error('[validate-qr] update error:', updateError.message);
      return json({ error: 'Failed to mark booking as used' }, 500);
    }

    return json({
      success: true,
      message: 'Entry granted!',
      userName: booking.user_name,
      passType: booking.pass_type,
    });
  } catch (e) {
    console.error('[validate-qr] Exception:', e);
    return json({ error: 'Internal server error' }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}
