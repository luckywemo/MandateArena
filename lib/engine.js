// Shared game engine — used by the client (app/page.js) and the server
// (app/api/scores) so a campaign replays identically on both sides.
import {ZONES,CANDIDATES,MOVES,PROMISES,DEBATES,EVENTS,ZONE_FX,DILEMMAS,seeded,fmtMoney,streakBonus,SEASON_DAYS,dayDiff} from "./game.js";

export const byId=(id)=>CANDIDATES.find(c=>c.id===id);

export function initShares(rng){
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
export function normaliseZone(shares,z){
  const total=Object.values(shares[z]).reduce((a,b)=>a+b,0);
  for(const id in shares[z]) shares[z][id]=shares[z][id]/total*100;
}
export function gain(shares,zone,candId,delta){
  const others=CANDIDATES.filter(c=>c.id!==candId);
  shares[zone][candId]=Math.min(62,Math.max(2,shares[zone][candId]+delta));
  const rest=100-shares[zone][candId];
  const otherTotal=others.reduce((a,c)=>a+shares[zone][c.id],0)||1;
  for(const c of others) shares[zone][c.id]=Math.max(1.5,shares[zone][c.id]/otherTotal*rest);
  normaliseZone(shares,zone);
}
export function national(shares){
  const out={};
  for(const c of CANDIDATES) out[c.id]=ZONES.reduce((a,z)=>a+shares[z][c.id],0)/ZONES.length;
  return out;
}
export function leaderOf(shares,zone){ return [...CANDIDATES].sort((a,b)=>shares[zone][b.id]-shares[zone][a.id])[0]; }

// Rival gains applied when calendar days are skipped between moves.
// Returns {shares, missed}; shares is a fresh object.
export function applyMissedDays(g,moveDate){
  if(!g.lastMoveDate) return {shares:g.shares,missed:0};
  const gap=dayDiff(g.lastMoveDate,moveDate);
  if(gap<2) return {shares:g.shares,missed:0};
  const shares=JSON.parse(JSON.stringify(g.shares));
  const rng=seeded(g.seed+"-missed-"+moveDate);
  const missed=Math.min(5,gap-1);
  for(let i=0;i<missed;i++) for(const c of CANDIDATES.filter(c=>c.id!==g.candidateId)) gain(shares,c.home,c.id,0.35+rng()*0.4);
  return {shares,missed};
}

// Which headquarters briefing is on the table for a given campaign day —
// deterministic per seed+day, so the client and the replay agree.
export function dilemmaFor(seed,day){
  const rng=seeded(seed+"-dilemma-"+day);
  return DILEMMAS[Math.floor(rng()*DILEMMAS.length)];
}
// Zone-adjusted promise delivery cost.
export function deliveryCost(p){ return Math.round(p.delivery*(ZONE_FX[p.zone]?.promiseCost||1)); }

// Applies one campaign day. Returns {error:"..."} on invalid input, otherwise
// the new game-state fields plus notes[] and streakNote for the diary.
export function applyMove(g,input){
  const {moveId,travelZone,debatePick=0,promiseId,attackId,dilemmaPick,moveDate}=input;
  const cand=byId(g.candidateId);
  const move=MOVES.find(m=>m.id===moveId);
  if(!move) return {error:"Invalid move."};
  if(!ZONES.includes(travelZone)) return {error:"Invalid zone."};
  let cost=move.id==="rally"&&cand.id==="tinubu"?187.5:move.cost;
  let energyCost=Math.max(0,move.energy-(cand.id==="amaechi"?5:0));
  if(g.funds<cost) return {error:`Not enough funds. ${move.name} costs ${fmtMoney(cost)}, you have ${fmtMoney(g.funds)}. Fundraise today.`};
  if(g.energy<energyCost) return {error:"Not enough energy today. Choose a lighter move."};
  const rng=seeded(g.seed+"-day-"+g.day+"-"+moveId+"-"+travelZone);
  const shares=JSON.parse(JSON.stringify(g.shares));
  let funds=g.funds-cost, trust=g.trust, energy=g.energy-energyCost;
  let promises=[...g.promises], endorsed=[...g.endorsed];
  const notes=[];
  const zfx=ZONE_FX[travelZone]||{};
  // Promise delivery due today or overdue
  for(const p of promises.filter(p=>p.dueDay<=g.day)){
    const dc=deliveryCost(p);
    if(funds>=dc){funds-=dc;notes.push(`Promise delivered: ${p.name}. Delivery cost ${fmtMoney(dc)} paid.`);}
    else{const hit=cand.id==="makinde"?4:8;trust-=hit;notes.push(`Promise delayed: ${p.name}. You could not pay ${fmtMoney(dc)}, trust falls by ${hit}.`);}
  }
  promises=promises.filter(p=>p.dueDay>g.day);
  const zoneFactor=travelZone===cand.home?1.25:travelZone===cand.weak?0.65:1;
  // Comeback rally: the first move back after skipping calendar days is 10% stronger,
  // so lapsed players are nudged to return rather than abandon the campaign.
  const comeback=g.lastMoveDate&&dayDiff(g.lastMoveDate,moveDate)>1?1.1:1;
  if(comeback>1) notes.push("Comeback rally: your first move back after a break is 10% stronger.");
  let fx="drop";
  if(moveId==="rally"){
    let d=(1.5+rng()*1.3)*zoneFactor*comeback*(zfx.rally||1); if(cand.id==="kwankwaso"&&travelZone.startsWith("North"))d*=1.3;
    gain(shares,travelZone,cand.id,d); notes.push(`Rally in ${travelZone}. Vote share there rises by ${d.toFixed(1)} points.`);
  }else if(moveId==="debate"){
    const debate=DEBATES[(g.day-1)%DEBATES.length]; const ans=debate.a[debatePick]||debate.a[0];
    gain(shares,travelZone,cand.id,ans[1]*zoneFactor*comeback*(zfx.debate||1)); trust+=ans[2]+(cand.id==="obi"&&ans[2]>0?3:0);
    notes.push(`Live studio debate. You answered: "${ans[0]}" Trust ${ans[2]>=0?"rises":"falls"} by ${Math.abs(ans[2])}.`);
  }else if(moveId==="promise"){
    const p=PROMISES.find(x=>x.id===promiseId); if(!p) return {error:"Invalid promise."};
    const d=(1.2+rng()*0.9)*zoneFactor*comeback;
    gain(shares,travelZone,cand.id,d); promises.push({name:p.name,delivery:p.delivery,dueDay:g.day+2,zone:travelZone});
    notes.push(`Promise made: ${p.name}. Support rises now. Delivery of ${fmtMoney(deliveryCost({delivery:p.delivery,zone:travelZone}))} is due on Day ${g.day+2}.`);
  }else if(moveId==="fundraise"){
    let raised=(350+rng()*125)*comeback*(zfx.fundraise||1); if(cand.id==="atiku")raised*=1.5; funds+=raised; energy=Math.min(100,energy+8);
    notes.push(`Fundraise day. You raised ${fmtMoney(raised)}. Rivals used the day to campaign, so expect movement against you.`);
  }else if(moveId==="endorsement"){
    if(endorsed.includes(travelZone)) return {error:"You already have an endorsement in "+travelZone+". Travel to another zone."};
    endorsed.push(travelZone); const d=2.4*zoneFactor*comeback*(zfx.endorsement||1); gain(shares,travelZone,cand.id,d); trust+=2;
    notes.push(`Endorsement secured in ${travelZone}. Vote share there rises by ${d.toFixed(1)} points, trust rises by 2.`);
  }else if(moveId==="attack"){
    const rival=byId(attackId); if(!rival||rival.id===cand.id) return {error:"Invalid rival."};
    let d=(1.4+rng()*0.8)*comeback; if(cand.id==="sowore")d*=1.4;
    for(const z of ZONES) gain(shares,z,cand.id,d*0.35);
    const trustHit=6*(zfx.attackTrust||1);
    gain(shares,travelZone,rival.id,-d); trust-=trustHit; fx="shake";
    notes.push(`Attack ad against ${rival.name}. Their support falls, your trust falls by ${trustHit}.`);
  }
  // Headquarters briefing: the optional dilemma choice bundled with the day's move.
  const dl=dilemmaFor(g.seed,g.day);
  if(dl&&dilemmaPick!==undefined&&dilemmaPick!==null&&dl.opts[dilemmaPick]){
    const o=dl.opts[dilemmaPick];
    funds=Math.max(0,funds+(o.funds||0)); trust+=o.trust||0; energy=Math.min(100,energy+(o.energy||0));
    if(o.zoneShare) gain(shares,travelZone,cand.id,o.zoneShare);
    notes.push("Briefing: "+o.note);
  }
  // Rivals move daily
  const rivalMoves=[];
  for(const c of CANDIDATES.filter(c=>c.id!==cand.id)){
    const z=rng()<0.55?c.home:ZONES[Math.floor(rng()*ZONES.length)];
    rivalMoves.push({id:c.id,zone:z});
    gain(shares,z,c.id,0.3+rng()*0.65);
  }
  // Rivals strike back: on ~45% of days one rival moves against you directly.
  if(rng()<0.45){
    const rivals=CANDIDATES.filter(c=>c.id!==cand.id);
    const rival=rivals[Math.floor(rng()*rivals.length)];
    const kind=rng();
    if(kind<0.4){
      const d=0.5+rng()*0.8;
      gain(shares,travelZone,cand.id,-d);
      notes.push(`${rival.name}'s camp ran attack ads against you in ${travelZone}. Your share there dips ${d.toFixed(1)} points.`);
    }else if(kind<0.7){
      gain(shares,travelZone,rival.id,1.2+rng()*0.8);
      notes.push(`${rival.name} crashed your turf — a counter-rally in ${travelZone} pulls voters their way.`);
    }else{
      const hit=4+Math.floor(rng()*6);
      trust-=hit;
      notes.push(`A ${rival.name}-aligned paper published a hit piece on your campaign. Trust falls by ${hit}.`);
    }
  }
  // Surprise event most days
  if(rng()<0.75){
    const ev=EVENTS[Math.floor(rng()*EVENTS.length)];
    gain(shares,travelZone,cand.id,ev[1]); trust+=ev[2]; if(ev[1]<0)fx="shake";
    notes.push(ev[0]);
  }
  trust=Math.max(0,Math.min(100,trust));
  const streak=(g.lastStreakDate&&dayDiff(g.lastStreakDate,moveDate)===1)?g.streak+1:1;
  const streakNote=streak===3||streak===7||streak===14?` Streak reward unlocked: ${streak} days in a row.`:"";
  const nextDay=g.day+1;
  const finished=nextDay>SEASON_DAYS;
  let result=null;
  if(finished){
    // Resolve any promises still outstanding at election day
    for(const p of promises){
      const dc=deliveryCost(p);
      if(funds>=dc){funds-=dc;notes.push(`Promise delivered: ${p.name}. Delivery cost ${fmtMoney(dc)} paid.`);}
      else{const hit=cand.id==="makinde"?4:8;trust-=hit;notes.push(`Promise undelivered on election day: ${p.name}. Trust falls by ${hit}.`);}
    }
    promises=[]; trust=Math.max(0,Math.min(100,trust));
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
  }else{
    funds+=62.5; energy=Math.min(100,energy+45);
    notes.push(`Daily top up ${fmtMoney(62.5)} received. Fresh energy for Day ${nextDay}. Come back tomorrow and campaign again.`);
  }
  return {shares,funds:Math.round(funds*10)/10,energy,trust,promises,endorsed,day:Math.min(nextDay,SEASON_DAYS),
    travelZone,lastMoveDate:moveDate,lastStreakDate:moveDate,streak,finished,result,fx,notes,streakNote,rivalMoves};
}

// Projects the result "if the election were today" — same scoring as the real
// finish block, without mutating state. Used for the mid-campaign projection.
export function projectResult(g){
  const nat=national(g.shares);
  const standings=[...CANDIDATES].sort((a,b)=>nat[b.id]-nat[a.id]);
  const finish=standings.findIndex(c=>c.id===g.candidateId)+1;
  const zonesWon=ZONES.filter(z=>leaderOf(g.shares,z).id===g.candidateId).length;
  const finishBonus=[500,200,100,40][finish-1]||0;
  const votePoints=Math.round(nat[g.candidateId]*20);
  const sBonus=streakBonus(g.streak);
  return {share:nat[g.candidateId],finish,zonesWon,finishBonus,votePoints,sBonus,points:votePoints+finishBonus+g.trust+zonesWon*25+sBonus};
}

// Replays a full campaign from the seed + logged moves.
// moves: [{move_id,travel_zone,debate_pick,promise_id,attack_id,move_date,mode}]
export function replayGame({seed,candidateId,holder,moves}){
  const cand=byId(candidateId);
  if(!cand) return {error:"Invalid candidate."};
  const rng=seeded(seed);
  const shares=initShares(rng);
  let g={mode:moves[0]?.mode||"season",seed,candidateId,day:1,funds:holder?1250:1000,energy:80,trust:holder?65:60,
    shares,endorsed:[],promises:[],streak:0,lastMoveDate:"",lastStreakDate:"",travelZone:cand.home,finished:false,result:null,fx:""};
  for(const m of moves){
    const {shares:ms,missed}=applyMissedDays(g,m.move_date);
    if(missed) g={...g,shares:ms,streak:0};
    const r=applyMove(g,{moveId:m.move_id,travelZone:m.travel_zone,debatePick:m.debate_pick||0,promiseId:m.promise_id,attackId:m.attack_id,dilemmaPick:m.dilemma_pick,moveDate:m.move_date});
    if(r.error) return {error:r.error};
    g={...g,...r};
    if(g.finished) break;
  }
  return {state:g};
}
