import {supabaseReady,sb,json} from "@/lib/server";
import {weekKey,todayKey} from "@/lib/game";
export const dynamic="force-dynamic";
export async function GET(req){
  if(!supabaseReady()) return json({demo:true,rows:[]});
  const scope=new URL(req.url).searchParams.get("scope")||"weekly";
  try{
    let q="scores?select=*&order=game_points.desc&limit=200";
    if(scope==="weekly") q=`scores?select=*&week_key=eq.${weekKey()}&mode=neq.daily&order=game_points.desc&limit=200`;
    if(scope==="daily") q=`scores?select=*&day_key=eq.${todayKey()}&mode=eq.daily&order=game_points.desc&limit=200`;
    const [scores,verifs,posts]=await Promise.all([sb(q),sb("verifications?select=x_handle,verified"),sb("x_posts?select=x_handle,engagements,week_key,day_key&limit=1000")]);
    const vmap=Object.fromEntries(verifs.map(v=>[v.x_handle,v.verified]));
    const xmap={};
    for(const p of posts){ if(scope==="weekly"&&p.week_key!==weekKey()) continue; if(scope==="daily"&&p.day_key!==todayKey()) continue; xmap[p.x_handle]=(xmap[p.x_handle]||0)+p.engagements; }
    const best={};
    for(const s of scores){ const xpts=scope==="daily"?0:(xmap[s.x_handle]||0); const total=s.game_points+xpts; if(!best[s.x_handle]||total>best[s.x_handle].total) best[s.x_handle]={handle:s.x_handle,candidate:s.candidate,game:s.game_points,x:xpts,total,verified:Boolean(vmap[s.x_handle]),holder:s.is_holder}; }
    // Include X-only campaigners on weekly/alltime
    if(scope!=="daily"){ for(const h of Object.keys(xmap)){ if(!best[h]) best[h]={handle:h,candidate:"",game:0,x:xmap[h],total:xmap[h],verified:Boolean(vmap[h]),holder:false}; } }
    const rows=Object.values(best).sort((a,b)=>b.total-a.total).slice(0,50);
    let prize=0; rows.forEach(r=>{r.prizeRank=r.verified?++prize:null;});
    return json({demo:false,rows});
  }catch(e){return json({error:e.message,rows:[]},500);}
}
