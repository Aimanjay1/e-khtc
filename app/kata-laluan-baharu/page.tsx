"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { BUTTON, Button, Loading, Message, Sheet, TextInput } from "../_components/ui";
import { authErrorText, supabase } from "../_lib/supabase";
import { MIN_PASSWORD_LENGTH, useAccount } from "../_lib/useAccount";

// People arrive here from the link in the "forgot password" email, which
// signs them in.
export default function NewPasswordPage() {
  const router = useRouter();
  const { user, isStaff, loading } = useAccount();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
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
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(authErrorText(error));
    else router.replace(isStaff ? "/pengurusan" : "/profil");
  }

  if (loading) return <Loading />;
  if (!user) {
    return (
      <Sheet narrow title="Pautan ini tidak sah" intro="Pautan mungkin sudah tamat tempoh atau sudah digunakan.">
        <Link href="/lupa-kata-laluan" className={`${BUTTON} mt-6`}>
          Minta pautan baharu
        </Link>
      </Sheet>
    );
  }

  return (
    <Sheet narrow title="Kata laluan baharu" intro={user.email}>
      <form method="post" onSubmit={handleSubmit} className="mt-6 space-y-5">
        <TextInput
          label="Kata laluan baharu"
          hint={`Sekurang-kurangnya ${MIN_PASSWORD_LENGTH} aksara`}
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        <TextInput
          label="Ulang kata laluan baharu"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
        />
        {error && <Message kind="error">{error}</Message>}
        <Button type="submit" disabled={busy}>
          {busy ? "Sedang menyimpan…" : "Simpan kata laluan"}
        </Button>
      </form>
    </Sheet>
  );
}
