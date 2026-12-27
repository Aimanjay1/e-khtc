"use client";

import Link from "next/link";
import ProfileDetails from "../_components/ProfileDetails";
import { BUTTON, BUTTON_SECONDARY, Loading, Message, Sheet } from "../_components/ui";
import { useRequireAccount } from "../_lib/useAccount";
import { useProfile } from "../_lib/useProfile";

export default function MyProfilePage() {
  const { user, loading } = useRequireAccount();
  const { profile, failed, loading: profileLoading } = useProfile(user?.id);

  if (loading || !user || profileLoading) return <Loading />;
  if (failed) {
    return <Message kind="error">Profil tidak dapat dimuatkan. Muat semula halaman ini.</Message>;
  }
  if (!profile) {
    return (
      <Sheet
        title="Anda belum ada profil"
        intro="Profil diwujudkan selepas borang permohonan ahli diisi dengan lengkap."
      >
        <Link href="/permohonan" className={`${BUTTON} mt-6`}>
          Isi borang permohonan
        </Link>
      </Sheet>
    );
  }
  return (
    <ProfileDetails profile={profile}>
      <div className="mt-8 border-t border-rule pt-6">
        <Link href="/permohonan" className={BUTTON_SECONDARY}>
          Kemas kini profil
        </Link>
      </div>
    </ProfileDetails>
  );
}
