const cors={ "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Methods":"POST, OPTIONS", "Access-Control-Allow-Headers":"Content-Type" };
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(request.method==="OPTIONS") return new Response(null,{headers:cors});
  if(url.pathname==="/api/chat" && request.method==="POST"){
   if(!env.AI) return Response.json({reply:"Cloudflare Workers AI binding is not configured yet. Local game commands still work."},{headers:cors});
   try{
    const body=await request.json();
    const message=String(body.message||"").slice(0,1200);
    const context=body.context||{};
    const result=await env.AI.run("@cf/meta/llama-3.2-3b-instruct",{messages:[
     {role:"system",content:"You are SPIDEY AI, a concise, friendly fictional superhero suit assistant inspired by a cinematic command-center AI. You only control a fictional game simulation. Never claim to measure, diagnose, heat, cool, heal, power, disable, or control a real human body, organs, consciousness, or physical abilities. If asked, clearly say these are simulated game values. Keep replies short and natural for speech. Current virtual game state: power "+Number(context.power||0)+"%, mode "+String(context.mode||"unknown")+"."},
     {role:"user",content:message}
    ],max_tokens:180});
    return Response.json({reply:result.response||result.result?.response||"Command received."},{headers:cors});
   }catch(e){return Response.json({reply:"SPIDEY AI had a connection problem. Try again."},{status:502,headers:cors})}
  }
  return env.ASSETS.fetch(request);
 }
};
