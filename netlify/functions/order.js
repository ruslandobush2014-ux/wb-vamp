exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return reply(405,{error:"Method not allowed"});
  try {
    const d=JSON.parse(event.body||"{}");
    const nickname=clean(d.nickname,32), item=clean(d.item,600);
    if(!nickname||!item) return reply(400,{error:"Укажи Minecraft ник и товар."});
    if(!/^[A-Za-z0-9_]{1,32}$/.test(nickname)) return reply(400,{error:"Проверь Minecraft ник: используй латинские буквы, цифры и _."});
    const row={nickname,item,quantity:clean(d.quantity,40),server:clean(d.server,80),note:clean(d.note,400),status:"Новый"};
    const db=await fetch(`${process.env.SUPABASE_URL}/rest/v1/orders`,{method:"POST",headers:{apikey:process.env.SUPABASE_SERVICE_ROLE_KEY,Authorization:`Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(row)});
    if(!db.ok) throw new Error("Не удалось сохранить заказ в базе данных.");
    const message=`💜 Новый заказ WB VAMP\nНик: ${row.nickname}\nТовар: ${row.item}\nКоличество: ${row.quantity||"не указано"}\nСервер: ${row.server||"не указан"}\nКомментарий: ${row.note||"нет"}`;
    if(process.env.TELEGRAM_BOT_TOKEN&&process.env.TELEGRAM_CHAT_ID){
      const tg=await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID,text:message})});
      if(!tg.ok) console.error("Telegram notification failed");
    }
    return reply(200,{ok:true});
  } catch(e){console.error(e);return reply(500,{error:"Ошибка сервера. Проверь настройки сайта."})}
};
function clean(v,n){return String(v||"").trim().slice(0,n)}
function reply(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}}
