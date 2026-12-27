"use client";

import { SECTIONS, displayValue, formatDate, memberCode, type Profile } from "../_lib/fields";
import { useFileLinks } from "../_lib/files";
import MemberRecords from "./MemberRecords";
import { Sheet, SheetSection } from "./ui";

// A finished profile, laid out like the form that created it, followed by what
// staff have recorded. "staff" adds the buttons for changing those records.
export default function ProfileDetails({
  profile,
  staff = false,
  children,
}: {
  profile: Profile;
  staff?: boolean;
  children?: React.ReactNode;
}) {
  const photoPath = profile.photo_path;
  const photo = useFileLinks("photos", photoPath ? [photoPath] : []);
  const code = memberCode(profile);

  return (
    <Sheet
      sulit
      title={profile.full_name}
      intro={
        <div className="flex items-start gap-5">
          {photoPath && photo[photoPath] && (
            // eslint-disable-next-line @next/next/no-img-element -- a private file, not a site image
            <img
              src={photo[photoPath]}
              alt={`Gambar ${profile.full_name}`}
              className="h-32 w-24 shrink-0 border border-rule object-cover"
            />
          )}
          <div className="min-w-0">
            <p className="font-bold text-ink">No. ahli {code}</p>
            <p>Ahli sejak {formatDate(profile.created_at)}</p>
            <p className="break-words">{profile.email}</p>
          </div>
        </div>
      }
    >
      {SECTIONS.map((section) => (
        <SheetSection key={section.title} title={section.title}>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {section.fields.map((field) => (
              <div key={field.name} className={`min-w-0 ${field.wide ? "sm:col-span-2" : ""}`}>
                <dt className="text-sm text-ink-muted">{field.label}</dt>
                <dd className="text-lg break-words whitespace-pre-line">
                  {displayValue(field, profile[field.name])}
                </dd>
              </div>
            ))}
          </dl>
        </SheetSection>
      ))}
      {children}
      <MemberRecords userId={profile.user_id} code={code} staff={staff} />
    </Sheet>
  );
}
