import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export const BUTTON =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded bg-brand px-6 py-3 font-bold text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60";
export const BUTTON_SECONDARY =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded border border-field px-6 py-3 font-bold text-brand hover:border-brand";
export const BUTTON_TEXT = "cursor-pointer py-2 text-sm underline underline-offset-4";
export const LINK = "font-bold text-brand underline underline-offset-4 hover:text-brand-dark";
export const INPUT =
  "min-h-12 w-full rounded border border-field bg-white px-3 py-2 text-base text-ink aria-invalid:border-2 aria-invalid:border-sulit";

// Forms use method="post" so that, if one is sent before the page has finished
// loading, passwords and IC numbers do not end up in the address bar.
export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={BUTTON} />;
}

// The white page everything is written on. "sulit" adds the confidential mark.
export function Sheet({
  title,
  intro,
  sulit,
  narrow,
  children,
}: {
  title: string;
  intro?: ReactNode;
  sulit?: boolean;
  narrow?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`mx-auto bg-sheet px-5 py-7 sm:px-10 sm:py-10 ${narrow ? "max-w-md" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-3xl leading-tight font-bold text-balance break-words">{title}</h1>
        {sulit && (
          <span className="shrink-0 border-2 border-sulit px-3 py-1 text-lg font-bold tracking-wider text-sulit">
            SULIT
          </span>
        )}
      </div>
      {intro && <div className="mt-3 max-w-prose text-ink-muted">{intro}</div>}
      {children}
    </div>
  );
}

// One part of the form or profile: title on the left, contents on the right.
export function SheetSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-8 grid gap-5 border-t border-rule pt-6 md:grid-cols-[11rem_1fr] md:gap-8">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function TextInput({
  label,
  hint,
  ...props
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block font-bold">
      {label}
      {hint && <span className="block text-sm font-normal text-ink-muted">{hint}</span>}
      <input {...props} className={`${INPUT} mt-1 font-normal`} />
    </label>
  );
}

export function SelectInput({
  label,
  name,
  options,
}: {
  label: string;
  name: string;
  options: string[];
}) {
  return (
    <label className="block font-bold">
      {label}
      <select name={name} required className={`${INPUT} mt-1 font-normal`}>
        <option value="">Pilih</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export function Message({ kind, children }: { kind: "error" | "info"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded px-4 py-3 ${kind === "error" ? "bg-sulit-soft text-sulit" : "bg-page text-ink"}`}
    >
      {children}
    </p>
  );
}

const BADGE_COLOURS = { ok: "text-ok", wait: "text-wait", alert: "text-sulit" };

export function Badge({ kind, children }: { kind: keyof typeof BADGE_COLOURS; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded border border-current px-2 text-sm font-bold whitespace-nowrap ${BADGE_COLOURS[kind]}`}
    >
      {children}
    </span>
  );
}

export function Loading() {
  return <p className="py-16 text-center text-ink-muted">Memuatkan…</p>;
}
