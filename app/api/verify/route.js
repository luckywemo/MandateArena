import {supabaseReady,sb,json,parsePostUrl,fetchXPost,makeToken,rateLimit,clientIp} from "@/lib/server";
import {normaliseHandle,validHandle,makeCode} from "@/lib/game";
export const dynamic="force-dynamic";
export async function POST(req){
  const b=await req.json().catch(()=>({}));
  const handle=normaliseHandle(b.handle);
  if(!validHandle(handle)) return json({error:"Enter a valid X handle."},400);
  if(!rateLimit("vf:"+clientIp(req),20)) return json({error:"Too many requests. Try again shortly."},429);
  if(b.action==="request"){
    const code=makeCode("VERIFY");
    if(supabaseReady()){
      try{
        const existing=await sb(`verifications?x_handle=eq.${handle}&select=*`);
        const ex=existing&&existing[0];
        if(ex&&ex.verified){
          await sb(`verifications?x_handle=eq.${handle}`,{method:"PATCH",body:JSON.stringify({code,updated_at:new Date().toISOString()})});
          return json({verified:true,needsReconfirm:true,code});
        }
        if(ex&&ex.code) return json({demo:false,verified:false,code:ex.code});
        await sb("verifications?on_conflict=x_handle",{method:"POST",prefer:"resolution=merge-duplicates,return=representation",body:JSON.stringify({x_handle:handle,code,verified:false,updated_at:new Date().toISOString()})});
      }catch(e){return json({error:e.message},500);}
    }
    return json({demo:!supabaseReady(),verified:false,code});
  }
  if(b.action==="confirm"){
    const parsed=parsePostUrl(b.postUrl);
    if(!parsed) return json({error:"Paste a valid X post link."},400);
    if(parsed.handle!==handle) return json({error:"That post is not from @"+handle+"."},400);
    let expected=b.code; let already=false; let vrow=null;
    if(supabaseReady()){
      const rows=await sb(`verifications?x_handle=eq.${handle}&select=*`);
      if(!rows||!rows[0]) return json({error:"Request a verification code first."},400);
      vrow=rows[0];
      already=Boolean(rows[0].verified);
      if(already&&!rows[0].code) return json({error:"Request a code first to link this device."},400);
      expected=rows[0].code||b.code;
    }
    const post=await fetchXPost(parsed.handle,parsed.id);
    if(!post) return json({error:"Could not read that post. Check the link and try again."},400);
    if(post.author!==handle) return json({error:"That post author does not match @"+handle+"."},400);
    if(!post.text.includes(expected)) return json({error:"That post does not contain your verification code "+expected+"."},400);
    if(!/#MandateArena/i.test(post.text)) return json({error:"That post must include #MandateArena."},400);
    if(supabaseReady()){
      // Re-issue the existing token when present so a second device can link
      // without invalidating the first — the post-a-code step is the auth boundary.
      const token=vrow.session_token||makeToken();
      await sb(`verifications?x_handle=eq.${handle}`,{method:"PATCH",body:JSON.stringify({verified:true,verified_at:new Date().toISOString(),session_token:token,code:null,updated_at:new Date().toISOString()})});
      if(!already){
        const ref=normaliseHandle(b.ref);
        if(ref&&ref!==handle&&validHandle(ref)){
          try{await sb("referrals?on_conflict=referee",{method:"POST",prefer:"resolution=ignore-duplicates,return=minimal",body:JSON.stringify({referrer:ref,referee:handle})});}catch(e){}
        }
      }
      return json({verified:true,demo:false,token});
    }
    return json({verified:true,demo:true});
  }
  if(b.action==="status"){
    if(!supabaseReady()) return json({demo:true,verified:false});
    const rows=await sb(`verifications?x_handle=eq.${handle}&select=verified`);
    return json({demo:false,verified:Boolean(rows&&rows[0]&&rows[0].verified)});
  }
  return json({error:"Unknown action."},400);
}
