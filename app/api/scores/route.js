import {supabaseReady,sb,json,verifiedSession,rateLimit,clientIp} from "@/lib/server";
import {weekKey,todayKey,normaliseHandle,validHandle,SEASON_DAYS,dayDiff,ZONES} from "@/lib/game";
import {byId,replayGame} from "@/lib/engine";
export const dynamic="force-dynamic";
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const handle=normaliseHandle(b.handle);
  if(!validHandle(handle)) return json({error:"Enter a valid X handle."},400);
  if(!rateLimit("sc:"+handle+":"+clientIp(req),30)) return json({error:"Too many requests. Try again shortly."},429);
  if(!supabaseReady()) return json({demo:true,saved:"local"});
  const seed=b.seed?String(b.seed):"";
  try{
    if(!await verifiedSession(handle,b.token)) return json({error:"Verify your X handle on this device before your score can be saved."},403);
    const moves=await sb(`moves?x_handle=eq.${handle}&seed=eq.${encodeURIComponent(seed)}&select=*&order=day.asc`);
    if(!moves||moves.length!==SEASON_DAYS) return json({error:"This campaign has no server-recorded days. Play through all "+SEASON_DAYS+" days first."},400);
    const first=moves[0];
    if(first.mode==="daily"&&seed!=="daily-"+first.move_date) return json({error:"Daily challenge seed does not match its start date."},400);
    if(first.mode==="h2h"&&first.challenge_code&&seed!==first.challenge_code) return json({error:"Head to head seed does not match the challenge code."},400);
    for(let i=0;i<moves.length;i++) if(moves[i].day!==i+1) return json({error:"Campaign days are not sequential."},400);
    if(moves.some(m=>m.candidate_id!==first.candidate_id||m.mode!==first.mode||Boolean(m.is_holder)!==Boolean(first.is_holder)))
      return json({error:"Inconsistent campaign data."},400);
    const rep=replayGame({seed,candidateId:first.candidate_id,holder:Boolean(first.is_holder),moves});
    if(rep.error||!rep.state.finished||!rep.state.result) return json({error:"Campaign replay failed validation."},400);
    const r=rep.state.result;
    const lastDate=moves[moves.length-1].move_date;
    // Badges are recomputed server-side from the replayed campaign — clients can't claim them.
    const badges=[];
    if(r.finish===1) badges.push("President-elect");
    if(r.finish===1&&first.candidate_id==="sowore") badges.push("Giant slayer");
    if(r.zonesWon===ZONES.length) badges.push("Zone sweep");
    if(rep.state.streak>=SEASON_DAYS) badges.push("Iron campaigner");
    const missed=moves.some((m,i)=>i>0&&dayDiff(moves[i-1].move_date,m.move_date)>1)||dayDiff(first.move_date,todayKey())>SEASON_DAYS;
    if(r.finish===1&&missed) badges.push("Comeback kid");
    if(r.finish===1&&!moves.some(m=>m.move_id==="attack")) badges.push("Clean campaigner");
    if(r.finish===1&&rep.state.trust>=90) badges.push("Trusted leader");
    const row={x_handle:handle,candidate:byId(first.candidate_id).name,mode:first.mode,vote_share:r.share,finish_position:r.finish,trust:Math.round(rep.state.trust),zones_won:r.zonesWon,game_points:r.points,is_holder:Boolean(first.is_holder),week_key:weekKey(lastDate),day_key:lastDate,seed,streak:rep.state.streak,streak_bonus:r.sBonus,badges};
    await sb("scores",{method:"POST",body:JSON.stringify(row)});
    const challengeCode=first.challenge_code||b.challengeCode;
    if(challengeCode){
      const ch=await sb(`challenges?code=eq.${encodeURIComponent(challengeCode)}&select=*`);
      if(ch&&ch[0]){const c=ch[0];
        const patch=c.challenger===handle?(row.game_points>(c.challenger_points??-1)?{challenger_points:row.game_points}:null)
          :(!c.opponent||c.opponent===handle)&&row.game_points>(c.opponent_points??-1)?{opponent:handle,opponent_points:row.game_points}:null;
        if(patch)await sb(`challenges?code=eq.${encodeURIComponent(challengeCode)}`,{method:"PATCH",body:JSON.stringify(patch)});}
    }
    return json({demo:false,saved:"supabase"});
  }catch(e){return json({error:e.message},500);}
}
