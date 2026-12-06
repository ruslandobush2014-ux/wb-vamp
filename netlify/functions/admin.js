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
      const r=await fetch(`${process.env.SUPABASE_URL}/rest/v1/orders?select=*&order=created_at.desc`,{headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:`Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`}});
      if(!r.ok) throw Error("Database error");return reply(200,{orders:await r.json()});
    }
    if(event.httpMethod==="POST"){
      const {id,status}=JSON.parse(event.body||"{}");
      if(!["Новый","В работе","Выполнен","Отклонён"].includes(status))return reply(400,{error:"Недопустимый статус"});
      const r=await fetch(`${process.env.SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(id)}`,{method:"PATCH",headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:`Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({status})});
      if(!r.ok)throw Error("Update failed");return reply(200,{ok:true});
    }
    return reply(405,{error:"Method not allowed"});
  }catch(e){console.error(e);return reply(500,{error:"Ошибка сервера."})}
};
function isValidPassword(provided, expected){
  if (typeof provided !== "string" || provided.length === 0) return false;
  // Compare fixed-length hashes so the check takes the same time regardless of where the strings differ.
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
function reply(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}}
