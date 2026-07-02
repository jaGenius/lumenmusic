import { createClient } from "@supabase/supabase-js";

// ВАЖНО: эти значения дублируют константы из electron/main.js.
// Supabase-клиент в рендерере используется ТОЛЬКО для Auth (signIn/signUp/signOut/
// onAuthStateChange) — сам auth-эндпоинт Supabase поддерживает CORS из браузера.
// Все обращения к Database/Storage идут через IPC в main.js, чтобы не упираться
// в CORS и не хранить сервисные секреты в рендерере.
const SUPABASE_URL = "https://diiuclbbezzfhshlshac.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpaXVjbGJiZXp6ZmhzaGxzaGFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzODI1MjAsImV4cCI6MjA5Nzk1ODUyMH0.wW9ELvE4Ma8dQh8935zc_KS8UkNcbVYTRiun1FCp-ys";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // В Electron-рендерере localStorage работает как обычно (per-profile),
    // сессия переживает перезапуск окна.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
