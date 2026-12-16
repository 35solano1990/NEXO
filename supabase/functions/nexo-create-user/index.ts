import { createClient } from "npm:@supabase/supabase-js@2";
const origin="https://35solano1990.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
const reply=(status:number,message:string)=>new Response(JSON.stringify({message}),{status,headers});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply(405,"Método no permitido.");
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply(403,"Origen no permitido.");
 const jwt=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1],key=req.headers.get("apikey");
 const url=Deno.env.get("SUPABASE_URL"),secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!jwt||!key?.startsWith("sb_publishable_"))return reply(401,"Inicia sesión.");
 if(!url||!secret)return reply(503,"Servicio no configurado.");
 const server=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
 const caller=createClient(url,key,{global:{headers:{Authorization:"Bearer "+jwt}},auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const {data:auth,error:ae}=await caller.auth.getUser(jwt);
  if(ae||!auth.user)return reply(401,"Sesión inválida.");
  const {data:me,error:pe}=await caller.from("nexo_profiles").select("id,role,active").eq("id",auth.user.id).maybeSingle();
  if(pe){console.error("nexo_create_profile_read",pe.code);return reply(503,"No se pudo consultar el perfil del usuario ("+pe.code+").");}
  if(!me?.active||!["developer","admin"].includes(me.role))return reply(403,"El perfil de la sesión no es un desarrollador o administrador activo.");
  const b=await req.json();
  const email=typeof b.email==="string"?b.email.trim().toLowerCase():"",name=typeof b.name==="string"?b.name.trim():"",password=b.password,role=b.role;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!name||name.length>100||typeof password!=="string"||password.length<12||new TextEncoder().encode(password).length>72||!["admin","collector"].includes(role))return reply(400,"Datos inválidos. Contraseña de 12 caracteres como mínimo.");
  if(me.role==="admin"&&role!=="collector")return reply(403,"Solo el desarrollador crea administradores.");
  const owner=role==="collector"?(me.role==="admin"?me.id:b.admin_id):null;
  if(role==="collector"){
   if(typeof owner!=="string"||!/^[0-9a-f-]{36}$/i.test(owner))return reply(400,"Selecciona un administrador.");
   const {data:p,error}=await caller.from("nexo_profiles").select("id,role,active").eq("id",owner).maybeSingle();
   if(error){console.error("nexo_create_owner_read",error.code);return reply(503,"No se pudo consultar el administrador responsable ("+error.code+").");}
   if(!p?.active||p.role!=="admin")return reply(403,"Administrador responsable no disponible.");
  }
  const {data:created,error:ce}=await server.auth.admin.createUser({email,password,email_confirm:true});
  if(ce||!created.user){console.error("nexo_create_auth",ce?.code||"missing_user");return reply(400,"No se creó la cuenta ("+(ce?.code||"auth_error")+"). Comprueba si el correo ya existe y los requisitos de contraseña.");}
  // The authenticated RPC independently rechecks role, scope and one-profile rule.
  const {error:assignError}=await caller.rpc("nexo_assign_user",{p_email:email,p_name:name,p_role:role,p_admin:owner});
  if(assignError){
   console.error("nexo_create_assign",assignError.code);
   // Never delete an existing account; only the Auth user created by this request.
   const {data:profile,error:lookup}=await server.from("nexo_profiles").select("id").eq("id",created.user.id).maybeSingle();
   if(!lookup&&!profile){const {error:cleanup}=await server.auth.admin.deleteUser(created.user.id);if(!cleanup)return reply(409,"No se asignó el perfil; la cuenta nueva se retiró. Intenta nuevamente.");}
   return reply(409,"No se confirmó la asignación. Revisa los usuarios antes de repetir.");
  }
  console.info("nexo_create_user",{actor:me.id,target:created.user.id,role});
  return reply(201,"Cuenta y perfil creados correctamente.");
 }catch{return reply(500,"No se confirmó la creación. Revisa la lista antes de repetir.");}
});