"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import {
  BUTTON_SECONDARY,
  Button,
  INPUT,
  Loading,
  Message,
  Sheet,
  SheetSection,
} from "../_components/ui";
import {
  FIELDS,
  SECTIONS,
  cleanValue,
  fieldError,
  today,
  type Field,
  type Profile,
  type Values,
} from "../_lib/fields";
import { supabase } from "../_lib/supabase";
import { useRequireAccount } from "../_lib/useAccount";
import { useProfile } from "../_lib/useProfile";

// The membership form. Sending it creates the profile. For someone who already
// has a profile, the same form edits it.
export default function ApplicationPage() {
  const { user, loading } = useRequireAccount();
  const { profile, failed, loading: profileLoading } = useProfile(user?.id);

  if (loading || !user || profileLoading) return <Loading />;
  if (failed) {
    return <Message kind="error">Borang tidak dapat dimuatkan. Muat semula halaman ini.</Message>;
  }
  return <ApplicationForm key={user.id} userId={user.id} email={user.email ?? ""} profile={profile} />;
}

function ApplicationForm({
  userId,
  email,
  profile,
}: {
  userId: string;
  email: string;
  profile: Profile | null;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(() =>
    Object.fromEntries(FIELDS.map((field) => [field.name, profile?.[field.name] ?? ""])),
  );
  const [agreed, setAgreed] = useState(profile !== null);
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const invalid = FIELDS.filter((field) => fieldError(field, values[field.name]));

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setShowErrors(true);
    if (invalid.length > 0) {
      document.getElementById(invalid[0].name)?.focus();
      return;
    }
    if (!agreed) {
      document.getElementById("agreed")?.focus();
      return;
    }

    setBusy(true);
    const row = Object.fromEntries(
      FIELDS.map((field) => [field.name, cleanValue(field, values[field.name])]),
    );
    const { error } = await supabase.from("profiles").upsert({ ...row, user_id: userId, email });
    if (error) {
      setBusy(false);
      // 23505: another profile already has this IC number.
      setError(
        error.code === "23505"
          ? "Borang tidak dapat disimpan dengan no. kad pengenalan ini. Semak nombor itu, atau hubungi pihak pengurusan."
          : "Borang tidak dapat disimpan. Jawapan anda masih ada di sini. Semak internet anda dan cuba lagi.",
      );
      return;
    }
    router.push("/profil");
  }

  return (
    <Sheet
      sulit
      title={profile ? "Kemas kini profil" : "Borang permohonan ahli"}
      intro={
        profile
          ? "Semua ruangan masih wajib diisi."
          : "Semua ruangan wajib diisi. Profil anda diwujudkan sebaik sahaja borang yang lengkap dihantar."
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        {SECTIONS.map((section) => (
          <SheetSection key={section.title} title={section.title}>
            <div className="grid items-end gap-x-6 gap-y-5 sm:grid-cols-2">
              {section.fields.map((field) => (
                <FormField
                  key={field.name}
                  field={field}
                  value={values[field.name]}
                  error={showErrors ? fieldError(field, values[field.name]) : null}
                  onChange={(value) => setValues((old) => ({ ...old, [field.name]: value }))}
                />
              ))}
            </div>
          </SheetSection>
        ))}

        <SheetSection title="Pengakuan">
          <div className="space-y-5">
            <label className="flex items-start gap-3">
              <input
                id="agreed"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                aria-invalid={showErrors && !agreed}
                aria-describedby={showErrors && !agreed ? "agreed-error" : undefined}
                className="mt-0.5 size-5 shrink-0 accent-brand"
              />
              <span>
                Saya mengaku maklumat ini benar dan bersetuju ia disimpan serta dilihat oleh pihak
                pengurusan KHTC Kelantan.
              </span>
            </label>
            {showErrors && !agreed && (
              <p id="agreed-error" className="text-sm text-sulit">
                Tandakan kotak ini untuk menghantar borang.
              </p>
            )}
            {error && <Message kind="error">{error}</Message>}
            <div className="flex flex-wrap items-center gap-4">
              <Button type="submit" disabled={busy}>
                {busy ? "Sedang menyimpan…" : profile ? "Simpan perubahan" : "Hantar borang"}
              </Button>
              {profile && (
                <Link href="/profil" className={BUTTON_SECONDARY}>
                  Batal
                </Link>
              )}
              <p role="status" className="text-ink-muted">
                {invalid.length === 0
                  ? "Semua ruangan lengkap."
                  : `${invalid.length} daripada ${FIELDS.length} ruangan belum lengkap.`}
              </p>
            </div>
          </div>
        </SheetSection>
      </form>
    </Sheet>
  );
}

function FormField({
  field,
  value,
  error,
  onChange,
}: {
  field: Field;
  value: string;
  error: string | null;
  onChange: (value: string) => void;
}) {
  const hintId = `${field.name}-hint`;
  const errorId = `${field.name}-error`;
  const shared = {
    id: field.name,
    name: field.name,
    value,
    required: true,
    autoComplete: field.autoComplete ?? "off",
    "aria-invalid": error !== null,
    "aria-describedby":
      [field.hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };

  return (
    <div className={`self-start ${field.wide ? "sm:col-span-2" : ""}`}>
      <label htmlFor={field.name} className="font-bold">
        {field.label}
      </label>
      <div className="mt-1">
        {field.type === "select" ? (
          <select {...shared} className={INPUT}>
            <option value="">Pilih</option>
            {field.options?.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        ) : field.type === "textarea" ? (
          <textarea {...shared} rows={3} className={INPUT} />
        ) : (
          <input
            {...shared}
            type={field.type ?? "text"}
            inputMode={field.digitsOnly && field.type !== "tel" ? "numeric" : undefined}
            max={field.type === "date" ? today() : undefined}
            className={INPUT}
          />
        )}
      </div>
      {field.hint && (
        <p id={hintId} className="mt-1 text-sm text-ink-muted">
          {field.hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-sulit">
          {error}
        </p>
      )}
    </div>
  );
}
