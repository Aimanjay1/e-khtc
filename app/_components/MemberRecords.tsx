"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { formatDate, today } from "../_lib/fields";
import { shrinkImage, useFileLinks } from "../_lib/files";
import {
  ASSESSMENT_ASPECTS,
  PAYMENT_QR_PATH,
  UPDATE_CATEGORIES,
  formatMoney,
  latestMarks,
  type Assessment,
  type Fee,
  type Update,
} from "../_lib/records";
import { supabase } from "../_lib/supabase";
import {
  BUTTON_SECONDARY,
  BUTTON_TEXT,
  Badge,
  INPUT,
  LINK,
  Loading,
  Message,
  SelectInput,
  SheetSection,
  TextInput,
} from "./ui";

type Records = { updates: Update[]; assessments: Assessment[]; fees: Fee[] };
type SectionProps<T> = { userId: string; staff: boolean; rows: T[]; reload: () => void };

const SAVE_FAILED = "Tidak dapat disimpan. Semak internet anda dan cuba lagi.";

async function loadRecords(userId: string): Promise<Records | null> {
  const [updates, assessments, fees] = await Promise.all([
    supabase.from("updates").select("*").eq("user_id", userId).order("id", { ascending: false }),
    supabase
      .from("assessments")
      .select("*")
      .eq("user_id", userId)
      .order("assessed_on", { ascending: false })
      .order("id", { ascending: false }),
    supabase.from("fees").select("*").eq("user_id", userId).order("id", { ascending: false }),
  ]);
  if (updates.error || assessments.error || fees.error) return null;
  return { updates: updates.data, assessments: assessments.data, fees: fees.data };
}

// Updates, marks and fees for one member. Staff can add and remove them; the
// member can read them, pay and send receipts.
export default function MemberRecords({
  userId,
  code,
  staff,
}: {
  userId: string;
  code: string;
  staff: boolean;
}) {
  const [records, setRecords] = useState<Records | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    loadRecords(userId).then((loaded) => {
      if (!current) return;
      setFailed(loaded === null);
      if (loaded) setRecords(loaded);
    });
    return () => {
      current = false;
    };
  }, [userId, version]);

  if (failed) {
    return (
      <div className="mt-8">
        <Message kind="error">Rekod tidak dapat dimuatkan. Muat semula halaman ini.</Message>
      </div>
    );
  }
  if (!records) return <Loading />;

  const shared = { userId, staff, reload: () => setVersion((old) => old + 1) };
  return (
    <>
      <Updates {...shared} rows={records.updates} />
      <Assessments {...shared} rows={records.assessments} />
      <Fees {...shared} rows={records.fees} code={code} />
    </>
  );
}

function Updates({ userId, staff, rows, reload }: SectionProps<Update>) {
  return (
    <SheetSection title="Kemas kini semasa">
      {staff && (
        <AddForm
          table="updates"
          userId={userId}
          button="Tambah kemas kini"
          reload={reload}
          readValues={(form) => ({ category: form.get("category"), note: form.get("note") })}
        >
          <SelectInput label="Kategori" name="category" options={UPDATE_CATEGORIES} />
          <label className="block font-bold sm:col-span-2">
            Catatan
            <span className="block text-sm font-normal text-ink-muted">
              Ahli boleh membaca catatan ini
            </span>
            <textarea name="note" rows={3} required className={`${INPUT} mt-1 font-normal`} />
          </label>
        </AddForm>
      )}
      {rows.length === 0 ? (
        <p className="text-ink-muted">Belum ada kemas kini.</p>
      ) : (
        <ul className="divide-y divide-rule">
          {rows.map((row) => (
            <li key={row.id} className="py-4 first:pt-0">
              <p className="text-sm text-ink-muted">
                {formatDate(row.created_at)}, {row.category}
              </p>
              <p className="mt-1 break-words whitespace-pre-line">{row.note}</p>
              <p className="mt-1 text-sm text-ink-muted">Direkod oleh {row.recorded_by}</p>
              {staff && <RemoveButton table="updates" id={row.id} name={row.note} reload={reload} />}
            </li>
          ))}
        </ul>
      )}
    </SheetSection>
  );
}

