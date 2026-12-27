"use client";

import { useState, type SubmitEvent } from "react";
import { BUTTON_TEXT, Button, INPUT, Loading, Message, Sheet, SheetSection, TextInput } from "../_components/ui";
import { shrinkImage, useFileLinks } from "../_lib/files";
import { PAYMENT_QR_PATH, formatMoney } from "../_lib/records";
import { supabase } from "../_lib/supabase";
import { useRequireAccount } from "../_lib/useAccount";

type Notice = { kind: "error" | "info"; text: string } | null;

// Staff only: charge a fee to every member, and set the payment QR code.
export default function FeesPage() {
  const { user, isStaff, loading } = useRequireAccount();
  if (loading || !user) return <Loading />;
  if (!isStaff) return <Sheet title="Halaman ini untuk pihak pengurusan sahaja" />;

  return (
    <Sheet
      title="Yuran"
      intro="Untuk menanda yuran sebagai dibayar atau menyemak resit, buka profil ahli dari senarai ahli."
    >
      <SheetSection title="Yuran untuk semua ahli">
        <ChargeForm />
      </SheetSection>
      <SheetSection title="Kod QR pembayaran" hint="Kod ini dipaparkan kepada ahli yang ada yuran belum dibayar.">
        <QrForm />
      </SheetSection>
    </Sheet>
  );
}

function ChargeForm() {
  const [charge, setCharge] = useState<{ title: string; amount: number } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setNotice(null);
    setCharge({ title: String(form.get("title")).trim(), amount: Number(form.get("amount")) });
  }

  async function confirm() {
    if (!charge) return;
    setBusy(true);
    const { data, error } = await supabase.rpc("charge_all_members", {
      fee_title: charge.title,
      fee_amount: charge.amount,
    });
    setBusy(false);
    setCharge(null);
    setNotice(
      error
        ? { kind: "error", text: "Yuran tidak dapat ditambah. Semak internet anda dan cuba lagi." }
        : { kind: "info", text: `“${charge.title}” ditambah untuk ${data} ahli.` },
    );
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="space-y-5">
      <fieldset disabled={charge !== null} className="grid items-end gap-x-6 gap-y-5 sm:grid-cols-2">
        <TextInput
          label="Nama yuran"
          hint="Contohnya: Yuran Januari 2027"
          name="title"
          autoComplete="off"
          required
        />
        <TextInput
          label="Jumlah (RM)"
          name="amount"
          type="number"
          min={0.01}
          max={999999}
          step={0.01}
          required
        />
      </fieldset>
      <p className="text-sm text-ink-muted">
        Ahli yang sudah ada yuran dengan nama yang sama tidak akan dikenakan sekali lagi.
      </p>
      {notice && <Message kind={notice.kind}>{notice.text}</Message>}
      {charge ? (
        <div className="space-y-4 border border-rule p-5">
          <p>
            Tambah <strong>{charge.title}</strong> sebanyak <strong>{formatMoney(charge.amount)}</strong>{" "}
            untuk semua ahli?
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Button type="button" disabled={busy} onClick={confirm}>
              {busy ? "Sedang menambah…" : "Ya, tambah"}
            </Button>
            <button
              type="button"
              onClick={() => setCharge(null)}
              className={BUTTON_TEXT}
            >
              Batal
            </button>
          </div>
        </div>
      ) : (
        <Button type="submit">Tambah yuran</Button>
      )}
    </form>
  );
}

function QrForm() {
  const saved = useFileLinks("payment", [PAYMENT_QR_PATH])[PAYMENT_QR_PATH];
  const [replaced, setReplaced] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const shown = replaced ?? saved;

  async function upload(file: File) {
    setNotice(null);
    const image = await shrinkImage(file, 1200);
    if (!image) {
      setNotice({ kind: "error", text: "Fail ini tidak dapat dibuka. Pilih gambar JPG atau PNG." });
      return;
    }
    const { error } = await supabase.storage
      .from("payment")
      .upload(PAYMENT_QR_PATH, image, { upsert: true, cacheControl: "0" });
    if (error) {
      setNotice({ kind: "error", text: "Kod QR tidak dapat disimpan. Semak internet anda dan cuba lagi." });
      return;
    }
    setReplaced(URL.createObjectURL(image));
    setNotice({
      kind: "info",
      text: "Kod QR disimpan. Imbas sekali dengan aplikasi bank untuk memastikan nama penerima betul.",
    });
  }

  return (
    <div className="space-y-5">
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element -- a private file, not a site image
        <img src={shown} alt="Kod QR pembayaran semasa" className="w-56 max-w-full border border-rule" />
      ) : (
        <p>Belum ada kod QR. Muat naik kod DuitNow QR rasmi KHTC Kelantan.</p>
      )}
      <label className="block font-bold">
        {shown ? "Ganti kod QR" : "Muat naik kod QR"}
        <span className="block text-sm font-normal text-ink-muted">Gambar JPG atau PNG</span>
        <input
          type="file"
          accept="image/jpeg,image/png"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
          className={`${INPUT} mt-1 font-normal`}
        />
      </label>
      {notice && <Message kind={notice.kind}>{notice.text}</Message>}
    </div>
  );
}
