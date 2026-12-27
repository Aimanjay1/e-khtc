// The membership form, in one place. The form, its checks and the profile page
// are all drawn from this list. To add, rename or remove a question, edit it
// here and change the matching column in the database (see supabase/).

export type Field = {
  name: string; // column name in the database
  label: string;
  type?: "text" | "tel" | "date" | "number" | "select" | "textarea";
  options?: string[]; // for type "select"
  hint?: string;
  autoComplete?: string;
  digitsOnly?: boolean; // removes spaces and dashes before saving
  pattern?: RegExp;
  patternError?: string;
  min?: number; // for type "number"
  max?: number;
  wide?: boolean; // takes the full width of the form
};

export type Section = { title: string; hint?: string; fields: Field[] };

const PHONE = {
  type: "tel",
  digitsOnly: true,
  pattern: /^0\d{8,10}$/,
  patternError: "Masukkan nombor telefon Malaysia, contohnya 012-345 6789.",
} as const;

export const SECTIONS: Section[] = [
  {
    title: "Maklumat diri",
    fields: [
      {
        name: "full_name",
        label: "Nama penuh",
        hint: "Seperti dalam kad pengenalan",
        autoComplete: "name",
        wide: true,
      },
      {
        name: "ic_number",
        label: "No. kad pengenalan",
        digitsOnly: true,
        pattern: /^\d{12}$/,
        patternError: "No. kad pengenalan mesti ada 12 digit.",
      },
      { name: "birth_date", label: "Tarikh lahir", type: "date", autoComplete: "bday" },
      { name: "gender", label: "Jantina", type: "select", options: ["Lelaki", "Perempuan"] },
      { name: "occupation", label: "Pekerjaan", hint: "Tulis “Pelajar” jika masih belajar" },
    ],
  },
  {
    title: "Alamat dan telefon",
    fields: [
      { name: "phone", label: "No. telefon", autoComplete: "tel", ...PHONE },
      {
        name: "address",
        label: "Alamat rumah",
        type: "textarea",
        autoComplete: "street-address",
        wide: true,
      },
      {
        name: "postcode",
        label: "Poskod",
        digitsOnly: true,
        pattern: /^\d{5}$/,
        patternError: "Poskod mesti ada 5 digit.",
        autoComplete: "postal-code",
      },
      { name: "city", label: "Bandar", autoComplete: "address-level2" },
      {
        name: "state",
        label: "Negeri",
        type: "select",
        options: [
          "Johor",
          "Kedah",
          "Kelantan",
          "Melaka",
          "Negeri Sembilan",
          "Pahang",
          "Perak",
          "Perlis",
          "Pulau Pinang",
          "Sabah",
          "Sarawak",
          "Selangor",
          "Terengganu",
          "W.P. Kuala Lumpur",
          "W.P. Labuan",
          "W.P. Putrajaya",
        ],
      },
    ],
  },
  {
    title: "Waris",
    fields: [
      { name: "kin_name", label: "Nama waris", hint: "Orang yang dihubungi jika ada kecemasan", wide: true },
      {
        name: "kin_relationship",
        label: "Hubungan",
        type: "select",
        options: ["Ibu", "Bapa", "Suami", "Isteri", "Anak", "Adik-beradik", "Penjaga", "Lain-lain"],
      },
      { name: "kin_phone", label: "No. telefon waris", ...PHONE },
    ],
  },
  {
    title: "Kesihatan dan pemakanan",
    hint: "Tulis “Tiada” jika tidak berkenaan.",
    fields: [
      { name: "allergies", label: "Alahan", wide: true },
      { name: "diet", label: "Diet khas", wide: true },
      { name: "health_issues", label: "Masalah kesihatan", wide: true },
      { name: "height_cm", label: "Tinggi (cm)", type: "number", min: 50, max: 250 },
      { name: "weight_kg", label: "Berat (kg)", type: "number", min: 5, max: 300 },
    ],
  },
];

export const FIELDS = SECTIONS.flatMap((section) => section.fields);

export type Values = Record<string, string>;

// A profile made before a question was added has null for that question.
export type Profile = Record<string, string | number | null> & {
  user_id: string;
  email: string;
  full_name: string;
  member_no: number;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
};

// The member number, also used as the payment reference. The staff list gets
// the same number from member_summary in supabase/002-records.sql.
export function memberCode(profile: Profile) {
  const year = new Date(profile.created_at).toLocaleDateString("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
  });
  return `KHTC-${year}-${String(profile.member_no).padStart(3, "0")}`;
}

// The value as it is stored: no stray spaces, and digits only where asked.
export function cleanValue(field: Field, value = "") {
  if (!field.digitsOnly) return value.trim();
  const digits = value.replace(/\D/g, "");
  // +60 12-345 6789 and 012-345 6789 are the same number.
  return field.type === "tel" ? digits.replace(/^60/, "0") : digits;
}

export function today() {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
}

// Returns what is wrong with a value, or null when it is fine.
export function fieldError(field: Field, value?: string): string | null {
  const clean = cleanValue(field, value);
  if (!clean) return field.type === "select" ? "Sila pilih satu." : "Ruangan ini wajib diisi.";
  if (field.pattern && !field.pattern.test(clean)) return field.patternError ?? "Tidak sah.";
  if (field.type === "date" && (clean > today() || clean <= "1900-01-01")) {
    return "Tarikh ini tidak sah.";
  }
  if (field.type === "number") {
    const number = Number(clean);
    if (!(number >= (field.min ?? -Infinity) && number <= (field.max ?? Infinity))) {
      return `Masukkan nombor antara ${field.min} dan ${field.max}.`;
    }
  }
  return null;
}

export function formatDate(value: string) {
  // A plain date has no time zone, so read it as local midnight.
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return date.toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric" });
}

export function displayValue(field: Field, stored: string | number | null) {
  if (stored === null) return "Belum diisi";
  const value = String(stored);
  if (field.type === "date") return formatDate(value);
  if (field.name === "ic_number") return value.replace(/^(\d{6})(\d{2})(\d{4})$/, "$1-$2-$3");
  if (field.type === "tel") return value.replace(/^(\d{3})(\d+)(\d{4})$/, "$1-$2 $3");
  return value;
}
