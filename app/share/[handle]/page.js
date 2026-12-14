import {supabaseReady,sb} from "@/lib/server";
import {SITE_URL} from "@/lib/game";
export const dynamic="force-dynamic";

async function getBest(handle){
  if(!supabaseReady()) return null;
  try{
    const rows=await sb(`scores?x_handle=eq.${handle}&select=*&order=game_points.desc&limit=1`);
    return rows&&rows[0]?rows[0]:null;
  }catch(e){return null;}
}

export async function generateMetadata({params}){
  const h=String(params.handle||"").toLowerCase();
  const s=await getBest(h);
  const desc=s?`@${h} finished ${s.finish_position} with ${s.game_points} $MDT points in Mandate Arena. Think you can beat them?`:`@${h} is campaigning in Mandate Arena. Think you can beat them?`;
  return {title:`@${h} on Mandate Arena`,description:desc,openGraph:{title:`@${h} on Mandate Arena`,description:desc,type:"website"},twitter:{card:"summary_large_image",title:`@${h} on Mandate Arena`,description:desc}};
}

export default async function SharePage({params}){
  const h=String(params.handle||"").toLowerCase();
  const s=await getBest(h);
  const join=`${SITE_URL}/?ref=${encodeURIComponent(h)}`;
  return (
    <main style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f7f5ef",fontFamily:"sans-serif",padding:24}}>
      <div style={{maxWidth:520,width:"100%",background:"#fff",borderRadius:24,padding:40,textAlign:"center",boxShadow:"0 12px 40px rgba(11,90,58,0.12)"}}>
        <img src="/mandate-logo.jpg" alt="Mandate Arena" style={{width:120,borderRadius:16}}/>
        <p style={{marginTop:24,fontSize:14,letterSpacing:3,fontWeight:900,color:"#0b5a3a"}}>MANDATE ARENA</p>
        <h1 style={{margin:"8px 0",fontSize:32}}>@{h}</h1>
        {s?(
          <p style={{color:"#444",lineHeight:1.6}}>
            Finished <strong>{s.finish_position}{s.finish_position===1?"st":s.finish_position===2?"nd":s.finish_position===3?"rd":"th"}</strong> as {s.candidate} with <strong>{Number(s.vote_share).toFixed(1)}%</strong> of the national vote and <strong>{s.game_points} $MDT points</strong>.
          </p>
        ):(
          <p style={{color:"#444",lineHeight:1.6}}>Is campaigning for the presidency right now on the Mandate Arena trail.</p>
        )}
        <a href={join} style={{display:"inline-block",marginTop:20,background:"#0b5a3a",color:"#fff",padding:"14px 32px",borderRadius:12,fontWeight:800,textDecoration:"none",fontSize:18}}>Think you can beat them? Play free</a>
        <p style={{marginTop:16,fontSize:12,color:"#999"}}>14 days • one move a day • your X engagement counts as votes</p>
      </div>
    </main>
  );
}
