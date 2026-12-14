import {supabaseReady,sb,json,parsePostUrl,fetchXPost,verifiedSession,rateLimit,clientIp} from "@/lib/server";
import {normaliseHandle,validHandle,makeCode,weekKey,todayKey} from "@/lib/game";
export const dynamic="force-dynamic";
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const handle=normaliseHandle(b.handle);
  if(!validHandle(handle)) return json({error:"Enter a valid X handle."},400);
  if(!rateLimit("xc:"+handle+":"+clientIp(req),40)) return json({error:"Too many requests. Try again shortly."},429);
  if(supabaseReady()&&!await verifiedSession(handle,b.token)) return json({error:"Verify your X handle on this device first. Campaign codes are only for verified handles."},403);
  if(b.action==="register"){
    if(!supabaseReady()) return json({demo:true,code:b.existingCode||makeCode("MA")});
    const rows=await sb(`x_campaigns?x_handle=eq.${handle}&select=*`);
    if(rows&&rows[0]) return json({demo:false,code:rows[0].code});
    const code=makeCode("MA");
    await sb("x_campaigns",{method:"POST",body:JSON.stringify({x_handle:handle,code,candidate:b.candidate||null})});
    return json({demo:false,code});
  }
  if(b.action==="submit"||b.action==="refresh"){
    const parsed=parsePostUrl(b.postUrl);
    if(!parsed) return json({error:"Paste a valid X post link."},400);
    if(parsed.handle!==handle) return json({error:"That post is not from @"+handle+"."},400);
    let code=b.code;
    if(supabaseReady()){
      const rows=await sb(`x_campaigns?x_handle=eq.${handle}&select=*`);
      if(!rows||!rows[0]) return json({error:"Get your campaign code first."},400);
      code=rows[0].code;
    }
    const post=await fetchXPost(parsed.handle,parsed.id);
    if(!post) return json({error:"Could not read that post. Check the link and try again."},400);
    if(post.author!==handle) return json({error:"That post author does not match @"+handle+"."},400);
    if(code&&!post.text.includes(code)) return json({error:"Your post must include your campaign code "+code+"."},400);
    if(!/#MandateArena/i.test(post.text)) return json({error:"Your post must include #MandateArena."},400);
    const engagements=post.likes+post.replies+post.reposts+post.quotes;
    if(supabaseReady()){
      const existing=await sb(`x_posts?post_id=eq.${parsed.id}&select=id`);
      if(existing&&existing[0]){
        await sb(`x_posts?id=eq.${existing[0].id}`,{method:"PATCH",body:JSON.stringify({likes:post.likes,replies:post.replies,reposts:post.reposts,quotes:post.quotes,engagements,updated_at:new Date().toISOString()})});
      }else{
        await sb("x_posts",{method:"POST",body:JSON.stringify({x_handle:handle,post_id:parsed.id,post_url:b.postUrl,likes:post.likes,replies:post.replies,reposts:post.reposts,quotes:post.quotes,engagements,week_key:weekKey(),day_key:todayKey(),updated_at:new Date().toISOString()})});
      }
    }
    return json({demo:!supabaseReady(),post:{...post,engagements,url:b.postUrl,postId:parsed.id}});
  }
  if(b.action==="mine"){
    if(!supabaseReady()) return json({demo:true,posts:[]});
    const posts=await sb(`x_posts?x_handle=eq.${handle}&select=*&order=created_at.desc`);
    const camp=await sb(`x_campaigns?x_handle=eq.${handle}&select=code`);
    return json({demo:false,code:camp&&camp[0]?camp[0].code:null,posts});
  }
  return json({error:"Unknown action."},400);
}
