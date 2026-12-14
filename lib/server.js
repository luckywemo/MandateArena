export const supabaseReady = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export function makeToken(){ const a=new Uint8Array(24); crypto.getRandomValues(a); return [...a].map(x=>x.toString(16).padStart(2,"0")).join(""); }
// Issued-token check: once a handle has a session token, writes must carry it.
// Handles with no token yet (unverified or legacy) stay open for move logging.
export async function tokenOk(handle, token){
  const rows=await sb(`verifications?x_handle=eq.${handle}&select=session_token`);
  const t=rows&&rows[0]&&rows[0].session_token;
  return !t || t===String(token||"");
}
// Verified + bound: for writes that must belong to a proven handle owner.
// Fails closed — a schema/DB error denies rather than crashing the route.
export async function verifiedSession(handle, token){
  try{
    const rows=await sb(`verifications?x_handle=eq.${handle}&select=verified,session_token`);
    const r=rows&&rows[0];
    return Boolean(r&&r.verified&&r.session_token&&r.session_token===String(token||""));
  }catch{ return false; }
}
// Per-instance rate limiting. Serverless resets between cold starts, so this is
// a light guard, not a hard wall — still stops casual abuse on warm instances.
const rl=new Map();
export function clientIp(req){ return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"local"; }
export function rateLimit(key,max=30,windowMs=600000){
  const now=Date.now(); const e=rl.get(key);
  if(rl.size>5000) rl.clear();
  if(!e||now-e.t>windowMs){rl.set(key,{t:now,n:1});return true;}
  e.n++; return e.n<=max;
}
export async function sb(path, options={}) {
  const base = process.env.SUPABASE_URL.replace(/\/$/,"");
  const res = await fetch(`${base}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: options.prefer || "return=representation",
      ...(options.headers||{})
    },
    cache: "no-store"
  });
  const text = await res.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error(typeof data === "object" ? (data.message||JSON.stringify(data)) : String(data));
  return data;
}
export function parsePostUrl(url){
  const m = String(url||"").match(/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/);
  return m ? {handle:m[1].toLowerCase(), id:m[2]} : null;
}
export async function fetchXPost(handle, id){
  const urls = [
    `https://api.fxtwitter.com/${handle}/status/${id}`,
    `https://api.vxtwitter.com/${handle}/status/${id}`
  ];
  for (const u of urls){
    try{
      const r = await fetch(u,{headers:{"User-Agent":"MandateArena/1.0"},cache:"no-store"});
      if(!r.ok) continue;
      const j = await r.json();
      const t = j.tweet || j;
      if(!t) continue;
      const author = String(t.author?.screen_name || t.user_screen_name || "").toLowerCase();
      return {
        author,
        text: t.text || "",
        likes: t.likes ?? t.favorite_count ?? 0,
        replies: t.replies ?? t.reply_count ?? 0,
        reposts: t.retweets ?? t.repost_count ?? 0,
        quotes: t.quotes ?? t.quote_count ?? 0
      };
    }catch(e){/* try fallback */}
  }
  return null;
}
export function json(data,status=200){return Response.json(data,{status});}
