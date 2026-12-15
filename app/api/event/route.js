import {supabaseReady,sb,json,rateLimit,clientIp} from "@/lib/server";
import {normaliseHandle,validHandle} from "@/lib/game";
export const dynamic="force-dynamic";
const ALLOWED=new Set(["visit","terms","handle_saved","verify_requested","verified","game_started","day1","day7","finished","shared","installed","error"]);
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const event=String(b.event||"");
  if(!ALLOWED.has(event)) return json({error:"Unknown event."},400);
  if(!rateLimit("ev:"+clientIp(req),60,60000)) return json({ok:true});
  if(!supabaseReady()) return json({ok:true,demo:true});
  const handle=normaliseHandle(b.handle);
  const meta=b.meta&&typeof b.meta==="object"?b.meta:{};
  try{
    await sb("events",{method:"POST",prefer:"return=minimal",body:JSON.stringify({event,x_handle:validHandle(handle)?handle:"",meta:JSON.stringify(meta).slice(0,2000)})});
  }catch{ /* funnel data must never break gameplay */ }
  return json({ok:true});
}
