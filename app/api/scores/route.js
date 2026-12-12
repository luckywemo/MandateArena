import {supabaseReady,sb,json} from "@/lib/server";
import {weekKey,todayKey,normaliseHandle,validHandle} from "@/lib/game";
export const dynamic="force-dynamic";
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const handle=normaliseHandle(b.handle);
  if(!validHandle(handle)) return json({error:"Enter a valid X handle."},400);
  if(!supabaseReady()) return json({demo:true,saved:"local"});
  try{
    const row={x_handle:handle,candidate:String(b.candidate||""),mode:String(b.mode||"season"),vote_share:Number(b.voteShare||0),finish_position:Number(b.finish||7),trust:Number(b.trust||0),zones_won:Number(b.zonesWon||0),game_points:Number(b.points||0),is_holder:Boolean(b.holder),week_key:weekKey(),day_key:todayKey(),seed:b.seed?String(b.seed):null,streak:Number(b.streak||0),streak_bonus:Number(b.streakBonus||0)};
    await sb("scores",{method:"POST",body:JSON.stringify(row)});
    if(b.challengeCode){
      const ch=await sb(`challenges?code=eq.${encodeURIComponent(b.challengeCode)}&select=*`);
      if(ch&&ch[0]){const c=ch[0];const patch=c.challenger===handle?{challenger_points:row.game_points}:{opponent:handle,opponent_points:row.game_points};await sb(`challenges?code=eq.${encodeURIComponent(b.challengeCode)}`,{method:"PATCH",body:JSON.stringify(patch)});}
    }
    return json({demo:false,saved:"supabase"});
  }catch(e){return json({error:e.message},500);}
}
