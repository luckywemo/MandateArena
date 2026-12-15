import {supabaseReady,sb,json} from "@/lib/server";
export const dynamic="force-dynamic";
export async function GET(req){
  const key=new URL(req.url).searchParams.get("key");
  const secret=process.env.CRON_SECRET;
  if(!secret||key!==secret) return json({error:"Denied."},403);
  if(!supabaseReady()) return json({demo:true,days:{},totals:{}});
  const rows=await sb("events?select=event,created_at&order=created_at.desc&limit=5000").catch(()=>null);
  const days={}, totals={};
  for(const r of rows||[]){
    const d=String(r.created_at||"").slice(0,10);
    (days[d]??={})[r.event]=(days[d][r.event]||0)+1;
    totals[r.event]=(totals[r.event]||0)+1;
  }
  return json({days,totals});
}
