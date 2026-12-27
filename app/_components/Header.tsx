"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../_lib/supabase";
import { useAccount } from "../_lib/useAccount";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isStaff, loading } = useAccount();

  async function signOut() {
    await supabase.auth.signOut({ scope: "local" });
    router.replace("/log-masuk");
  }

  const links = user
    ? [
        { href: "/profil", label: "Profil saya" },
        ...(isStaff ? [{ href: "/pengurusan", label: "Senarai ahli" }] : []),
      ]
    : [
        { href: "/log-masuk", label: "Log masuk" },
        { href: "/daftar", label: "Daftar" },
      ];

  return (
    <header className="bg-brand-dark text-white">
      <div className="mx-auto flex min-h-14 w-full max-w-4xl flex-wrap items-center justify-between gap-x-6 px-4 py-2">
        <Link href="/" className="py-2 text-lg font-bold focus-visible:outline-white">
          e-KHTC Kelantan
        </Link>
        {!loading && (
          <nav className="flex items-center gap-5 text-sm">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname.startsWith(href) ? "page" : undefined}
                className="py-2 underline-offset-4 hover:underline focus-visible:outline-white aria-[current=page]:underline"
              >
                {label}
              </Link>
            ))}
            {user && (
              <button
                type="button"
                onClick={signOut}
                className="cursor-pointer py-2 underline-offset-4 hover:underline focus-visible:outline-white"
              >
                Log keluar
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
