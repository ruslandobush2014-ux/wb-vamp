exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return reply(405,{error:"Method not allowed"});
  try {
    let d;
    try { d=JSON.parse(event.body||"{}"); } catch { return reply(400,{error:"Некорректный запрос."}); }
    const nickname=clean(d.nickname,32), item=clean(d.item,600);
    if(!nickname||!item) return reply(400,{error:"Укажи Minecraft ник и товар."});
    if(!/^[A-Za-z0-9_]{1,32}$/.test(nickname)) return reply(400,{error:"Проверь Minecraft ник: используй латинские буквы, цифры и _."});
    const row={nickname,item,quantity:clean(d.quantity,40),server:clean(d.server,80),note:clean(d.note,400),status:"Новый"};
    const db=await fetch(`${process.env.SUPABASE_URL}/rest/v1/orders`,{method:"POST",headers:supabaseHeaders({"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify(row)});
    if(!db.ok){
      await logSupabaseError("create order",db);
      return reply(500,{error:"Не удалось сохранить заказ в базе данных."});
    }
    const message=`💜 Новый заказ WB VAMP\nНик: ${row.nickname}\nТовар: ${row.item}\nКоличество: ${row.quantity||"не указано"}\nСервер: ${row.server||"не указан"}\nКомментарий: ${row.note||"нет"}`;
    if(process.env.TELEGRAM_BOT_TOKEN&&process.env.TELEGRAM_CHAT_ID){
      try{
        const tg=await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID,text:message})});
        if(!tg.ok) console.error(`Telegram notification failed: status=${tg.status}`);
      }catch(e){console.error(`Telegram notification failed: ${errorName(e)}`)}
    }
    return reply(200,{ok:true});
  } catch(e){console.error(`Order handler error: ${errorName(e)}`);return reply(500,{error:"Ошибка сервера. Проверь настройки сайта."})}
};

// Supabase secret keys (sb_secret_...) are sent only in the apikey header; they are not JWTs and must not be used as a Bearer token.
function supabaseHeaders(extra){return {apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,...extra}}

// Logs only the HTTP status, error code and a short, redacted message. Never logs headers, keys or order data.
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
function errorName(e){return (e&&e.name)||"Error"}
function clean(v,n){return String(v||"").trim().slice(0,n)}
function reply(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}}
