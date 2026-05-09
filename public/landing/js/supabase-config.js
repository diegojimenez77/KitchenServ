/**
 * Configuración de Supabase: Project Settings → API.
 * - Project URL: solo el origen (sin /rest/v1/). Ejemplo: https://xxxx.supabase.co
 * - anon public: clave "anon" / "public"; nunca subas el service_role al frontend.
 */
window.KitchenServSupabaseConfig = {
  url: "https://jjynwwuihkqrbxelfnbd.supabase.co",
  anonKey:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpqeW53d3VpaGtxcmJ4ZWxmbmJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNDM2NjcsImV4cCI6MjA5MzYxOTY2N30.48lu9uZR49DswFeH723mOHQsDJixG2qp0VmTkKhMuA4",
  /** Solo dígitos, con código de país (ej. 525512345678). Vacío = el botón de WhatsApp en la landing no abre chat. */
  whatsappPhoneDigits: "",
};
