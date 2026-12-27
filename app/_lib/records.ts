// What staff record about a member. Edit the two lists to suit the centre;
// no database change is needed.

export const UPDATE_CATEGORIES = ["Umum", "Latihan", "Kesihatan", "Disiplin"];
export const ASSESSMENT_ASPECTS = ["Teknik", "Kecergasan", "Disiplin", "Kehadiran"];

// Where the payment QR code is kept in the "payment" bucket.
export const PAYMENT_QR_PATH = "qr";

export type Update = {
  id: number;
  category: string;
  note: string;
  recorded_by: string;
  created_at: string;
};

export type Assessment = {
  id: number;
  aspect: string;
  mark: number;
  assessed_on: string;
  comment: string;
  recorded_by: string;
};

export type Fee = {
  id: number;
  title: string;
  amount: number;
  receipt_path: string | null;
  paid_on: string | null;
};

export function formatMoney(amount: number) {
  return `RM${amount.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// The latest mark in each aspect. Expects the newest assessment first.
export function latestMarks(assessments: Assessment[]) {
  const latest = new Map<string, number>();
  for (const { aspect, mark } of assessments) {
    if (!latest.has(aspect)) latest.set(aspect, mark);
  }
  return [...latest].map(([aspect, mark]) => ({ aspect, mark }));
}
