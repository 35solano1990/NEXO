// Supabase Edge Function: nexo-reset-password
// Only a verified, active developer can reset an administrator or collector password.
import { createClient } from "npm:@supabase/supabase-js@2";

const origin = "https://35solano1990.github.io";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
  "Vary": "Origin"
};
const reply = (status: number, message: string) =>
  new Response(JSON.stringify({message}), {status, headers});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, {status: 204, headers});
  if (req.method !== "POST") return reply(405, "Método no permitido.");
  if (req.headers.get("origin") && req.headers.get("origin") !== origin) return reply(403,"Origen no permitido.");
  const jwt = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const publicKey = req.headers.get("apikey");
  if (!jwt || !publicKey?.startsWith("sb_publishable_")) return reply(401, "Inicia sesión.");
  const url = Deno.env.get("SUPABASE_URL");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return reply(503,"Servicio de restablecimiento sin configurar.");
  const admin = createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const caller = createClient(url,publicKey,{global:{headers:{Authorization:"Bearer "+jwt}},auth:{persistSession:false,autoRefreshToken:false}});
  try {
    const {data: auth,error: authError} = await caller.auth.getUser(jwt);
    if (authError || !auth.user?.email) return reply(401,"Sesión inválida.");
    const {data: me,error: profileError} = await caller.from("nexo_profiles").select("role,active").eq("id",auth.user.id).maybeSingle();
    if (profileError) {console.error("nexo_reset_profile_read",profileError.code);return reply(503,"No se pudo consultar el perfil ("+profileError.code+").");}
    if (!me?.active || me.role !== "developer") return reply(403,"Solo el desarrollador activo puede restablecer contraseñas.");
    const body = await req.json();
    const target = body?.user_id, password=body?.new_password, current=body?.developer_password;
    if (typeof target !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target) || target === auth.user.id ||
        typeof password !== "string" || password.length < 12 || new TextEncoder().encode(password).length > 72 ||
        typeof current !== "string" || !current || current.length > 256 || password === current) return reply(400,"Datos inválidos. Usa una contraseña nueva de al menos 12 caracteres, distinta de tu clave.");
    const {data: person,error: targetError} = await caller.from("nexo_profiles").select("id,role").eq("id",target).maybeSingle();
    if (targetError || !person || !["admin","collector"].includes(person.role)) return reply(403,"No puedes restablecer esa cuenta.");
    // Require the developer to confirm their current password using Auth itself.
    const confirmation = createClient(url,publicKey,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data: verified,error: verifyError} = await confirmation.auth.signInWithPassword({email:auth.user.email,password:current});
    if (verifyError || verified.user?.id !== auth.user.id) return reply(403,"La contraseña del desarrollador no es correcta.");
    // End the extra verification session only (not the developer's main session).
    await confirmation.auth.signOut({scope:"local"});
    // Recheck privileges immediately before applying the change.
    const {data: again} = await caller.from("nexo_profiles").select("role,active").eq("id",auth.user.id).maybeSingle();
    if (!again?.active || again.role !== "developer") return reply(403,"Permiso revocado.");
    const {error: updateError} = await admin.auth.admin.updateUserById(target,{password});
    if (updateError) return reply(400,"Supabase no aceptó el cambio. Revisa los requisitos de contraseña.");
    console.info("nexo_password_reset", {actor:auth.user.id,target});
    return reply(200,"Contraseña restablecida.");
  } catch {
    return reply(500,"No se pudo completar el restablecimiento.");
  }
});
