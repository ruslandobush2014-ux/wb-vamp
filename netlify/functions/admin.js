exports.handler = async (event) => {
  if(event.headers["x-admin-password"]!==process.env.ADMIN_PASSWORD) return reply(401,{error:"Неверный пароль."});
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
function reply(statusCode,body){return {statusCode,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}}
