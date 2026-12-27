import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import Header from "./_components/Header";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "e-KHTC Kelantan",
  description: "Permohonan ahli dan profil ahli KHTC Kelantan",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ms" className={`${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12">{children}</main>
        <footer className="pb-8 text-center text-sm text-ink-muted">
          Kumbang Hitam Training Centre Kelantan
        </footer>
      </body>
    </html>
  );
}
