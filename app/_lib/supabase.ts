"use client";

import { createClient } from "@supabase/supabase-js";

// One Supabase client for the whole site.
// Both values come from .env.local (on your PC) or Vercel's Environment Variables.
// The publishable key is safe to show in the browser: what it can do is limited
// by the policies in supabase/schema.sql.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing. Copy .env.example to .env.local, fill it in and restart npm run dev.",
  );
}

export const supabase = createClient(url, key);

// Supabase answers in English. These are the errors people will actually meet.
const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: "E-mel atau kata laluan tidak betul.",
  email_not_confirmed: "Sahkan e-mel anda dahulu melalui pautan yang dihantar kepada anda.",
  user_already_exists: "E-mel ini sudah didaftarkan. Sila log masuk.",
  email_exists: "E-mel ini sudah didaftarkan. Sila log masuk.",
  same_password: "Kata laluan baharu mesti berbeza daripada yang lama.",
  weak_password: "Kata laluan terlalu lemah. Gunakan kata laluan yang lebih panjang.",
  email_address_invalid: "Alamat e-mel ini tidak sah.",
  email_address_not_authorized: "E-mel belum dapat dihantar ke alamat ini. Hubungi pihak pengurusan.",
  over_email_send_rate_limit: "Terlalu banyak e-mel dihantar. Cuba lagi sebentar nanti.",
  over_request_rate_limit: "Terlalu banyak percubaan. Cuba lagi sebentar nanti.",
};

export function authErrorText(error: { code?: string }) {
  return (
    AUTH_ERRORS[error.code ?? ""] ??
    "Sambungan ke pelayan gagal. Semak internet anda dan cuba lagi."
  );
}
