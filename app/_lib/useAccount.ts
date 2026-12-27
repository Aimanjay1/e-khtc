"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export const MIN_PASSWORD_LENGTH = 8;

// Who is signed in, and whether they are management staff.
// isStaff only decides what the website shows. The database decides what a
// person can actually read (see supabase/schema.sql).
export function useAccount() {
  const [user, setUser] = useState<User | null>(null);
  const [sessionRead, setSessionRead] = useState(false);
  const [staffCheck, setStaffCheck] = useState<{ userId: string; isStaff: boolean } | null>(null);

  useEffect(() => {
    // Fires once with the saved session, then again on sign in and sign out.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setSessionRead(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let current = true;
    supabase
      .from("staff")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (current) setStaffCheck({ userId, isStaff: data !== null });
      });
    return () => {
      current = false;
    };
  }, [userId]);

  const checked = staffCheck?.userId === userId;
  return {
    user,
    isStaff: Boolean(userId && checked && staffCheck?.isStaff),
    loading: !sessionRead || Boolean(userId && !checked),
  };
}

// Same as useAccount, but sends visitors who are not signed in to /log-masuk.
export function useRequireAccount() {
  const router = useRouter();
  const account = useAccount();
  const { loading, user } = account;

  useEffect(() => {
    if (!loading && !user) router.replace("/log-masuk");
  }, [loading, user, router]);

  return account;
}
