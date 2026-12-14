import {supabaseReady,sb,json} from "@/lib/server";
export const dynamic="force-dynamic";
export async function GET(){
  if(!supabaseReady()) return json({demo:true,items:[]});
  try{
    const items=await sb("moves?select=x_handle,move_id,travel_zone,day,created_at&order=created_at.desc&limit=20");
    return json({demo:false,items:items||[]});
  }catch(e){return json({error:e.message,items:[]},500);}
}
