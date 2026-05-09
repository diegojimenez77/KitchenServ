/**
 * Cliente Supabase singleton (requiere scripts globales: supabase-config.js + @supabase/supabase-js UMD).
 */
export function getSupabase() {
  const g = typeof window !== "undefined" ? window : {};
  if (!g.supabase || typeof g.supabase.createClient !== "function") {
    throw new Error("Supabase JS no está cargado (añade el script CDN antes de los módulos).");
  }
  const cfg = g.KitchenServSupabaseConfig || {};
  if (!cfg.url || !cfg.anonKey) {
    throw new Error("Configura KitchenServSupabaseConfig (url y anonKey) en supabase-config.js");
  }
  if (!g.__ksSupabase) {
    g.__ksSupabase = g.supabase.createClient(cfg.url, cfg.anonKey);
  }
  return g.__ksSupabase;
}

export function isSupabaseConfigured() {
  const g = typeof window !== "undefined" ? window : {};
  const cfg = g.KitchenServSupabaseConfig || {};
  return Boolean(cfg.url && cfg.anonKey && g.supabase && g.supabase.createClient);
}
