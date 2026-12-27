import { SECTIONS, displayValue, formatDate, type Profile } from "../_lib/fields";
import { Sheet, SheetSection } from "./ui";

// A finished profile, laid out like the form that created it.
export default function ProfileDetails({
  profile,
  children,
}: {
  profile: Profile;
  children?: React.ReactNode;
}) {
  return (
    <Sheet
      sulit
      title={profile.full_name}
      intro={
        <>
          <p>Ahli sejak {formatDate(profile.created_at)}</p>
          <p className="break-words">{profile.email}</p>
        </>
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
    </Sheet>
  );
}
