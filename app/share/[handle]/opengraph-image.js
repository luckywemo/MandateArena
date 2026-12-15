import {ImageResponse} from "next/og";
import {supabaseReady,sb} from "@/lib/server";
import {SITE_URL} from "@/lib/game";
export const runtime="edge";
export const alt="Mandate Arena campaign result";
export const size={width:1200,height:630};
export const contentType="image/png";

async function logoData(){
  try{
    const r=await fetch(SITE_URL+"/mandate-logo.jpg");
    const buf=await r.arrayBuffer();
    let bin="";const bytes=new Uint8Array(buf);
    for(let i=0;i<bytes.length;i+=4096)bin+=String.fromCharCode(...bytes.subarray(i,i+4096));
    return "data:image/jpeg;base64,"+btoa(bin);
  }catch(e){return "";}
}

export default async function Image({params}){
  const {handle}=await params;
  const h=String(handle||"").toLowerCase();
  let s=null;
  if(supabaseReady()){
    try{const rows=await sb(`scores?x_handle=eq.${h}&select=*&order=game_points.desc&limit=1`);s=rows&&rows[0]?rows[0]:null;}catch(e){}
  }
  const logo=await logoData();
  const ord=(n)=>n===1?"st":n===2?"nd":n===3?"rd":"th";

  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",background:"#083a26",fontFamily:"sans-serif",position:"relative",overflow:"hidden"}}>
      <div style={{display:"flex",flexDirection:"column",width:70,height:"100%"}}>
        <div style={{flex:1,background:"#0b7a43"}}/>
        <div style={{flex:1,background:"#f7f5ef"}}/>
        <div style={{flex:1,background:"#0b7a43"}}/>
      </div>
      <div style={{position:"absolute",left:120,top:60,width:520,height:520,borderRadius:999,background:"#0e5f3d",display:"flex"}}/>
      <div style={{position:"absolute",left:170,top:110,width:420,height:420,borderRadius:999,background:"#127a4c",display:"flex"}}/>

      <div style={{display:"flex",alignItems:"center",gap:48,paddingTop:60,paddingBottom:60,paddingLeft:64,paddingRight:64,flex:1}}>
        {logo&&<div style={{display:"flex",width:340,height:340,borderRadius:36,background:"#f7f5ef",padding:16,boxShadow:"0 18px 50px rgba(0,0,0,.35)"}}>
          <img src={logo} width={308} height={308} style={{borderRadius:22,objectFit:"cover"}}/>
        </div>}

        <div style={{display:"flex",flexDirection:"column",flex:1}}>
          <div style={{fontSize:26,fontWeight:900,letterSpacing:6,color:"#f2c94c",marginBottom:12}}>MANDATE ARENA</div>
          <div style={{fontSize:42,fontWeight:900,color:"#f7f5ef",marginBottom:8}}>{"@"+h}</div>
          <div style={{fontSize:44,fontWeight:900,color:"#f7f5ef",lineHeight:1.15,marginBottom:22}}>
            {s?`Finished ${s.finish_position}${ord(s.finish_position)} — ${Number(s.vote_share).toFixed(1)}% of the vote, ${s.game_points} $MDT`:"Is on the campaign trail right now"}
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{fontSize:23,color:"#9fc3ae"}}>Think you can beat them?</div>
            <div style={{fontSize:25,fontWeight:900,background:"#f2c94c",color:"#0b5a3a",padding:"11px 26px",borderRadius:999}}>#MandateArena</div>
          </div>
        </div>
      </div>
    </div>,
    {...size}
  );
}
