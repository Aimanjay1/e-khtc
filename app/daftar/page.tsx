"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { Button, LINK, Message, Sheet, TextInput } from "../_components/ui";
import { authErrorText, supabase } from "../_lib/supabase";
import { MIN_PASSWORD_LENGTH } from "../_lib/useAccount";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setError(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Kata laluan mesti sekurang-kurangnya ${MIN_PASSWORD_LENGTH} aksara.`);
      return;
    }
    if (password !== form.get("confirm")) {
      setError("Kedua-dua kata laluan tidak sama.");
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/log-masuk` },
    });
    setBusy(false);

    if (error) setError(authErrorText(error));
    // "Confirm email" is off in Supabase: already signed in, go to the form.
    else if (data.session) router.push("/permohonan");
    // "Confirm email" is on: Supabase sent a link.
    else setSentTo(email);
  }

  if (sentTo) {
    return (
      <Sheet narrow title="Semak e-mel anda">
        <p className="mt-4">
          Kami telah menghantar pautan pengesahan ke <strong className="break-words">{sentTo}</strong>.
          Tekan pautan itu untuk mula mengisi borang permohonan.
        </p>
      </Sheet>
    );
  }

  return (
    <Sheet narrow title="Daftar akaun" intro="Selepas ini, anda akan mengisi borang permohonan ahli.">
      <form method="post" onSubmit={handleSubmit} className="mt-6 space-y-5">
        <TextInput label="E-mel" name="email" type="email" autoComplete="email" required />
        <TextInput
          label="Kata laluan"
          hint={`Sekurang-kurangnya ${MIN_PASSWORD_LENGTH} aksara`}
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        <TextInput
          label="Ulang kata laluan"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
        />
        {error && <Message kind="error">{error}</Message>}
        <Button type="submit" disabled={busy}>
          {busy ? "Sedang mendaftar…" : "Daftar"}
        </Button>
      </form>
      <p className="mt-6">
        Sudah ada akaun?{" "}
        <Link href="/log-masuk" className={LINK}>
          Log masuk
        </Link>
      </p>
    </Sheet>
  );
}
