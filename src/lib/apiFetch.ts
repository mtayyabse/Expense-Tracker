"use client";

import { supabaseBrowser } from "@/lib/supabaseBrowser";

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit) {
  const {
    data: { session },
  } = await supabaseBrowser.auth.getSession();

  const headers = new Headers(init?.headers);
  if (session?.access_token) {
    headers.set("Authorization", `Bearer ${session.access_token}`);
  }

  return fetch(input, {
    ...init,
    headers,
  });
}
