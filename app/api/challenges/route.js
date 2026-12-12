import {supabaseReady,sb,json} from "@/lib/server";
import {normaliseHandle,validHandle,makeCode} from "@/lib/game";
export const dynamic="force-dynamic";
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const handle=normaliseHandle(b.handle);
  if(!validHandle(handle)) return json({error:"Enter a valid X handle."},400);
  const code=makeCode("H2H"); const seed=code+"-"+Date.now();
  if(supabaseReady()){try{await sb("challenges",{method:"POST",body:JSON.stringify({code,challenger:handle,seed})});}catch(e){return json({error:e.message},500);}}
  return json({demo:!supabaseReady(),code,seed});
}
export async function GET(req){
  const code=new URL(req.url).searchParams.get("code");
  if(!code) return json({error:"Missing code."},400);
  if(!supabaseReady()) return json({demo:true,challenge:null});
  const rows=await sb(`challenges?code=eq.${encodeURIComponent(code)}&select=*`);
  return json({demo:false,challenge:rows&&rows[0]?rows[0]:null});
}
