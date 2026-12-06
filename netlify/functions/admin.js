const crypto = require("crypto");

exports.handler = async (event) => {
  const expected = process.env.ADMIN_PASSWORD;
  if (typeof expected !== "string" || expected.length === 0) {
    console.error("ADMIN_PASSWORD is not configured");
    return reply(500,{error:"Админ-панель не настроена."});
  }
  const provided = (event.headers || {})["x-admin-password"];
  if (!isValidPassword(provided, expected)) return reply(401,{error:"Неверный пароль."});
  try{
    if(event.httpMethod==="GET"){
      const r=await fetch(`${process.env.SUPABASE_URL}/rest/v1/orders?select=*&order=created_at.desc`,{headers:supabaseHeaders()});
      if(!r.ok){await logSupabaseError("list orders",r);return reply(500,{error:"Ошибка сервера."});}
      return reply(200,{orders:await r.json()});
    }
    if(event.httpMethod==="POST"){
      const {id,status}=JSON.parse(event.body||"{}");
      if(!["Новый","В работе","Выполнен","Отклонён"].includes(status))return reply(400,{error:"Недопустимый статус"});
      const r=await fetch(`${process.env.SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(id)}`,{method:"PATCH",headers:supabaseHeaders({"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify({status})});
      if(!r.ok){await logSupabaseError("update order status",r);return reply(500,{error:"Ошибка сервера."});}
      return reply(200,{ok:true});
    }
    return reply(405,{error:"Method not allowed"});
  }catch(e){console.error(`Admin handler error: ${(e&&e.name)||"Error"}`);return reply(500,{error:"Ошибка сервера."})}
};

// Supabase secret keys (sb_secret_...) are sent only in the apikey header; they are not JWTs and must not be used as a Bearer token.
function supabaseHeaders(extra){return {apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,...extra}}

// Logs only the HTTP status, error code and a short, redacted message. Never logs headers, keys, passwords or order data.
async function logSupabaseError(action,res){
  let code="unknown",msg="";
  try{
    const text=await res.text();
    try{const j=JSON.parse(text);code=String(j.code||j.error_code||j.error||"unknown");msg=String(j.message||j.msg||j.error_description||"");}
    catch{msg=text;}
  }catch{}
  console.error(`Supabase ${action} failed: status=${res.status} code=${short(code,40)} message=${short(msg,160)}`);
}
function short(v,n){return String(v).replace(/sb_(secret|publishable)_[A-Za-z0-9_-]+/g,"[redacted]").replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g,"[redacted]").replace(/\s+/g," ").trim().slice(0,n)}
function isValidPassword(provided, expected){
  if (typeof provided !== "string" || provided.length === 0) return false;
  // Compare fixed-length hashes so the check takes the same time regardless of where the strings differ.
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
function reply(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}}