function Assessments({ userId, staff, rows, reload }: SectionProps<Assessment>) {
  const latest = latestMarks(rows);
  const average = Math.round(latest.reduce((sum, { mark }) => sum + mark, 0) / latest.length);

  return (
    <SheetSection title="Pemarkahan dan penilaian">
      {staff && (
        <AddForm
          table="assessments"
          userId={userId}
          button="Tambah penilaian"
          reload={reload}
          readValues={(form) => ({
            aspect: form.get("aspect"),
            mark: Number(form.get("mark")),
            assessed_on: form.get("assessed_on"),
            comment: String(form.get("comment")).trim(),
          })}
        >
          <SelectInput label="Aspek" name="aspect" options={ASSESSMENT_ASPECTS} />
          <TextInput label="Markah (0 hingga 100)" name="mark" type="number" min={0} max={100} required />
          <TextInput
            label="Tarikh penilaian"
            name="assessed_on"
            type="date"
            defaultValue={today()}
            max={today()}
            required
          />
          <TextInput label="Ulasan (tidak wajib)" name="comment" autoComplete="off" />
        </AddForm>
      )}
      {rows.length === 0 ? (
        <p className="text-ink-muted">Belum ada penilaian.</p>
      ) : (
        <>
          <p>
            Purata semasa <strong>{average}%</strong>, dikira daripada markah terkini setiap aspek.
          </p>
          <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {latest.map(({ aspect, mark }) => (
              <div key={aspect}>
                <div className="flex justify-between">
                  <dt>{aspect}</dt>
                  <dd className="font-bold">{mark}%</dd>
                </div>
                <div aria-hidden className="mt-1 h-1.5 bg-page">
                  <div className="h-full bg-brand" style={{ width: `${mark}%` }} />
                </div>
              </div>
            ))}
          </dl>
          <h3 className="mt-6 font-bold">Rekod penilaian</h3>
          <ul className="divide-y divide-rule">
            {rows.map((row) => (
              <li key={row.id} className="py-3">
                <div className="flex justify-between gap-4">
                  <p>
                    {row.aspect}
                    <span className="block text-sm text-ink-muted">
                      {formatDate(row.assessed_on)}, {row.recorded_by}
                    </span>
                  </p>
                  <p className="font-bold">{row.mark}</p>
                </div>
                {row.comment && <p className="mt-1 break-words">{row.comment}</p>}
                {staff && (
                  <RemoveButton
                    table="assessments"
                    id={row.id}
                    name={`${row.aspect}, ${row.mark}`}
                    reload={reload}
                  />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </SheetSection>
  );
}

function Fees({ userId, staff, rows, reload, code }: SectionProps<Fee> & { code: string }) {
  const [error, setError] = useState<string | null>(null);
  const receipts = useFileLinks(
    "receipts",
    rows.flatMap((fee) => fee.receipt_path ?? []),
  );
  const unpaid = rows.filter((fee) => !fee.paid_on);
  const total = unpaid.reduce((sum, fee) => sum + fee.amount, 0);

  async function setPaid(fee: Fee, paid_on: string | null) {
    setError(null);
    const { error } = await supabase.from("fees").update({ paid_on }).eq("id", fee.id);
    if (error) setError(SAVE_FAILED);
    else reload();
  }

  return (
    <SheetSection title="Yuran">
      {staff && (
        <AddForm
          table="fees"
          userId={userId}
          button="Tambah yuran"
          reload={reload}
          readValues={(form) => ({
            title: String(form.get("title")).trim(),
            amount: Number(form.get("amount")),
          })}
        >
          <TextInput
            label="Nama yuran"
            hint="Contohnya: Yuran Januari 2027"
            name="title"
            autoComplete="off"
            required
          />
          <TextInput
            label="Jumlah (RM)"
            hint="Untuk ahli ini sahaja"
            name="amount"
            type="number"
            min={0.01}
            max={999999}
            step={0.01}
            required
          />
        </AddForm>
      )}
      {error && <Message kind="error">{error}</Message>}
      {rows.length === 0 ? (
        <p className="text-ink-muted">Belum ada yuran.</p>
      ) : (
        <ul className="divide-y divide-rule">
          {rows.map((fee) => (
            <li key={fee.id} className="py-4 first:pt-0">
              <div className="flex justify-between gap-4">
                <p className="min-w-0 break-words">{fee.title}</p>
                <p className="font-bold">{formatMoney(fee.amount)}</p>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                {fee.paid_on ? (
                  <>
                    <Badge kind="ok">Dibayar</Badge>
                    <span className="text-sm text-ink-muted">{formatDate(fee.paid_on)}</span>
                  </>
                ) : fee.receipt_path ? (
                  <Badge kind="wait">Resit sedang disemak</Badge>
                ) : (
                  <Badge kind="alert">Belum dibayar</Badge>
                )}
                {fee.receipt_path && receipts[fee.receipt_path] && (
                  <a
                    href={receipts[fee.receipt_path]}
                    target="_blank"
                    rel="noreferrer"
                    className={`${LINK} text-sm`}
                  >
                    Lihat resit
                  </a>
                )}
              </div>
              {staff && (
                <div className="flex flex-wrap gap-x-5">
                  <button
                    type="button"
                    className={BUTTON_TEXT}
                    onClick={() => setPaid(fee, fee.paid_on ? null : today())}
                  >
                    {fee.paid_on ? "Batalkan status dibayar" : "Tandakan sudah dibayar"}
                  </button>
                  <RemoveButton table="fees" id={fee.id} name={fee.title} reload={reload} />
                </div>
              )}
              {!staff && !fee.paid_on && <ReceiptForm userId={userId} fee={fee} reload={reload} />}
            </li>
          ))}
        </ul>
      )}
      {!staff && unpaid.length > 0 && <PaymentQr total={total} code={code} />}
    </SheetSection>
  );
}

function PaymentQr({ total, code }: { total: number; code: string }) {
  const qr = useFileLinks("payment", [PAYMENT_QR_PATH])[PAYMENT_QR_PATH];
  return (
    <div className="mt-4 flex flex-wrap items-start gap-6 border border-rule p-5">
      {qr && (
        // eslint-disable-next-line @next/next/no-img-element -- a private file, not a site image
        <img src={qr} alt="Kod QR pembayaran yuran" className="w-56 max-w-full" />
      )}
      <div className="min-w-0 flex-1 basis-52">
        <h3 className="font-bold">Bayar yuran</h3>
        <dl className="mt-2 space-y-2">
          <div>
            <dt className="text-sm text-ink-muted">Jumlah belum dibayar</dt>
            <dd className="text-lg font-bold">{formatMoney(total)}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">Rujukan bayaran</dt>
            <dd className="text-lg font-bold">{code}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-ink-muted">
          {qr
            ? "Imbas kod QR dengan aplikasi bank atau e-dompet, kemudian hantar resit bagi setiap yuran di atas."
            : "Kod QR pembayaran belum disediakan. Hubungi pihak pengurusan untuk cara membayar."}
        </p>
      </div>
    </div>
  );
}

function ReceiptForm({ userId, fee, reload }: { userId: string; fee: Fee; reload: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(file: File) {
    setError(null);
    setBusy(true);
    const receipt = file.type === "application/pdf" ? file : await shrinkImage(file, 1600);
    if (!receipt || receipt.size > 5 * 1024 * 1024) {
      setBusy(false);
      setError("Fail ini tidak dapat digunakan. Pilih gambar atau PDF yang tidak melebihi 5 MB.");
      return;
    }
    const path = `${userId}/${fee.id}-${Date.now()}`;
    const upload = await supabase.storage.from("receipts").upload(path, receipt);
    const saved =
      !upload.error && !(await supabase.rpc("submit_receipt", { fee_id: fee.id, path })).error;
    setBusy(false);
    if (saved) reload();
    else setError("Resit tidak dapat dihantar. Semak internet anda dan cuba lagi.");
  }

  return (
    <div className="mt-3">
      <label className="block text-sm font-bold">
        {fee.receipt_path ? "Ganti resit" : "Hantar resit"} (gambar atau PDF)
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) send(file);
          }}
          className={`${INPUT} mt-1 font-normal`}
        />
      </label>
      {busy && (
        <p role="status" className="mt-1 text-sm text-ink-muted">
          Sedang menghantar resit…
        </p>
      )}
      {error && <Message kind="error">{error}</Message>}
    </div>
  );
}

// A folded-away form that adds one record for this member.
function AddForm({
  table,
  userId,
  button,
  reload,
  readValues,
  children,
}: {
  table: "updates" | "assessments" | "fees";
  userId: string;
  button: string;
  reload: () => void;
  readValues: (form: FormData) => Record<string, unknown>;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = readValues(new FormData(e.currentTarget));
    setError(null);
    setBusy(true);
    const { error } = await supabase.from(table).insert({ ...values, user_id: userId });
    setBusy(false);
    if (error) {
      setError(
        error.code === "23505" ? "Ahli ini sudah ada yuran dengan nama yang sama." : SAVE_FAILED,
      );
      return;
    }
    setOpen(false);
    reload();
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${BUTTON_SECONDARY} mb-6`}>
        {button}
      </button>
    );
  }
  return (
    <form method="post" onSubmit={handleSubmit} className="mb-6 border border-rule p-5">
      <div className="grid items-end gap-x-6 gap-y-5 sm:grid-cols-2">{children}</div>
      {error && (
        <div className="mt-5">
          <Message kind="error">{error}</Message>
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <button type="submit" disabled={busy} className={BUTTON_SECONDARY}>
          {busy ? "Sedang menyimpan…" : "Simpan"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={BUTTON_TEXT}>
          Batal
        </button>
      </div>
    </form>
  );
}

// Asks once more before removing, because a removed record cannot be restored.
function RemoveButton({
  table,
  id,
  name,
  reload,
}: {
  table: "updates" | "assessments" | "fees";
  id: number;
  name: string;
  reload: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) setFailed(true);
    else reload();
  }

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        aria-label={`Padam: ${name}`}
        className={BUTTON_TEXT}
      >
        Padam
      </button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-x-5 text-sm">
      {failed ? "Tidak dapat dipadam." : "Padam rekod ini?"}
      <button type="button" onClick={remove} className={`${BUTTON_TEXT} text-sulit`}>
        Ya, padam
      </button>
      <button type="button" onClick={() => setAsking(false)} className={BUTTON_TEXT}>
        Batal
      </button>
    </span>
  );
}
