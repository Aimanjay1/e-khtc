"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import { BUTTON_SECONDARY, INPUT, LINK, Loading, Message, Sheet } from "../_components/ui";
import { displayValue, FIELDS, formatDate } from "../_lib/fields";
import { supabase } from "../_lib/supabase";
import { useRequireAccount } from "../_lib/useAccount";

const PAGE_SIZE = 100;
const PHONE = FIELDS.find((field) => field.name === "phone")!;

type Row = { user_id: string; full_name: string; phone: string; city: string; created_at: string };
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
    supabase
      .from("profiles")
      .select("user_id, full_name, phone, city, created_at", { count: "exact" })
      .ilike("full_name", `%${search}%`)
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
          Cari nama
          <input name="nama" type="search" className={`${INPUT} mt-1 font-normal`} />
        </label>
        <button type="submit" className={BUTTON_SECONDARY}>
          Cari
        </button>
      </form>

      <div className="mt-6">
        {result?.search !== search ? (
          <Loading />
        ) : result.failed ? (
          <Message kind="error">Senarai tidak dapat dimuatkan. Muat semula halaman ini.</Message>
        ) : result.rows.length === 0 ? (
          <p>
            {search
              ? `Tiada ahli bernama “${search}”.`
              : "Belum ada ahli. Nama akan muncul di sini selepas borang permohonan yang lengkap dihantar."}
          </p>
        ) : (
          <>
            <p className="text-ink-muted">
              {result.total > result.rows.length
                ? `Menunjukkan ${result.rows.length} daripada ${result.total} ahli. Cari nama untuk mengecilkan senarai.`
                : `${result.total} ahli`}
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b-2 border-ink">
                  <tr>
                    <th className="py-2 pr-4">Nama</th>
                    <th className="py-2 pr-4">Telefon</th>
                    <th className="py-2 pr-4">Bandar</th>
                    <th className="py-2">Ahli sejak</th>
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
                      <td className="py-3 pr-4 whitespace-nowrap">{displayValue(PHONE, row.phone)}</td>
                      <td className="py-3 pr-4">{row.city}</td>
                      <td className="py-3 whitespace-nowrap">{formatDate(row.created_at)}</td>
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
