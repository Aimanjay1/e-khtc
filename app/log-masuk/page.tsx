"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type SubmitEvent } from "react";
import { Button, LINK, Message, Sheet, TextInput } from "../_components/ui";
import { authErrorText, supabase } from "../_lib/supabase";
import { useAccount } from "../_lib/useAccount";

export default function LoginPage() {
  const router = useRouter();
  const { user, isStaff, loading } = useAccount();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Also covers people who arrive from the link in their confirmation email.
  useEffect(() => {
    if (!loading && user) router.replace(isStaff ? "/pengurusan" : "/profil");
  }, [loading, user, isStaff, router]);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setBusy(false);
    if (error) setError(authErrorText(error));
  }

  return (
    <Sheet narrow title="Log masuk">
      <form method="post" onSubmit={handleSubmit} className="mt-6 space-y-5">
        <TextInput label="E-mel" name="email" type="email" autoComplete="email" required />
        <TextInput
          label="Kata laluan"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        {error && <Message kind="error">{error}</Message>}
        <Button type="submit" disabled={busy}>
          {busy ? "Sedang log masuk…" : "Log masuk"}
        </Button>
      </form>
      <p className="mt-6">
        <Link href="/lupa-kata-laluan" className={LINK}>
          Lupa kata laluan?
        </Link>
      </p>
      <p className="mt-3">
        Belum ada akaun?{" "}
        <Link href="/daftar" className={LINK}>
          Daftar
        </Link>
      </p>
    </Sheet>
  );
}
