import {supabaseReady,sb,json,tokenOk,rateLimit,clientIp} from "@/lib/server";
import {normaliseHandle,validHandle,ZONES,MOVES,SEASON_DAYS,todayKey} from "@/lib/game";
export const dynamic="force-dynamic";
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const handle=normaliseHandle(b.handle);
  if(!validHandle(handle)) return json({error:"Enter a valid X handle."},400);
  if(!rateLimit("mv:"+handle+":"+clientIp(req),60)) return json({error:"Too many requests. Try again shortly."},429);
  if(!supabaseReady()) return json({demo:true,ok:true});
  const seed=String(b.seed||"");
  if(!seed||seed.length>100) return json({error:"Invalid campaign."},400);
  const secret=String(b.secret||"");
  if(secret.length<8||secret.length>80) return json({error:"Invalid campaign."},400);
  const day=Number(b.day);
  if(!MOVES.find(m=>m.id===b.moveId)) return json({error:"Invalid move."},400);
  if(!ZONES.includes(b.travelZone)) return json({error:"Invalid zone."},400);
  const candId=String(b.candidateId||"");
  const mode=String(b.mode||"season");
  if(mode==="daily"&&!seed.startsWith("daily-")) return json({error:"Invalid daily challenge seed."},400);
  try{
    if(!await tokenOk(handle,b.token)) return json({error:"This device is not linked to that handle."},403);
    const prev=await sb(`moves?x_handle=eq.${handle}&seed=eq.${encodeURIComponent(seed)}&select=*&order=day.desc&limit=1`);
    const expectedDay=prev&&prev[0]?prev[0].day+1:1;
    if(day!==expectedDay) return json({error:"Expected day "+expectedDay+"."},409);
    if(prev&&prev[0]&&prev[0].move_secret&&prev[0].move_secret!==secret) return json({error:"Campaign key mismatch."},403);
    if(day>SEASON_DAYS) return json({error:"Campaign already finished."},409);
    const today=todayKey();
    if(prev&&prev[0]&&prev[0].move_date===today) return json({error:"You already played today."},409);
    if(prev&&prev[0]&&(prev[0].candidate_id!==candId||prev[0].mode!==mode||Boolean(prev[0].is_holder)!==Boolean(b.holder)))
      return json({error:"Campaign data changed mid-game."},409);
    await sb("moves",{method:"POST",body:JSON.stringify({x_handle:handle,seed,day,move_date:today,move_id:String(b.moveId),travel_zone:b.travelZone,debate_pick:b.debatePick??null,promise_id:b.promiseId?String(b.promiseId):null,attack_id:b.attackId?String(b.attackId):null,dilemma_pick:b.dilemmaPick??null,candidate_id:candId,mode,is_holder:Boolean(b.holder),challenge_code:String(b.challengeCode||""),move_secret:secret})});
    return json({ok:true,demo:false});
  }catch(e){return json({error:e.message},500);}
}
