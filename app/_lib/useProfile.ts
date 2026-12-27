"use client";

import { useEffect, useState } from "react";
import type { Profile } from "./fields";
import { supabase } from "./supabase";

type Result = { userId: string; profile: Profile | null; failed: boolean };

// Loads one profile. profile is null when it does not exist, or when the
// database does not let this person see it.
export function useProfile(userId: string | undefined) {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle<Profile>()
      .then(({ data, error }) => {
        if (current) setResult({ userId, profile: data, failed: error !== null });
      });
    return () => {
      current = false;
    };
  }, [userId]);

  if (!userId || result?.userId !== userId) return { loading: true, profile: null, failed: false };
  return { loading: false, profile: result.profile, failed: result.failed };
}
