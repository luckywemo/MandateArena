export const supabaseReady = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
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
