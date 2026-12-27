import Link from "next/link";
import { BUTTON, BUTTON_SECONDARY, Sheet, SheetSection } from "./_components/ui";

const STEPS = [
  "Daftar akaun dengan e-mel anda.",
  "Isi semua ruangan dalam borang permohonan ahli.",
  "Hantar borang. Profil anda terus diwujudkan.",
  "Semak kemas kini, markah dan yuran anda dalam profil.",
];

export default function HomePage() {
  return (
    <Sheet
      title="Permohonan ahli KHTC Kelantan"
      intro="Isi borang permohonan sekali sahaja. Maklumat anda disimpan sebagai profil sulit."
    >
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/daftar" className={BUTTON}>
          Mohon jadi ahli
        </Link>
        <Link href="/log-masuk" className={BUTTON_SECONDARY}>
          Log masuk
        </Link>
      </div>
      <SheetSection title="Cara memohon">
        <ol className="list-decimal space-y-2 pl-5">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </SheetSection>
      <SheetSection title="Siapa boleh melihat profil">
        <p className="max-w-prose">
          Hanya anda dan pihak pengurusan KHTC Kelantan. Ahli lain tidak boleh melihat maklumat anda.
        </p>
      </SheetSection>
    </Sheet>
  );
}
