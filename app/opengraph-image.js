import {ImageResponse} from "next/og";
export const runtime="edge";
export const alt="Mandate Arena — 14 day Nigerian presidential campaign game";
export const size={width:1200,height:630};
export const contentType="image/png";
export default function Image(){
  return new ImageResponse(
    <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"space-between",background:"#0b5a3a",color:"#f7f5ef",padding:"70px 80px",fontFamily:"sans-serif"}}>
      <div style={{display:"flex",alignItems:"center",gap:24}}>
        <div style={{width:96,height:96,borderRadius:20,background:"#f2c94c",display:"flex",alignItems:"center",justifyContent:"center",fontSize:56,fontWeight:900,color:"#0b5a3a"}}>M</div>
        <div style={{fontSize:44,fontWeight:900,letterSpacing:4}}>MANDATE ARENA</div>
      </div>
      <div style={{fontSize:64,fontWeight:900,lineHeight:1.15,maxWidth:950}}>Run a 14 day Nigerian presidential campaign.</div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{fontSize:30,color:"#cfe6d8"}}>One move a day • Live X engagement counts • $MDT leaderboard</div>
        <div style={{fontSize:26,background:"#f2c94c",color:"#0b5a3a",padding:"12px 28px",borderRadius:999,fontWeight:900}}>#MandateArena</div>
      </div>
    </div>,
    {...size}
  );
}
