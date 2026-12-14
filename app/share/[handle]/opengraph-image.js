import {ImageResponse} from "next/og";
import {supabaseReady,sb} from "@/lib/server";
export const runtime="edge";
export const alt="Mandate Arena campaign result";
export const size={width:1200,height:630};
export const contentType="image/png";

export default async function Image({params}){
  const {handle}=await params;
  const h=String(handle||"").toLowerCase();
  let s=null;
  if(supabaseReady()){
    try{const rows=await sb(`scores?x_handle=eq.${h}&select=*&order=game_points.desc&limit=1`);s=rows&&rows[0]?rows[0]:null;}catch(e){}
  }
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",background:"#0b5a3a",color:"#f7f5ef",padding:"70px 80px",fontFamily:"sans-serif"}}>
      <div style={{fontSize:36,fontWeight:900,letterSpacing:4}}>MANDATE ARENA</div>
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        <div style={{fontSize:40,color:"#f2c94c",fontWeight:900}}>{"@"+h}</div>
        <div style={{fontSize:54,fontWeight:900,lineHeight:1.2}}>{s?`Finished ${s.finish_position}${s.finish_position===1?"st":s.finish_position===2?"nd":s.finish_position===3?"rd":"th"} — ${Number(s.vote_share).toFixed(1)}% of the vote, ${s.game_points} $MDT`:"Is on the campaign trail right now"}</div>
      </div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{fontSize:28,color:"#cfe6d8"}}>Think you can beat them? 14 days to election day.</div>
        <div style={{fontSize:24,background:"#f2c94c",color:"#0b5a3a",padding:"10px 26px",borderRadius:999,fontWeight:900}}>#MandateArena</div>
      </div>
    </div>,
    {...size}
  );
}
