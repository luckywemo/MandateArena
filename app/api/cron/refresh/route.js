import {supabaseReady,sb,json,parsePostUrl,fetchXPost} from "@/lib/server";
export const dynamic="force-dynamic";
export async function GET(req){
  const secret=process.env.CRON_SECRET;
  if(secret&&req.headers.get("authorization")!=="Bearer "+secret) return json({error:"Unauthorized."},401);
  if(!supabaseReady()) return json({demo:true,updated:0});
  try{
    const posts=await sb("x_posts?select=id,post_url&order=updated_at.asc&limit=50");
    let updated=0;
    for(const p of posts||[]){
      const parsed=parsePostUrl(p.post_url);
      if(!parsed) continue;
      const post=await fetchXPost(parsed.handle,parsed.id);
      if(!post) continue;
      const engagements=post.likes+post.replies+post.reposts+post.quotes;
      await sb(`x_posts?id=eq.${p.id}`,{method:"PATCH",body:JSON.stringify({likes:post.likes,replies:post.replies,reposts:post.reposts,quotes:post.quotes,engagements,updated_at:new Date().toISOString()})});
      updated++;
    }
    return json({ok:true,updated});
  }catch(e){return json({error:e.message},500);}
}
