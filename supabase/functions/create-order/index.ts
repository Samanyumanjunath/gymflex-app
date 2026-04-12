// create-order Edge Function
// Creates a Razorpay order server-side so the key_secret never touches the client.
//
// Required Supabase secrets (set via Dashboard → Edge Functions → Secrets):
//   RAZORPAY_KEY_ID       — your Razorpay key id  (rzp_test_xxx / rzp_live_xxx)
//   RAZORPAY_KEY_SECRET   — your Razorpay secret  (never expose this to the app)
//
// Request  POST /functions/v1/create-order
// Body     { amount: number (INR), receipt: string (booking id) }
// Response { orderId, amount (paise), currency, keyId }

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';

const RAZORPAY_KEY_ID = Deno.env.get('RAZORPAY_KEY_ID')!;
const RAZORPAY_KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET')!;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    const { amount, receipt } = await req.json();

    if (!amount || !receipt) {
      return json({ error: 'amount and receipt are required' }, 400);
    }

    const auth = btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`);

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100), // INR → paise
        currency: 'INR',
        receipt,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('[create-order] Razorpay error:', res.status, err);
      return json({ error: 'Razorpay order creation failed' }, 502);
    }

    const order = await res.json();

    return json({
      orderId: order.id,
      amount: order.amount,   // already in paise
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID, // safe to return — client needs it for SDK init
    });
  } catch (e) {
    console.error('[create-order] Exception:', e);
    return json({ error: 'Internal server error' }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}
