import { supabase } from "@/integrations/supabase/client";

export const CRED_KEY = "admin_credential";
export const getCredential = () => sessionStorage.getItem(CRED_KEY) || "";

export async function adminCall<T = any>(body: Record<string, unknown>, credential = getCredential()): Promise<{ data: T | null; error: { message: string } | null }> {
  const { data, error } = await supabase.functions.invoke("admin-api", { body: { ...body, credential } });
  if (error) {
    let message = error.message;
    try { const ctx = await (error as any).context?.json?.(); if (ctx?.error) message = ctx.error; } catch { /* ignore */ }
    return { data: null, error: { message } };
  }
  if (data?.error) return { data: null, error: { message: data.error } };
  return { data: (data?.data ?? data) as T, error: null };
}

export const fileToBase64 = (file: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = rej;
    r.readAsDataURL(file);
  });
