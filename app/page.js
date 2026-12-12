"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ZONES, CANDIDATES, MOVES, PROMISES, DEBATES, EVENTS, seeded, fmtMoney, normaliseHandle, validHandle, todayKey, streakBonus, SEASON_DAYS } from "@/lib/game";

const byId = (id) => CANDIDATES.find(c => c.id === id);
const initials = (name) => name.split(" ").map(w => w[0]).slice(0,2).join("");
function lagosDate(offset=0){ const d=new Date(new Date().toLocaleString("en-US",{timeZone:"Africa/Lagos"})); d.setDate(d.getDate()+offset); return d.toLocaleDateString("en-CA"); }
function dayDiff(a,b){ return Math.round((new Date(b)-new Date(a))/86400000); }
async function api(path, body){
  const r = await fetch(path, body ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)} : undefined);
  const j = await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(j.error || "Something went wrong. Try again.");
  return j;
}
function initShares(rng){
  const shares={};
  for(const z of ZONES){
    shares[z]={};
    for(const c of CANDIDATES){
      let v=100/7 + (rng()-0.5)*1.2;
      if(c.home===z) v+=5.7;
      if(c.weak===z) v-=5.3;
      shares[z][c.id]=Math.max(3,v);
    }
    normaliseZone(shares,z);
  }
  return shares;
}
function normaliseZone(shares,z){
  const total=Object.values(shares[z]).reduce((a,b)=>a+b,0);
  for(const id in shares[z]) shares[z][id]=shares[z][id]/total*100;
}
function gain(shares,zone,candId,delta){
  const others=CANDIDATES.filter(c=>c.id!==candId);
  shares[zone][candId]=Math.min(62,Math.max(2,shares[zone][candId]+delta));
  const rest=100-shares[zone][candId];
  const otherTotal=others.reduce((a,c)=>a+shares[zone][c.id],0)||1;
  for(const c of others) shares[zone][c.id]=Math.max(1.5,shares[zone][c.id]/otherTotal*rest);
  normaliseZone(shares,zone);
}
function national(shares){
  const out={};
  for(const c of CANDIDATES) out[c.id]=ZONES.reduce((a,z)=>a+shares[z][c.id],0)/ZONES.length;
  return out;
}
function leaderOf(shares,zone){ return [...CANDIDATES].sort((a,b)=>shares[zone][b.id]-shares[zone][a.id])[0]; }

const ZONE_SHAPES={
  "North West":"20,34 282,20 302,172 42,192",
  "North East":"312,20 580,42 558,192 312,172",
  "North Central":"150,192 452,182 472,302 128,312",
  "South West":"34,302 212,314 202,432 42,432",
  "South South":"216,316 388,306 392,436 208,436",
  "South East":"398,306 560,202 576,432 398,436"
};
const ZONE_XY={"North West":[150,104],"North East":[442,104],"North Central":[300,246],"South West":[122,372],"South South":[300,374],"South East":[482,350]};

function CampaignMap({shares,playerId,travelZone,onZone,colourblind}){
  const nat=national(shares);
  return <div className="map-wrap" aria-label="Nigeria campaign trail map">
    <svg viewBox="0 0 600 460" role="img" aria-label="Six zones of Nigeria coloured by the candidate leading each zone">
      {ZONES.map(z=>{const lead=leaderOf(shares,z);const [x,y]=ZONE_XY[z];return <g key={z} onClick={()=>onZone&&onZone(z)} style={{cursor:onZone?"pointer":"default"}}>
        <polygon points={ZONE_SHAPES[z]} fill={lead.color} fillOpacity={travelZone===z?0.62:0.38} stroke={travelZone===z?"#171b17":"#fff"} strokeWidth={travelZone===z?5:3}/>
        {colourblind&&<polygon points={ZONE_SHAPES[z]} fill="url(#hatch)" opacity="0.35"/>}
        <text x={x} y={y-8} textAnchor="middle" className="zone-label">{z}</text>
        <text x={x} y={y+13} textAnchor="middle" className="zone-sub">{lead.name.split(" ").slice(-1)[0]} {shares[z][lead.id].toFixed(1)}%</text>
        <text x={x} y={y+32} textAnchor="middle" className="zone-sub">You {shares[z][playerId].toFixed(1)}%</text>
      </g>;})}
      <defs><pattern id="hatch" width="10" height="10" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="5" height="10" fill="#fff"/></pattern></defs>
      {CANDIDATES.filter(c=>c.id!==playerId).map((c,i)=>{const [x,y]=ZONE_XY[c.home];return <g key={c.id} className="convoy" style={{transform:`translate(${x-58+i*19}px,${y+48}px)`}}><circle r="10" fill={c.color} stroke="#fff" strokeWidth="2"/><text textAnchor="middle" dy="3.5" fontSize="8" fontWeight="900" fill="#fff">{initials(c.name)}</text></g>;})}
      {travelZone&&<g className="convoy" style={{transform:`translate(${ZONE_XY[travelZone][0]}px,${ZONE_XY[travelZone][1]+58}px)`}}>
        <circle r="17" fill="#171b17" stroke="#f2c94c" strokeWidth="4"/><text textAnchor="middle" dy="4" fontSize="10" fontWeight="900" fill="#fff">{initials(byId(playerId).name)}</text>
        <text textAnchor="middle" y="34" fontSize="11" fontWeight="900" fill="#171b17">YOUR CONVOY</text>
      </g>}
    </svg>
    <p className="small muted" style={{padding:"0 16px 12px",margin:0}}>Tap a zone to travel there today. Zone colour shows who leads that zone. National vote: you are on {nat[playerId].toFixed(1)}%.</p>
  </div>;
}

function BallotBox({share,fx,finished}){
  const fill=Math.max(6,Math.min(92,share*2.6));
  return <div className={"ballot-box "+(fx==="shake"?"shake":finished?"open-reveal":"")}>
    {fx==="drop"&&<span className="ballot-paper" key={share}>✓ VOTE</span>}
    <img src="/mandate-logo.jpg" alt="The Mandate ballot box logo"/>
    <div className="ballot-fill" style={{height:fill+"%"}} aria-hidden="true"/>
    <p style={{textAlign:"center",fontWeight:850,margin:"10px 0 0"}}>{finished?"The ballot box is open":`Your ballot box is ${Math.round(fill)}% full`}</p>
    <p className="small muted" style={{textAlign:"center",margin:0}}>National vote share {share.toFixed(1)}%</p>
  </div>;
}

