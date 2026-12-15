import {supabaseReady,sb} from "@/lib/server";
import {SITE_URL,CANDIDATES,ZONES} from "@/lib/game";
import {replayGame,national,leaderOf,byId} from "@/lib/engine";
export const dynamic="force-dynamic";

async function getBest(handle){
  if(!supabaseReady()) return null;
  try{
    const rows=await sb(`scores?x_handle=eq.${handle}&select=*&order=game_points.desc&limit=1`);
    return rows&&rows[0]?rows[0]:null;
  }catch(e){return null;}
}

async function getLive(handle){
  if(!supabaseReady()) return null;
  try{
    const rows=await sb(`moves?x_handle=eq.${handle}&select=*&order=id.desc&limit=200`);
    if(!rows||!rows.length) return null;
    const seed=rows[0].seed;
    const camp=rows.filter(m=>m.seed===seed).sort((a,b)=>a.day-b.day);
    const rep=replayGame({seed,candidateId:camp[0].candidate_id,holder:Boolean(camp[0].is_holder),moves:camp});
    if(rep.error||!rep.state) return null;
    return rep.state;
  }catch(e){return null;}
}

export async function generateMetadata({params}){
  const {handle}=await params;
  const h=String(handle||"").toLowerCase();
  const s=await getBest(h);
  const live=s?null:await getLive(h);
  const desc=s?`@${h} finished ${s.finish_position} with ${s.game_points} $MDT points in Mandate Arena. Think you can beat them?`
    :live&&!live.finished?`@${h} is on Day ${live.day} of 14 on the Mandate Arena trail — ${national(live.shares)[live.candidateId].toFixed(1)}% of the vote. Think you can beat them?`
    :`@${h} is campaigning in Mandate Arena. Think you can beat them?`;
  return {title:`@${h} on Mandate Arena`,description:desc,openGraph:{title:`@${h} on Mandate Arena`,description:desc,type:"website"},twitter:{card:"summary_large_image",title:`@${h} on Mandate Arena`,description:desc}};
}

export default async function SharePage({params}){
  const {handle}=await params;
  const h=String(handle||"").toLowerCase();
  const s=await getBest(h);
  const live=s?null:await getLive(h);
  const join=`${SITE_URL}/?ref=${encodeURIComponent(h)}`;
  const liveNat=live&&!live.finished?national(live.shares):null;
  const liveStandings=liveNat?[...CANDIDATES].sort((a,b)=>liveNat[b.id]-liveNat[a.id]):null;
  const liveFinish=liveStandings?liveStandings.findIndex(c=>c.id===live.candidateId)+1:null;
  return (
    <main style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f5ef",fontFamily:"sans-serif",padding:24}}>
      <div style={{maxWidth:520,width:"100%",background:"#fff",borderRadius:24,padding:40,textAlign:"center",boxShadow:"0 12px 40px rgba(11,90,58,0.12)"}}>
        <img src="/mandate-logo.jpg" alt="Mandate Arena" style={{width:120,borderRadius:16}}/>
        <p style={{marginTop:24,fontSize:14,letterSpacing:3,fontWeight:900,color:"#0b5a3a"}}>MANDATE ARENA</p>
        <h1 style={{margin:"8px 0",fontSize:32}}>@{h}</h1>
        {s?(
          <div>
            <p style={{color:"#444",lineHeight:1.6}}>
              Finished <strong>{s.finish_position}{s.finish_position===1?"st":s.finish_position===2?"nd":s.finish_position===3?"rd":"th"}</strong> as {s.candidate} with <strong>{Number(s.vote_share).toFixed(1)}%</strong> of the national vote and <strong>{s.game_points} $MDT points</strong>.
            </p>
            {Array.isArray(s.badges)&&s.badges.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center",marginTop:8}}>
              {s.badges.map(b=><span key={b} style={{background:"linear-gradient(135deg,#f2c94c,#e0a800)",color:"#171b17",fontWeight:800,fontSize:12,padding:"4px 12px",borderRadius:999}}>{b}</span>)}
            </div>}
          </div>
        ):live&&!live.finished?(
          <div>
            <p style={{color:"#444",lineHeight:1.6}}>
              On <strong>Day {live.day} of 14</strong> as <strong>{byId(live.candidateId).name}</strong> — currently <strong>{liveFinish}{liveFinish===1?"st":liveFinish===2?"nd":liveFinish===3?"rd":"th"}</strong> on <strong>{liveNat[live.candidateId].toFixed(1)}%</strong> of the national vote, leading {ZONES.filter(z=>leaderOf(live.shares,z).id===live.candidateId).length} zone{ZONES.filter(z=>leaderOf(live.shares,z).id===live.candidateId).length===1?"":"s"}.
            </p>
            <div style={{textAlign:"left",margin:"18px 0 4px"}}>
              {liveStandings.slice(0,3).map((c,i)=>(
                <div key={c.id} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderBottom:"1px solid #eee7d8"}}>
                  <b style={{width:20}}>{i+1}</b>
                  <span style={{flex:1}}>{c.name}{c.id===live.candidateId?" (them)":""}</span>
                  <b>{liveNat[c.id].toFixed(1)}%</b>
                </div>
              ))}
            </div>
          </div>
        ):(
          <p style={{color:"#444",lineHeight:1.6}}>Is campaigning for the presidency right now on the Mandate Arena trail.</p>
        )}
        <a href={join} style={{display:"inline-block",marginTop:20,background:"#0b5a3a",color:"#fff",padding:"14px 32px",borderRadius:12,fontWeight:800,textDecoration:"none",fontSize:18}}>Think you can beat them? Play free</a>
        <p style={{marginTop:16,fontSize:12,color:"#999"}}>14 days • one move a day • your X engagement counts as votes</p>
      </div>
    </main>
  );
}
