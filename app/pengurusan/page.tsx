"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import { BUTTON_SECONDARY, Badge, INPUT, LINK, Loading, Message, Sheet } from "../_components/ui";
import { displayValue, FIELDS, today } from "../_lib/fields";
import { supabase } from "../_lib/supabase";
import { useRequireAccount } from "../_lib/useAccount";

const PAGE_SIZE = 100;
const PHONE = FIELDS.find((field) => field.name === "phone")!;

type Row = {
  user_id: string;
  full_name: string;
  phone: string;
  member_code: string;
  fees_total: number;
  fees_unpaid: number;
  receipts_waiting: number;
  average_mark: number | null;
};
type Result = { search: string; rows: Row[]; total: number; failed: boolean };

// The member list for management. It leaves out IC numbers and addresses on
// purpose: those are on each member's own profile page.
export default function MembersPage() {
  const { user, isStaff, loading } = useRequireAccount();
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!isStaff) return;
    let current = true;
    // The quotes let a search contain commas and brackets.
    const pattern = `"%${search.replace(/["\\]/g, "")}%"`;
    supabase
      .from("member_summary")
      .select("*", { count: "exact" })
      .or(`full_name.ilike.${pattern},member_code.ilike.${pattern}`)
      .order("full_name")
      .limit(PAGE_SIZE)
      .then(({ data, count, error }) => {
        if (current) {
          setResult({ search, rows: data ?? [], total: count ?? 0, failed: error !== null });
        }
      });
    return () => {
      current = false;
    };
  }, [isStaff, search]);

  if (loading || !user) return <Loading />;
  if (!isStaff) {
    return <Sheet title="Halaman ini untuk pihak pengurusan sahaja" />;
  }

  function handleSearch(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setSearch(String(new FormData(e.currentTarget).get("nama")).trim());
  }

  return (
    <Sheet sulit title="Senarai ahli">
      <form onSubmit={handleSearch} role="search" className="mt-6 flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1 basis-60 font-bold">
          Cari nama atau no. ahli
          <input name="nama" type="search" className={`${INPUT} mt-1 font-normal`} />
        </label>
        <button type="submit" className={BUTTON_SECONDARY}>
          Cari
        </button>
      </form>

      <Counts />

      <div className="mt-6">
        {result?.search !== search ? (
          <Loading />
        ) : result.failed ? (
          <Message kind="error">Senarai tidak dapat dimuatkan. Muat semula halaman ini.</Message>
        ) : result.rows.length === 0 ? (
          <p>
            {search
              ? `Tiada ahli dijumpai untuk “${search}”.`
              : "Belum ada ahli. Nama akan muncul di sini selepas borang permohonan yang lengkap dihantar."}
          </p>
        ) : (
          <>
            <p className="text-ink-muted">
              {result.total > result.rows.length
                ? `Menunjukkan ${result.rows.length} daripada ${result.total} ahli. Buat carian untuk mengecilkan senarai.`
                : `${result.total} ahli`}
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b-2 border-ink">
                  <tr>
                    <th className="py-2 pr-4">Nama</th>
                    <th className="py-2 pr-4">No. ahli</th>
                    <th className="py-2 pr-4">Telefon</th>
                    <th className="py-2 pr-4">Yuran</th>
                    <th className="py-2 text-right">Purata</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row) => (
                    <tr key={row.user_id} className="border-b border-rule">
                      <td className="min-w-40 py-3 pr-4">
                        <Link href={`/pengurusan/${row.user_id}`} className={LINK}>
                          {row.full_name}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">{row.member_code}</td>
                      <td className="py-3 pr-4 whitespace-nowrap">{displayValue(PHONE, row.phone)}</td>
                      <td className="py-3 pr-4">
                        <FeeStatus row={row} />
                      </td>
                      <td className="py-3 text-right">
                        {row.average_mark === null ? "-" : `${row.average_mark}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}

function FeeStatus({ row }: { row: Row }) {
  if (row.receipts_waiting > 0) return <Badge kind="wait">Semak resit</Badge>;
  if (row.fees_unpaid > 0) return <Badge kind="alert">Belum dibayar</Badge>;
  if (row.fees_total > 0) return <Badge kind="ok">Dibayar</Badge>;
  return "-";
}

// What needs attention, at a glance.
function Counts() {
  const [counts, setCounts] = useState<{ label: string; count: number | null }[]>([]);

  useEffect(() => {
    let current = true;
    const count = (table: string) =>
      supabase.from(table).select("*", { count: "exact", head: true });
    Promise.all([
      count("member_summary").gt("fees_unpaid", 0),
      count("member_summary").gt("receipts_waiting", 0),
      count("assessments").gte("assessed_on", `${today().slice(0, 8)}01`),
      count("updates").gte("created_at", new Date(`${today()}T00:00:00`).toISOString()),
    ]).then(([unpaid, waiting, assessed, updated]) => {
      if (!current) return;
      setCounts([
        { label: "ahli belum bayar yuran", count: unpaid.count },
        { label: "ahli ada resit untuk disemak", count: waiting.count },
        { label: "penilaian bulan ini", count: assessed.count },
        { label: "kemas kini hari ini", count: updated.count },
      ]);
    });
    return () => {
      current = false;
    };
  }, []);

  return (
    <dl className="mt-6 grid min-h-20 grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-4 sm:grid-cols-4">
      {counts.map(({ label, count }) => (
        <div key={label} className="flex flex-col-reverse justify-end">
          <dt className="text-sm text-ink-muted">{label}</dt>
          <dd className="text-2xl font-bold">{count ?? "-"}</dd>
        </div>
      ))}
    </dl>
  );
}