export default function Home(){
  const [tab,setTab]=useState("home");
  const [demo,setDemo]=useState(true);
  const [terms,setTerms]=useState(false);
  const [handle,setHandle]=useState("");
  const [savedHandle,setSavedHandle]=useState("");
  const [verified,setVerified]=useState(false);
  const [verifyCode,setVerifyCode]=useState("");
  const [verifyUrl,setVerifyUrl]=useState("");
  const [holder,setHolder]=useState(false);
  const [candidateId,setCandidateId]=useState("obi");
  const [mode,setMode]=useState("season");
  const [game,setGame]=useState(null);
  const [travelZone,setTravelZone]=useState("South East");
  const [moveId,setMoveId]=useState("rally");
  const [debatePick,setDebatePick]=useState(0);
  const [promiseId,setPromiseId]=useState("jobs");
  const [attackId,setAttackId]=useState("tinubu");
  const [challengeCode,setChallengeCode]=useState("");
  const [joinCode,setJoinCode]=useState("");
  const [xCode,setXCode]=useState("");
  const [xUrl,setXUrl]=useState("");
  const [xPosts,setXPosts]=useState([]);
  const [breaking,setBreaking]=useState("");
  const [msg,setMsg]=useState("");
  const [err,setErr]=useState("");
  const [boardScope,setBoardScope]=useState("daily");
  const [board,setBoard]=useState([]);
  const [settings,setSettings]=useState({reduceMotion:false,largeText:false,colourblind:false});
  const [demoOffset,setDemoOffset]=useState(0);
  const loaded=useRef(false);

  const effectiveToday=lagosDate(demoOffset);
  const xTotal=xPosts.reduce((a,p)=>a+(p.engagements||0),0);

  useEffect(()=>{ (async()=>{
    try{ const s=await api("/api/status"); setDemo(Boolean(s.demo)); }catch{ setDemo(true); }
    try{
      const saved=JSON.parse(localStorage.getItem("arena-14day")||"null");
      if(saved){
        setTerms(Boolean(saved.terms)); setHandle(saved.handle||""); setSavedHandle(saved.savedHandle||"");
        setVerified(Boolean(saved.verified)); setHolder(Boolean(saved.holder)); setCandidateId(saved.candidateId||"obi");
        setGame(saved.game||null); setXCode(saved.xCode||""); setXPosts(saved.xPosts||[]);
        setSettings(saved.settings||{reduceMotion:false,largeText:false,colourblind:false});
        setDemoOffset(saved.demoOffset||0);
        if(saved.game?.travelZone) setTravelZone(saved.game.travelZone);
      }
    }catch{}
    loaded.current=true;
  })(); },[]);

  useEffect(()=>{
    if(!loaded.current) return;
    localStorage.setItem("arena-14day",JSON.stringify({terms,handle,savedHandle,verified,holder,candidateId,game,xCode,xPosts,settings,demoOffset}));
    document.body.classList.toggle("reduce-motion",settings.reduceMotion);
    document.body.classList.toggle("large-text",settings.largeText);
    document.body.classList.toggle("colourblind",settings.colourblind);
  },[terms,handle,savedHandle,verified,holder,candidateId,game,xCode,xPosts,settings,demoOffset]);

  // Missed day penalty, once per calendar day
  useEffect(()=>{
    if(!game||game.finished||!game.lastMoveDate) return;
    const gap=dayDiff(game.lastMoveDate,effectiveToday);
    if(gap>=2&&game.missedAppliedFor!==effectiveToday){
      const shares=JSON.parse(JSON.stringify(game.shares));
      const rng=seeded(game.seed+"-missed-"+effectiveToday);
      const missed=Math.min(5,gap-1);
      for(let i=0;i<missed;i++) for(const c of CANDIDATES.filter(c=>c.id!==game.candidateId)) gain(shares,c.home,c.id,0.35+rng()*0.4);
      setGame({...game,shares,streak:0,missedAppliedFor:effectiveToday,fx:"shake",log:[{day:game.day,text:`You missed ${missed} campaign day${missed>1?"s":""}. Rivals campaigned while you were away and gained ground. Your streak has reset.`},...game.log]});
      setBreaking("Breaking: rivals gained ground while your campaign was quiet.");
    }
  },[game?.lastMoveDate,effectiveToday]);

  async function loadBoard(scope=boardScope){
    setBoardScope(scope);
    let rows=[];
    try{ const j=await api("/api/leaderboard?scope="+scope); rows=j.rows||[]; }catch(e){ setErr(e.message); }
    if(demo||rows.length===0){
      const local=JSON.parse(localStorage.getItem("arena-local-scores")||"[]");
      const today=todayKey();
      const filtered=local.filter(r=>scope==="alltime"||(scope==="daily"&&r.dayKey===today)||(scope==="weekly"&&dayDiff(r.dayKey,today)<7&&dayDiff(r.dayKey,today)>=0));
      const best={};
      for(const r of filtered){ const x=scope==="daily"?(r.xToday||0):(r.xTotal||0); const total=r.points+(scope==="daily"&&r.mode==="daily"?0:x);
        if(!best[r.handle]||total>best[r.handle].total) best[r.handle]={handle:r.handle,candidate:r.candidate,game:r.points,x:scope==="daily"&&r.mode==="daily"?0:x,total,verified:r.verified,holder:r.holder,streak:r.streak||0}; }
      if(scope!=="daily"&&savedHandle&&xTotal>0&&!best[savedHandle]) best[savedHandle]={handle:savedHandle,candidate:byId(candidateId)?.name||"",game:0,x:xTotal,total:xTotal,verified,holder,streak:game?.streak||0};
      rows=Object.values(best).sort((a,b)=>b.total-a.total);
      let prize=0; rows.forEach(r=>{r.prizeRank=r.verified?++prize:null;});
    }
    setBoard(rows);
  }
  useEffect(()=>{ if(tab==="leaderboard"||tab==="home") loadBoard(boardScope); },[tab]);

  function signup(){
    setErr(""); setMsg("");
    if(!terms){setErr("Tick the Terms box first.");return;}
    const h=normaliseHandle(handle);
    if(!validHandle(h)){setErr("Enter your real X handle, letters, numbers and underscore only.");return;}
    setSavedHandle(h); setHandle(h);
    setMsg(`Saved as @${h}. This handle is not verified yet. Verify it below so your scores can count for prizes.`);
  }
  async function requestVerify(){
    setErr(""); try{
      const j=await api("/api/verify",{action:"request",handle:savedHandle||handle});
      if(j.verified){setVerified(true);setMsg("Your X handle is already verified.");}
      else{setVerifyCode(j.code);setMsg("Post the verification code from your X account, then paste the post link here.");}
    }catch(e){setErr(e.message);}
  }
  async function confirmVerify(){
    setErr(""); try{
      const j=await api("/api/verify",{action:"confirm",handle:savedHandle||handle,code:verifyCode,postUrl:verifyUrl});
      if(j.verified){setVerified(true);setMsg("Verified. Your handle now counts for prize ranks.");setBreaking(`Breaking: @${savedHandle||handle} is now a verified campaigner.`);}
    }catch(e){setErr(e.message);}
  }

  function startGame(seedOverride,challenge){
    setErr(""); setMsg("");
    if(!terms){setErr("Tick the Terms box first.");setTab("play");return;}
    if(!savedHandle){setErr("Save your X handle first.");setTab("play");return;}
    const cand=byId(candidateId);
    const seed=seedOverride||(mode==="daily"?"daily-"+todayKey():mode==="h2h"?(challenge?.seed||"h2h-"+Date.now()):"season-"+savedHandle+"-"+Date.now());
    const rng=seeded(seed);
    const shares=initShares(rng);
    const g={mode,seed,challengeCode:challenge?.code||"",candidateId,day:1,funds:holder?1250:1000,energy:80,trust:holder?65:60,
      shares,endorsed:[],promises:[],streak:0,lastMoveDate:"",lastStreakDate:"",travelZone:cand.home,finished:false,result:null,fx:"",
      log:[{day:1,text:`Day 1 of 14. Your convoy starts in ${cand.home}. Travel to one zone and make one main move today.`}]};
    setGame(g); setTravelZone(cand.home); setTab("play");
    setBreaking(`Live: ${cand.name} campaign begins. 14 days to election day.`);
  }
  async function createChallenge(){
    setErr(""); try{ const j=await api("/api/challenges",{handle:savedHandle}); setChallengeCode(j.code); setMode("h2h");
      setMsg(`Head to head code ${j.code}. Share it with your opponent. You will both play the same seeded 14 days.`); startGame(j.seed,{code:j.code,seed:j.seed});
    }catch(e){setErr(e.message);}
  }
  async function joinChallenge(){
    setErr(""); try{ const j=await api("/api/challenges?code="+encodeURIComponent(joinCode.trim()));
      if(!j.challenge&&!demo){setErr("Challenge code not found.");return;}
      setMode("h2h"); startGame(j.challenge?.seed||("h2h-"+joinCode.trim()),{code:joinCode.trim(),seed:j.challenge?.seed});
    }catch(e){setErr(e.message);}
  }

  const lockedToday=Boolean(game&&!game.finished&&game.lastMoveDate===effectiveToday);
  function playDay(){
    if(!game||game.finished) return;
    setErr(""); setMsg("");
    if(lockedToday){setErr("You have made your main move today. Campaign on X now, then come back tomorrow for Day "+game.day+".");return;}
    const cand=byId(game.candidateId);
    const move=MOVES.find(m=>m.id===moveId);
    let cost=move.id==="rally"&&cand.id==="tinubu"?187.5:move.cost;
    let energyCost=Math.max(0,move.energy-(cand.id==="amaechi"?5:0));
    if(game.funds<cost){setErr(`Not enough funds. ${move.name} costs ${fmtMoney(cost)}, you have ${fmtMoney(game.funds)}. Fundraise today.`);return;}
    if(game.energy<energyCost){setErr("Not enough energy today. Choose a lighter move.");return;}
    const rng=seeded(game.seed+"-day-"+game.day+"-"+moveId+"-"+travelZone);
    const shares=JSON.parse(JSON.stringify(game.shares));
    let funds=game.funds-cost, trust=game.trust, energy=game.energy-energyCost;
    let promises=[...game.promises], endorsed=[...game.endorsed];
    const notes=[];
    // Promise delivery due today
    for(const p of promises.filter(p=>p.dueDay<=game.day)){
      if(funds>=p.delivery){funds-=p.delivery;notes.push(`Promise delivered: ${p.name}. Delivery cost ${fmtMoney(p.delivery)} paid.`);}
      else{const hit=cand.id==="makinde"?4:8;trust-=hit;notes.push(`Promise delayed: ${p.name}. You could not pay ${fmtMoney(p.delivery)}, trust falls by ${hit}.`);}
    }
    promises=promises.filter(p=>p.dueDay>game.day);
    const zoneFactor=travelZone===cand.home?1.25:travelZone===cand.weak?0.65:1;
    let fx="drop";
    if(moveId==="rally"){
      let d=(1.5+rng()*1.3)*zoneFactor; if(cand.id==="kwankwaso"&&travelZone.startsWith("North"))d*=1.3;
      gain(shares,travelZone,cand.id,d); notes.push(`Rally in ${travelZone}. Vote share there rises by ${d.toFixed(1)} points.`);
    }else if(moveId==="debate"){
      const debate=DEBATES[(game.day-1)%DEBATES.length]; const ans=debate.a[debatePick];
      gain(shares,travelZone,cand.id,ans[1]*zoneFactor); trust+=ans[2]+(cand.id==="obi"&&ans[2]>0?3:0);
      notes.push(`Live studio debate. You answered: "${ans[0]}" Trust ${ans[2]>=0?"rises":"falls"} by ${Math.abs(ans[2])}.`);
    }else if(moveId==="promise"){
      const p=PROMISES.find(x=>x.id===promiseId); const d=(1.2+rng()*0.9)*zoneFactor;
      gain(shares,travelZone,cand.id,d); promises.push({name:p.name,delivery:p.delivery,dueDay:game.day+2});
      notes.push(`Promise made: ${p.name}. Support rises now. Delivery of ${fmtMoney(p.delivery)} is due on Day ${game.day+2}.`);
    }else if(moveId==="fundraise"){
      let raised=350+rng()*125; if(cand.id==="atiku")raised*=1.5; funds+=raised; energy=Math.min(100,energy+8);
      notes.push(`Fundraise day. You raised ${fmtMoney(raised)}. Rivals used the day to campaign, so expect movement against you.`);
    }else if(moveId==="endorsement"){
      if(endorsed.includes(travelZone)){setErr("You already have an endorsement in "+travelZone+". Travel to another zone.");return;}
      endorsed.push(travelZone); const d=2.4*zoneFactor; gain(shares,travelZone,cand.id,d); trust+=2;
      notes.push(`Endorsement secured in ${travelZone}. Vote share there rises by ${d.toFixed(1)} points, trust rises by 2.`);
    }else if(moveId==="attack"){
      const rival=byId(attackId); let d=1.4+rng()*0.8; if(cand.id==="sowore")d*=1.4;
      for(const z of ZONES) gain(shares,z,cand.id,d*0.35);
      gain(shares,travelZone,rival.id,-d); trust-=6; fx="shake";
      notes.push(`Attack ad against ${rival.name}. Their support falls, your trust falls by 6.`);
    }
    // Rivals move daily
    for(const c of CANDIDATES.filter(c=>c.id!==cand.id)){
      const z=rng()<0.55?c.home:ZONES[Math.floor(rng()*ZONES.length)];
      gain(shares,z,c.id,0.3+rng()*0.65);
    }
    // Surprise event most days
    if(rng()<0.75){
      const ev=EVENTS[Math.floor(rng()*EVENTS.length)];
      gain(shares,travelZone,cand.id,ev[1]); trust+=ev[2]; if(ev[1]<0)fx="shake";
      notes.push(ev[0]);
    }
    trust=Math.max(0,Math.min(100,trust));
    const streak=(game.lastStreakDate&&dayDiff(game.lastStreakDate,effectiveToday)===1)?game.streak+1:1;
    const streakNote=streak===3||streak===7||streak===14?` Streak reward unlocked: ${streak} days in a row.`:"";
    const nextDay=game.day+1;
    const finished=nextDay>SEASON_DAYS;
    let result=null;
    if(finished){
      const nat=national(shares);
      const standings=[...CANDIDATES].sort((a,b)=>nat[b.id]-nat[a.id]);
      const finish=standings.findIndex(c=>c.id===cand.id)+1;
      const zonesWon=ZONES.filter(z=>leaderOf(shares,z).id===cand.id).length;
      const finishBonus=[500,200,100,40][finish-1]||0;
      const votePoints=Math.round(nat[cand.id]*20);
      const sBonus=streakBonus(streak);
      const points=votePoints+finishBonus+trust+zonesWon*25+sBonus;
      result={share:nat[cand.id],finish,zonesWon,finishBonus,votePoints,sBonus,points,standings:standings.map(c=>({id:c.id,name:c.name,party:c.party,color:c.color,share:nat[c.id]}))};
      notes.push(`Election day. The ballot box opens. You finished ${finish}${finish===1?"st":finish===2?"nd":finish===3?"rd":"th"} with ${nat[cand.id].toFixed(1)}% and ${points} game points.`);
      submitScore(result,streak,trust);
    }else{
      funds+=62.5; energy=Math.min(100,energy+45);
      notes.push(`Daily top up ${fmtMoney(62.5)} received. Fresh energy for Day ${nextDay}. Come back tomorrow and campaign again.`);
    }
    const g={...game,shares,funds:Math.round(funds*10)/10,energy,trust,promises,endorsed,day:Math.min(nextDay,SEASON_DAYS),
      travelZone,lastMoveDate:effectiveToday,lastStreakDate:effectiveToday,streak,finished,result,fx,
      log:[{day:game.day,text:notes.join(" ")+streakNote},...game.log]};
    setGame(g);
    setBreaking(finished?`Election result: ${cand.name} finishes ${result.finish} with ${result.share.toFixed(1)}%.`:`Day ${game.day} report from ${travelZone}: ${notes[0]}`);
    setMsg(finished?"Election day is complete. Share your score card and campaign on X.":"Day "+game.day+" complete. Your next main move unlocks tomorrow. Live X campaign is open all day.");
  }
  async function submitScore(result,streak,trust){
    const payload={handle:savedHandle,candidate:byId(game.candidateId).name,mode:game.mode,voteShare:result.share,finish:result.finish,trust:Math.round(trust),zonesWon:result.zonesWon,points:result.points,holder,seed:game.seed,challengeCode:game.challengeCode,streak,streakBonus:result.sBonus};
    try{ await api("/api/scores",payload); }catch(e){ setErr(e.message); }
    const local=JSON.parse(localStorage.getItem("arena-local-scores")||"[]");
    local.push({...payload,dayKey:todayKey(),xTotal,xToday:xTotal,verified});
    localStorage.setItem("arena-local-scores",JSON.stringify(local.slice(-100)));
  }

  async function registerX(){
    setErr(""); if(!verified){setErr("Verify your X handle first. Campaign codes are only for verified handles.");return;}
    try{ const j=await api("/api/x-campaign",{action:"register",handle:savedHandle,candidate:byId(candidateId).name,existingCode:xCode});
      setXCode(j.code); setMsg("Your campaign code is "+j.code+". Put it in every campaign post with #MandateArena.");
    }catch(e){setErr(e.message);}
  }
  async function submitX(refresh=false){
    setErr(""); try{
      const j=await api("/api/x-campaign",{action:refresh?"refresh":"submit",handle:savedHandle,code:xCode,postUrl:xUrl});
      const post={...j.post,url:xUrl};
      setXPosts(prev=>{const rest=prev.filter(p=>p.postId!==post.postId&&p.url!==post.url);return [post,...rest];});
      setBreaking(`Breaking news: @${savedHandle} campaign post now has ${post.engagements} engagements. Every engagement counts.`);
      setMsg(`Counted ${post.engagements} engagements: ${post.likes} likes, ${post.replies} replies, ${post.reposts} reposts, ${post.quotes} quotes. That is ${post.engagements} votes and ${post.engagements} $MDT points, no cap.`);
    }catch(e){setErr(e.message);}
  }
  function shareText(){
    if(game?.result) return `I campaigned for 14 days in Mandate Arena as ${byId(game.candidateId).name}, finished ${game.result.finish} with ${game.result.share.toFixed(1)}% and ${game.result.points} $MDT points. Every X engagement counts. #MandateArena`;
    return `I am campaigning daily in Mandate Arena for ${byId(candidateId).name}. 14 days, one move a day, live campaign on X where every engagement counts. ${xCode?"My code is "+xCode+". ":""}#MandateArena`;
  }
  function downloadCard(){
    const c=document.createElement("canvas");c.width=1080;c.height=1080;const x=c.getContext("2d");
    x.fillStyle="#f7f5ef";x.fillRect(0,0,1080,1080);x.fillStyle="#0b5a3a";x.fillRect(0,0,1080,150);
    x.fillStyle="#fff";x.font="900 58px Arial";x.fillText("MANDATE ARENA",60,95);
    const img=new Image();img.src="/mandate-logo.jpg";
    img.onload=()=>{x.drawImage(img,300,180,480,480);x.fillStyle="#171b17";x.textAlign="center";
      x.font="900 52px Arial";x.fillText(byId(game?.candidateId||candidateId).name,540,745);
      x.font="700 38px Arial";
      x.fillText(game?.result?`Finished ${game.result.finish}  •  ${game.result.share.toFixed(1)}%  •  ${game.result.points} $MDT points`:"14 day campaign  •  Every engagement counts",540,810);
      x.font="600 32px Arial";x.fillText("@"+(savedHandle||"yourhandle")+"  #MandateArena",540,880);
      x.font="500 26px Arial";x.fillText("Only a game, nothing more.",540,945);
      const a=document.createElement("a");a.download="mandate-arena-score.png";a.href=c.toDataURL("image/png");a.click();};
  }

  const nat=game?national(game.shares):null;
  const playerShare=game?nat[game.candidateId]:14.3;
  const standings=game?[...CANDIDATES].sort((a,b)=>nat[b.id]-nat[a.id]):CANDIDATES;
  const tickerItems=game?[
    `DAY ${game.finished?14:game.day} OF 14`, `${byId(game.candidateId).name} on ${playerShare.toFixed(1)}%`,
    `Leader: ${standings[0].name} ${nat[standings[0].id].toFixed(1)}%`, `Streak: ${game.streak} day${game.streak===1?"":"s"}`,
    `Live X engagements: ${xTotal}`, "Every engagement counts, no cap", "Election day is Day 14"
  ]:["14 DAYS TO ELECTION DAY","One main move every day","Travel the campaign trail","Fill your ballot box","Live campaign on X, every engagement counts","Only a game, nothing more"];
  const tickerText=tickerItems.join("  •  ")+"  •  ";

  const nav=[["home","Home"],["play","Play"],["leaderboard","Leaderboard"],["profile","Profile"]];

  return <div>
    <header className="topbar"><div className="topbar-in">
      <img className="logo-small" src="/mandate-logo.jpg" alt="The Mandate ballot box logo"/>
      <div className="brand">Mandate Arena<small>14 day campaign game</small></div>
      <nav className="topnav">{nav.map(([id,label])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}>{label}</button>)}</nav>
    </div>
    <div className="ticker" aria-label="Live campaign ticker"><span className="ticker-track"><b>LIVE</b>{tickerText}<b>LIVE</b>{tickerText}</span></div>
    </header>

    <main className="wrap">
      {demo&&<div className="banner"><strong>Demo mode:</strong> Supabase is not connected yet, so the leaderboard and verification records are local to this browser only. The game, map, ballot box and studio work now. Connect Supabase in Vercel to make the leaderboard shared for everyone.</div>}
      {breaking&&<div className="breaking">{breaking}</div>}
      {err&&<div className="error">{err}</div>}
      {msg&&<div className="ok">{msg}</div>}

      {tab==="home"&&<div className="fade">
        <section className="hero">
          <img src="/mandate-logo.jpg" alt="The Mandate ballot box logo"/>
          <h1>Campaign every day.<br/>Fill your ballot box.</h1>
          <p className="lede">Travel the Nigeria campaign trail for 14 days. One main move a day, rivals move daily, and live campaigning on X counts every engagement with no cap. Popularity gives an edge, and that is fair.</p>
          <p style={{marginTop:24}}><button className="btn big" onClick={()=>setTab("play")}>{game&&!game.finished?`Continue Day ${game.day} of 14`:"Start your 14 day campaign"}</button></p>
        </section>

        {game&&<section className="section">
          <h2>Your campaign today</h2>
          <div className="day-track">{Array.from({length:14},(_,i)=><span key={i} className={"day-dot "+(i+1<game.day||game.finished?"done":i+1===game.day?"today":"")} title={"Day "+(i+1)}/>)}</div>
          <div className="stats">
            <div className="stat"><span className="muted small">Day</span><b>{game.finished?"14 / 14":game.day+" / 14"}</b></div>
            <div className="stat"><span className="muted small">Vote share</span><b>{playerShare.toFixed(1)}%</b></div>
            <div className="stat"><span className="muted small">Streak</span><b>{game.streak} day{game.streak===1?"":"s"}</b></div>
          </div>
          <div style={{marginTop:22}}><CampaignMap shares={game.shares} playerId={game.candidateId} travelZone={travelZone} onZone={z=>{setTravelZone(z);setTab("play");}} colourblind={settings.colourblind}/></div>
        </section>}

        <section className="studio">
          <p className="small" style={{fontWeight:900,letterSpacing:2,color:"#f2c94c",marginTop:0}}>LIVE ELECTION STUDIO</p>
          <h2>Zones reporting in</h2>
          {game?ZONES.slice(0,3).map(z=>{const lead=leaderOf(game.shares,z);return <div className="lower-third" key={z}><b>{z}: {lead.name} leads</b><span>{lead.party} on {game.shares[z][lead.id].toFixed(1)}%. You are on {game.shares[z][game.candidateId].toFixed(1)}% in this zone.</span></div>;})
          :<div className="lower-third"><b>All 7 candidates start equal</b><span>About 14.3% each nationally. Strong at home, weak in one zone, one unique trait each. Your decisions, your daily streak and your X campaign decide the winner.</span></div>}
          <p className="muted">Daily results, debate nights and breaking X campaign news appear here like election night television.</p>
        </section>

        <section className="section">
          <h2>How the 14 days work</h2>
          <div className="grid grid3">
            <div><h3>1. Travel daily</h3><p className="muted">Pick one zone on the map and make one main move: rally, debate, promise, fundraise, endorsement or attack ad.</p></div>
            <div><h3>2. Fill the ballot box</h3><p className="muted">Votes drop into your Mandate ballot box as support grows. Rivals move every day, so missing a day costs you ground and your streak.</p></div>
            <div><h3>3. Campaign live on X</h3><p className="muted">Post with your campaign code and #MandateArena. Every like, reply, repost and quote counts. No cap.</p></div>
          </div>
          <details><summary>Real polling context, information only</summary>
            <p className="muted">SBM Voter Sentiment Tracker Wave 3, fieldwork 21 to 29 Nov 2026, 1,135 registered voters in 14 states: Peter Obi 49.1%, Atiku Abubakar 21.8%, Bola Tinubu 17.3%. SBM says the figures are unweighted and not a forecast. The game does not use them as starting votes, everyone starts fair and equal.</p>
          </details>
        </section>

        <section className="section">
          <h2>Today on the leaderboard</h2>
          {board.length===0?<p className="muted">No scores yet today. Be the first verified campaigner on the board.</p>:
          board.slice(0,3).map((r,i)=><div className="row" key={r.handle}><span className="rank">{i+1}</span><div className="grow"><strong>@{r.handle}</strong> {r.verified?<span className="badge green">Verified</span>:<span className="badge grey">Unverified</span>}<div className="small muted">{r.candidate||"Live X campaign"} • Game {r.game} + X {r.x}</div></div><strong>{r.total}</strong></div>)}
          <p><button className="btn secondary" onClick={()=>setTab("leaderboard")}>See full leaderboard</button></p>
        </section>
      </div>}

      {tab==="play"&&<div className="fade">
        <section className="section">
          <h2>Step 1: Terms and your X handle</h2>
          <details open={!savedHandle}><summary>Read the Terms and Conditions</summary>
            <div className="terms">
              <p><strong>Mandate Arena is only a game for entertainment, nothing more.</strong></p>
              <p>It is not an official election and it is not affiliated with INEC, any political party, or any candidate. Votes, points, $MDT points, funds and results in the game are fictional game values only. They are not real votes, not real money, and not a prediction of the real election.</p>
              <p>Your X handle and campaign posts are your own responsibility. Do not use bots, spam, impersonation or false accounts. Only verified handles count for prize ranks, weekly Top 3, season prizes and allowlist spots, if offered. Prizes are at the organiser discretion.</p>
              <p>Live X campaign engagement is counted from public post data. Every engagement counts with no cap, so a popular account can gain an edge. By playing you accept that rule.</p>
            </div>
          </details>
          <label className="check"><input type="checkbox" checked={terms} onChange={e=>setTerms(e.target.checked)}/>
            <span>I agree to the Terms and Conditions and I understand Mandate Arena is only a game for entertainment, nothing more.</span></label>
          <label htmlFor="handle">Your X handle, not verified yet</label>
          <input id="handle" type="text" value={handle} onChange={e=>setHandle(e.target.value)} placeholder="yourhandle" autoComplete="off"/>
          <p className="share-row"><button className="btn" disabled={!terms} onClick={signup}>{terms?"Save my handle":"Tick the Terms box first"}</button>
          {savedHandle&&<span className="badge grey">@{savedHandle}</span>} {verified?<span className="badge green">Verified</span>:savedHandle&&<span className="badge red">Unverified</span>}</p>

          {savedHandle&&!verified&&<div style={{marginTop:20}}>
            <h3>Verify you own @{savedHandle}</h3>
            <p className="muted">Get a one time code, post it from your X account with #MandateArena, then paste the post link here. Only verified handles count for prizes.</p>
            {!verifyCode?<button className="btn secondary" onClick={requestVerify}>Get my verification code</button>:
            <div><p>Post this exactly:</p><p><code>{verifyCode} #MandateArena</code></p>
            <p className="share-row"><a className="btn secondary" target="_blank" rel="noreferrer" href={"https://x.com/intent/post?text="+encodeURIComponent(verifyCode+" #MandateArena")}>Post code on X</a></p>
            <label htmlFor="verifyUrl">Paste your verification post link</label>
            <input id="verifyUrl" type="url" value={verifyUrl} onChange={e=>setVerifyUrl(e.target.value)} placeholder="https://x.com/yourhandle/status/..."/>
            <p><button className="btn" onClick={confirmVerify}>Verify my handle</button></p></div>}
          </div>}
          <label className="check"><input type="checkbox" checked={holder} onChange={e=>setHolder(e.target.checked)}/>
            <span>I hold a Mandate NFT. Self declared, not verified ownership. Holder start is ₦1.25bn with a gold frame and badge.</span></label>
        </section>

        {!game&&<section className="section">
          <h2>Step 2: Pick your candidate</h2>
          <p className="muted">Everyone starts equal at about 14.3% nationally, with ₦1 billion{holder?" plus your holder bonus":""}. No portraits, just the campaign.</p>
          <div className="grid grid2">
            {CANDIDATES.map(c=><button key={c.id} className={"card "+(candidateId===c.id?"selected":"")} onClick={()=>{setCandidateId(c.id);setTravelZone(c.home);}}>
              <span className="badge" style={{background:c.color}}>{c.party}</span> {holder&&candidateId===c.id&&<span className="badge gold">Holder</span>}
              <h3 style={{marginTop:10}}>{c.name}</h3>
              <p className="muted" style={{margin:0}}>{c.strength}. Home: {c.home}. Weak: {c.weak}.</p>
              {candidateId===c.id&&<p className="small" style={{marginBottom:0}}>{c.trait}</p>}
            </button>)}
          </div>
          <h3 style={{marginTop:24}}>Choose your mode</h3>
          <div className="tabs">
            {[["season","14 Day Season"],["daily","Daily Challenge"],["h2h","Head to Head"]].map(([id,label])=><button key={id} className={mode===id?"active":""} onClick={()=>setMode(id)}>{label}</button>)}
          </div>
          <p className="muted">{mode==="season"?"Your main 14 day campaign. One move a day, streak rewards at 3, 7 and 14 days.":mode==="daily"?"Same seeded conditions for everyone today. Game points only on the Daily Challenge board, X points do not count there.":"Challenge another X handle on the same seeded 14 days. Higher $MDT points wins."}</p>
          {mode==="h2h"&&<div>
            <p className="share-row"><button className="btn secondary" disabled={!terms||!savedHandle} onClick={createChallenge}>Create challenge and start</button></p>
            <label htmlFor="join">Or join with a challenge code</label>
            <input id="join" type="text" value={joinCode} onChange={e=>setJoinCode(e.target.value)} placeholder="H2H-ABC123"/>
            <p><button className="btn secondary" disabled={!terms||!savedHandle||!joinCode} onClick={joinChallenge}>Join challenge</button></p>
            {challengeCode&&<p>Your challenge code: <code>{challengeCode}</code></p>}
          </div>}
          {mode!=="h2h"&&<p><button className="btn big" disabled={!terms||!savedHandle} onClick={()=>startGame()}>{!terms?"Tick the Terms box first":!savedHandle?"Save your handle first":"Start Day 1 of 14"}</button></p>}
        </section>}

        {game&&<div>
          <section className="section">
            <div className="ballot-stage">
              <BallotBox share={playerShare} fx={game.fx} finished={game.finished}/>
              <div>
                <p className="small" style={{fontWeight:900,letterSpacing:2,color:"#0b5a3a",marginTop:0}}>{game.mode==="daily"?"DAILY CHALLENGE":game.mode==="h2h"?"HEAD TO HEAD":"14 DAY SEASON"}</p>
                <h2>{byId(game.candidateId).name} <span className="badge" style={{background:byId(game.candidateId).color}}>{byId(game.candidateId).party}</span> {holder&&<span className="badge gold">Holder</span>}</h2>
                <div className="day-track">{Array.from({length:14},(_,i)=><span key={i} className={"day-dot "+(i+1<game.day||game.finished?"done":i+1===game.day?"today":"")}/>)}</div>
                <div className="stats">
                  <div className="stat"><span className="muted small">Day</span><b>{game.finished?"Election":game.day+" / 14"}</b></div>
                  <div className="stat"><span className="muted small">Funds</span><b>{fmtMoney(game.funds)}</b></div>
                  <div className="stat"><span className="muted small">Energy</span><b>{Math.round(game.energy)}</b></div>
                  <div className="stat"><span className="muted small">Trust</span><b>{Math.round(game.trust)}</b></div>
                  <div className="stat"><span className="muted small">Streak</span><b>{game.streak} day{game.streak===1?"":"s"}</b></div>
                  <div className="stat"><span className="muted small">X points</span><b>{xTotal}</b></div>
                </div>
                <p className="muted">Streak rewards: 3 days +25 points, 7 days +75, 14 days +150, added at election day. {lockedToday&&!game.finished?"Your main move for today is done. Campaign on X and come back tomorrow.":""}</p>
                {game.promises.length>0&&<p className="banner">Promises due: {game.promises.map(p=>`${p.name}, ${fmtMoney(p.delivery)} on Day ${p.dueDay}`).join("; ")}</p>}
              </div>
            </div>
          </section>

          <section className="section">
            <h2>The Campaign Trail</h2>
            <p className="muted">Your convoy is in <strong>{travelZone}</strong> today. Rival convoys are marked on their home zones and move every day.</p>
            <CampaignMap shares={game.shares} playerId={game.candidateId} travelZone={travelZone} onZone={game.finished?null:setTravelZone} colourblind={settings.colourblind}/>
          </section>

          {!game.finished&&<section className="section">
            <h2>Day {game.day}: one main move in {travelZone}</h2>
            <div className="move-grid">
              {MOVES.map(m=>{const cost=m.id==="rally"&&game.candidateId==="tinubu"?187.5:m.cost;const en=Math.max(0,m.energy-(game.candidateId==="amaechi"?5:0));
                return <button key={m.id} className={"card move "+(moveId===m.id?"selected":"")} onClick={()=>setMoveId(m.id)}>
                  <span className="icon">{m.icon}</span><h3>{m.name}</h3>
                  <p className="muted small" style={{margin:0}}>{m.desc}<br/>Cost {fmtMoney(cost)} • Energy {en}</p>
                </button>;})}
            </div>

            {moveId==="debate"&&<div className="studio">
              <p className="small" style={{fontWeight:900,letterSpacing:2,color:"#f2c94c",marginTop:0}}>LIVE STUDIO DEBATE</p>
              <h2>{DEBATES[(game.day-1)%DEBATES.length].q}</h2>
              <div className="grid">
                {DEBATES[(game.day-1)%DEBATES.length].a.map((a,i)=><button key={i} className={"card "+(debatePick===i?"selected":"")} onClick={()=>setDebatePick(i)}>{a[0]}</button>)}
              </div>
            </div>}
            {moveId==="promise"&&<div style={{marginTop:18}}><h3>Choose your promise</h3><div className="grid grid2">
              {PROMISES.map(p=><button key={p.id} className={"card "+(promiseId===p.id?"selected":"")} onClick={()=>setPromiseId(p.id)}><strong>{p.name}</strong><p className="muted small" style={{margin:0}}>Delivery {fmtMoney(p.delivery)} due in 2 days, on Day {game.day+2}.</p></button>)}
            </div></div>}
            {moveId==="attack"&&<div style={{marginTop:18}}><h3>Choose the rival</h3><div className="grid grid2">
              {CANDIDATES.filter(c=>c.id!==game.candidateId).map(c=><button key={c.id} className={"card "+(attackId===c.id?"selected":"")} onClick={()=>setAttackId(c.id)}><span className="badge" style={{background:c.color}}>{c.party}</span> <strong>{c.name}</strong><p className="muted small" style={{margin:0}}>On {nat[c.id].toFixed(1)}% nationally.</p></button>)}
            </div></div>}

            <p style={{marginTop:22}}><button className="btn big" disabled={lockedToday} onClick={playDay}>{lockedToday?"Main move done today, come back tomorrow":`Confirm Day ${game.day} move`}</button></p>
            {demo&&lockedToday&&<p><button className="btn secondary" onClick={()=>{setDemoOffset(demoOffset+1);setMsg("Demo only: simulated tomorrow so you can test the full 14 days. This button disappears when Supabase is connected.");}}>Demo only: simulate tomorrow</button></p>}
          </section>}

          {game.finished&&game.result&&<section className="studio">
            <p className="small" style={{fontWeight:900,letterSpacing:2,color:"#f2c94c",marginTop:0}}>ELECTION DAY RESULT</p>
            <div className="ballot-stage">
              <BallotBox share={game.result.share} fx="" finished/>
              <div>
                <div className="lower-third"><b>{byId(game.candidateId).name} finishes {game.result.finish} of 7</b>
                <span>{game.result.share.toFixed(1)}% national vote • {game.result.zonesWon} zone{game.result.zonesWon===1?"":"s"} won • {game.result.points} game points</span></div>
                <p>Points breakdown: vote share {game.result.votePoints} + finish bonus {game.result.finishBonus} + trust {Math.round(game.trust)} + zones {game.result.zonesWon*25} + streak bonus {game.result.sBonus} = <strong>{game.result.points} $MDT points</strong>. Live X points are separate: {xTotal}. Total with X: {game.result.points+xTotal}.</p>
                <p className="muted">$MDT points are game points only, with no money value. Only a game, nothing more.</p>
                <div className="share-row">
                  <a className="btn" target="_blank" rel="noreferrer" href={"https://x.com/intent/post?text="+encodeURIComponent(shareText())}>Share score on X</a>
                  <button className="btn secondary" onClick={downloadCard}>Save score card image</button>
                  <button className="btn secondary" onClick={()=>{navigator.clipboard?.writeText(shareText());setMsg("Score text copied.");}}>Copy score text</button>
                  <button className="btn dark" onClick={()=>{setGame(null);setDemoOffset(0);}}>Play a new 14 days</button>
                </div>
              </div>
            </div>
            <h3 style={{marginTop:24}}>Final standings, zones reporting in</h3>
            {game.result.standings.map((s,i)=><div className="lower-third" key={s.id}><b>{i+1}. {s.name} <span className="badge" style={{background:s.color}}>{s.party}</span></b><span>{s.share.toFixed(1)}% national vote</span></div>)}
          </section>}

          <section className="section">
            <h2>National standings</h2>
            {standings.map((c,i)=><div className="row" key={c.id}><span className="rank">{i+1}</span>
              <div className="grow"><strong>{c.name}</strong> <span className="badge" style={{background:c.color}}>{c.party}</span> {c.id===game.candidateId&&<span className="badge green">You</span>}
              <div className="bar"><i style={{width:Math.min(100,nat[c.id]*2.4)+"%",background:c.color}}/></div></div>
              <strong>{nat[c.id].toFixed(1)}%</strong></div>)}
          </section>

          <section className="section">
            <h2>Campaign diary</h2>
            <div className="log">{game.log.map((l,i)=><div className="row" key={i}><span className="badge green">Day {l.day}</span><div className="grow">{l.text}</div></div>)}</div>
          </section>
        </div>}

        <section className="section">
          <h2>Live campaign on X, every day</h2>
          <p className="muted">Another way to campaign, separate from your daily move. Post with your campaign code and #MandateArena, paste the link back, and every like, reply, repost and quote counts as 1 vote and 1 $MDT point. No cap. If you are popular, that gives you an edge, and that is fair.</p>
          {!xCode?<button className="btn" disabled={!savedHandle} onClick={registerX}>{verified?"Get my campaign code":"Verify first to get a campaign code"}</button>:
          <div>
            <p>Your campaign code: <code>{xCode}</code></p>
            <p className="muted">Copy post template:</p>
            <p><code>{shareText()}</code></p>
            <p className="share-row">
              <a className="btn secondary" target="_blank" rel="noreferrer" href={"https://x.com/intent/post?text="+encodeURIComponent(shareText())}>Post on X</a>
              <button className="btn secondary" onClick={()=>{navigator.clipboard?.writeText(shareText());setMsg("Campaign post copied.");}}>Copy post</button>
            </p>
            <label htmlFor="xUrl">Paste your campaign post link</label>
            <input id="xUrl" type="url" value={xUrl} onChange={e=>setXUrl(e.target.value)} placeholder="https://x.com/yourhandle/status/..."/>
            <p className="share-row"><button className="btn" onClick={()=>submitX(false)}>Count my engagements</button>
            <button className="btn secondary" onClick={()=>submitX(true)}>Refresh engagements</button></p>
            <div className="stats">
              <div className="stat"><span className="muted small">Engagements</span><b>{xTotal}</b></div>
              <div className="stat"><span className="muted small">Votes from X</span><b>{xTotal}</b></div>
              <div className="stat"><span className="muted small">$MDT from X</span><b>{xTotal}</b></div>
            </div>
            {xPosts.map((p,i)=><div className="row" key={i}><div className="grow"><strong>{p.engagements} engagements</strong><div className="small muted">{p.likes} likes • {p.replies} replies • {p.reposts} reposts • {p.quotes} quotes</div></div><a href={p.url} target="_blank" rel="noreferrer">View post</a></div>)}
          </div>}
        </section>
      </div>}

      {tab==="leaderboard"&&<div className="fade">
        <section className="section">
          <h2>Leaderboard</h2>
          <p className="muted">Ranked by total $MDT points. Daily board is today, Weekly is the last 7 day slice, All Time is every campaign. Daily Challenge scores are game only. Only verified handles take prize ranks. Unverified players are flagged and excluded from prizes.</p>
          <div className="tabs">
            {[["daily","Daily"],["weekly","Weekly"],["alltime","All Time"]].map(([id,label])=><button key={id} className={boardScope===id?"active":""} onClick={()=>loadBoard(id)}>{label}</button>)}
          </div>
          {board.length>0&&board.find(r=>r.prizeRank===1)&&<div className="lower-third"><b>{boardScope==="daily"?"Daily winner so far":boardScope==="weekly"?"Weekly leader":"All time leader"}: @{board.find(r=>r.prizeRank===1).handle}</b>
            <span>{board.find(r=>r.prizeRank===1).total} total points. Prize rank 1, verified.</span></div>}
          {board.length===0?<p className="muted">No scores on this board yet. Finish a campaign or campaign live on X to appear here.</p>:
          board.map((r,i)=><div className="row" key={r.handle+i} style={r.handle===savedHandle?{background:"#e6f4ea",borderRadius:10,paddingLeft:10,paddingRight:10}:{}}>
            <span className="rank">{i+1}</span>
            <div className="grow"><strong>@{r.handle}</strong> {r.verified?<span className="badge green">Verified</span>:<span className="badge grey">Unverified</span>} {r.holder&&<span className="badge gold">Holder</span>}
            <div className="small muted">{r.candidate||"Live X campaign"} • Game {r.game} + X {r.x}{r.streak?` • Streak ${r.streak} days`:""}{r.prizeRank?` • Prize rank ${r.prizeRank}`:" • No prize rank"}</div></div>
            <strong>{r.total}</strong></div>)}
          <p><button className="btn secondary" onClick={()=>loadBoard(boardScope)}>Refresh leaderboard</button></p>
        </section>
      </div>}

      {tab==="profile"&&<div className="fade">
        <section className="section" style={{textAlign:"center"}}>
          <img src="/mandate-logo.jpg" alt="The Mandate ballot box logo" style={{width:180,borderRadius:14,border:"1px solid #e3ddcf"}}/>
          <h2 style={{marginTop:16}}>{savedHandle?"@"+savedHandle:"No handle saved yet"}</h2>
          <p>{verified?<span className="badge green">Verified X handle</span>:<span className="badge red">Not verified yet</span>} {holder&&<span className="badge gold">Holder, self declared</span>}</p>
          <p className="muted">Candidate: {byId(game?.candidateId||candidateId).name} • Streak: {game?.streak||0} days • X engagements: {xTotal}{xCode?<> • Campaign code <code>{xCode}</code></>:""}</p>
          <p className="share-row" style={{justifyContent:"center"}}>
            <button className="btn secondary" onClick={()=>setTab("play")}>Go to Play</button>
            <button className="btn secondary" onClick={downloadCard}>Save score card image</button>
          </p>
        </section>
        <section className="section">
          <h2>Display and accessibility</h2>
          {[["reduceMotion","Reduce motion"],["largeText","Large text"],["colourblind","Colourblind safe patterns"]].map(([key,label])=>
            <label className="check" key={key}><input type="checkbox" checked={settings[key]} onChange={e=>setSettings({...settings,[key]:e.target.checked})}/><span>{label}</span></label>)}
          <p className="muted">Settings save on this device. Map, ballot box and studio animations also respect your device reduce motion setting.</p>
        </section>
        <section className="section">
          <h2>About this game</h2>
          <p className="muted">Mandate Arena is only a game for entertainment, nothing more. It is not an official election, not affiliated with INEC, any political party, or any candidate. Nigeria decides in real life on 16 Jan 2027. In this game, you decide over 14 days.</p>
          <p className="muted">Points: vote share x 20, plus finish bonus 500, 200, 100 or 40, plus trust, plus 25 per zone won, plus streak bonus. Live X points add on top with no cap, except Daily Challenge which stays game only.</p>
        </section>
      </div>}

      <p className="footer">Mandate Arena • 14 day campaign game • Only a game, nothing more.</p>
    </main>

    <nav className="bottomnav">{nav.map(([id,label])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}>{label}</button>)}</nav>
  </div>;
}
