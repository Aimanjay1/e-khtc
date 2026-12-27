"use client";

import Image from "next/image";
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
        ...(isStaff
          ? [
              { href: "/pengurusan", label: "Senarai ahli" },
              { href: "/yuran", label: "Yuran" },
            ]
          : []),
      ]
    : [
        { href: "/log-masuk", label: "Log masuk" },
        { href: "/daftar", label: "Daftar" },
      ];

  return (
    <header className="border-b border-rule bg-sheet">
      <div className="mx-auto flex min-h-20 w-full max-w-4xl flex-wrap items-center justify-between gap-x-6 px-4 py-2">
        <Link href="/" className="flex items-center gap-3 py-1">
          <Image src="/logo-khtc.png" alt="" width={56} height={56} loading="eager" unoptimized />
          <Image src="/logo-gayong.png" alt="" width={56} height={56} loading="eager" unoptimized />
          <span className="leading-tight">
            <span className="block text-lg font-bold">e-KHTC Kelantan</span>
            <span className="block text-sm text-ink-muted">Kumbang Hitam Training Centre</span>
          </span>
        </Link>
        {!loading && (
          <nav className="flex items-center gap-5 text-sm">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname.startsWith(href) ? "page" : undefined}
                className="py-2 underline-offset-4 hover:underline aria-[current=page]:underline"
              >
                {label}
              </Link>
            ))}
            {user && (
              <button
                type="button"
                onClick={signOut}
                className="cursor-pointer py-2 underline-offset-4 hover:underline"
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
