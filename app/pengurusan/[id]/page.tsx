"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import ProfileDetails from "../../_components/ProfileDetails";
import { LINK, Loading, Sheet } from "../../_components/ui";
import { useRequireAccount } from "../../_lib/useAccount";
import { useProfile } from "../../_lib/useProfile";

export default function MemberPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isStaff, loading } = useRequireAccount();
  const { profile, loading: profileLoading } = useProfile(isStaff ? id : undefined);

  if (loading || !user) return <Loading />;
  if (!isStaff) return <Sheet title="Halaman ini untuk pihak pengurusan sahaja" />;
  if (profileLoading) return <Loading />;

  return (
    <>
      <Link href="/pengurusan" className={`${LINK} mb-4 inline-block`}>
        Kembali ke senarai ahli
      </Link>
      {profile ? <ProfileDetails profile={profile} staff /> : <Sheet title="Profil ini tidak dijumpai" />}
    </>
  );
}
