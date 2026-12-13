import {supabaseReady,sb,json} from "@/lib/server";
import {weekKey,todayKey,normaliseHandle,validHandle,SEASON_DAYS} from "@/lib/game";
import {byId,replayGame} from "@/lib/engine";
export const dynamic="force-dynamic";
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const handle=normaliseHandle(b.handle);
  if(!validHandle(handle)) return json({error:"Enter a valid X handle."},400);
  if(!supabaseReady()) return json({demo:true,saved:"local"});
  const seed=b.seed?String(b.seed):"";
  try{
    const ver=await sb(`verifications?x_handle=eq.${handle}&select=verified`);
    if(!ver||!ver[0]||!ver[0].verified) return json({error:"Verify your X handle before your score can be saved."},403);
    const moves=await sb(`moves?x_handle=eq.${handle}&seed=eq.${encodeURIComponent(seed)}&select=*&order=day.asc`);
    if(!moves||moves.length!==SEASON_DAYS) return json({error:"This campaign has no server-recorded days. Play through all "+SEASON_DAYS+" days first."},400);
    const first=moves[0];
    for(let i=0;i<moves.length;i++) if(moves[i].day!==i+1) return json({error:"Campaign days are not sequential."},400);
    if(moves.some(m=>m.candidate_id!==first.candidate_id||m.mode!==first.mode||Boolean(m.is_holder)!==Boolean(first.is_holder)))
      return json({error:"Inconsistent campaign data."},400);
    const rep=replayGame({seed,candidateId:first.candidate_id,holder:Boolean(first.is_holder),moves});
    if(rep.error||!rep.state.finished||!rep.state.result) return json({error:"Campaign replay failed validation."},400);
    const r=rep.state.result;
    const row={x_handle:handle,candidate:byId(first.candidate_id).name,mode:first.mode,vote_share:r.share,finish_position:r.finish,trust:Math.round(rep.state.trust),zones_won:r.zonesWon,game_points:r.points,is_holder:Boolean(first.is_holder),week_key:weekKey(),day_key:todayKey(),seed,streak:rep.state.streak,streak_bonus:r.sBonus};
    await sb("scores",{method:"POST",body:JSON.stringify(row)});
    const challengeCode=first.challenge_code||b.challengeCode;
    if(challengeCode){
      const ch=await sb(`challenges?code=eq.${encodeURIComponent(challengeCode)}&select=*`);
      if(ch&&ch[0]){const c=ch[0];const patch=c.challenger===handle?{challenger_points:row.game_points}:(!c.opponent||c.opponent===handle?{opponent:handle,opponent_points:row.game_points}:null);if(patch)await sb(`challenges?code=eq.${encodeURIComponent(challengeCode)}`,{method:"PATCH",body:JSON.stringify(patch)});}
    }
    return json({demo:false,saved:"supabase"});
  }catch(e){return json({error:e.message},500);}
}
