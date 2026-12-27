"use client";

import { useState, type SubmitEvent } from "react";
import { Button, Message, Sheet, TextInput } from "../_components/ui";
import { authErrorText, supabase } from "../_lib/supabase";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    setError(null);
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/kata-laluan-baharu`,
    });
    setBusy(false);
    if (error) setError(authErrorText(error));
    else setSentTo(email);
  }

  if (sentTo) {
    return (
      <Sheet narrow title="Semak e-mel anda">
        <p className="mt-4">
          Jika <strong className="break-words">{sentTo}</strong> sudah berdaftar, kami telah menghantar
          pautan untuk menetapkan kata laluan baharu.
        </p>
      </Sheet>
    );
  }

  return (
    <Sheet
      narrow
      title="Lupa kata laluan"
      intro="Kami akan menghantar pautan untuk menetapkan kata laluan baharu."
    >
      <form method="post" onSubmit={handleSubmit} className="mt-6 space-y-5">
        <TextInput label="E-mel" name="email" type="email" autoComplete="email" required />
        {error && <Message kind="error">{error}</Message>}
        <Button type="submit" disabled={busy}>
          {busy ? "Sedang menghantar…" : "Hantar pautan"}
        </Button>
      </form>
    </Sheet>
  );
}
