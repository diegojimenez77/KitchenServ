import { getSupabase } from "./supabaseClient.js";

export async function signInWithPassword(email, password) {
  const sb = getSupabase();
  return sb.auth.signInWithPassword({ email, password });
}

export async function signUp(payload) {
  const sb = getSupabase();
  const { email, password, options } = payload;
  return sb.auth.signUp({ email, password, options });
}

export async function signOut() {
  const sb = getSupabase();
  return sb.auth.signOut();
}

export async function getSession() {
  const sb = getSupabase();
  return sb.auth.getSession();
}
