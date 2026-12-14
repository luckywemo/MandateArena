export const ZONES = ["North Central","North East","North West","South East","South South","South West"];
export const CANDIDATES = [
  {id:"tinubu",name:"Bola Tinubu",party:"APC",color:"#0b7a4b",home:"South West",weak:"South East",trait:"Rallies cost less. ₦187.5m instead of ₦250m.",strength:"Organisation"},
  {id:"atiku",name:"Atiku Abubakar",party:"ADC",color:"#1d6fb8",home:"North East",weak:"South West",trait:"Fundraise pays 1.5 times more.",strength:"Fundraising"},
  {id:"obi",name:"Peter Obi",party:"NDC",color:"#c2410c",home:"South East",weak:"North West",trait:"Debates gain extra trust.",strength:"Debate"},
  {id:"makinde",name:"Seyi Makinde",party:"APM",color:"#7c3aed",home:"South West",weak:"North East",trait:"Promises cost less trust if delayed.",strength:"Governance"},
  {id:"kwankwaso",name:"Rabiu Kwankwaso",party:"NNPP",color:"#b91c1c",home:"North West",weak:"South South",trait:"Rallies in the North gain extra votes.",strength:"Grassroots"},
  {id:"amaechi",name:"Rotimi Amaechi",party:"ADC",color:"#0369a1",home:"South South",weak:"North Central",trait:"Every move costs 5 less energy.",strength:"Stamina"},
  {id:"sowore",name:"Omoyele Sowore",party:"AAC",color:"#111827",home:"South West",weak:"North West",trait:"Attack ads hurt rivals more.",strength:"Media"},
];
export const MOVES = [
  {id:"rally",icon:"◉",name:"Rally",cost:250,energy:30,desc:"Campaign in one zone"},
  {id:"debate",icon:"◎",name:"TV Debate",cost:125,energy:20,desc:"Answer a question live"},
  {id:"promise",icon:"✦",name:"Make a Promise",cost:62.5,energy:15,desc:"Gain now, pay delivery in 2 days"},
  {id:"fundraise",icon:"₦",name:"Fundraise",cost:0,energy:10,desc:"Raise ₦350m to ₦475m"},
  {id:"endorsement",icon:"★",name:"Endorsement",cost:312.5,energy:20,desc:"Big zone boost, once per zone"},
  {id:"attack",icon:"▲",name:"Attack Ad",cost:187.5,energy:15,desc:"Hurt a rival, lose trust"},
];
export const PROMISES = [
  {id:"subsidy",name:"Bring back subsidy",delivery:375},
  {id:"jobs",name:"1 million jobs",delivery:312.5},
  {id:"health",name:"Free primary healthcare",delivery:312.5},
  {id:"power",name:"Fix power supply",delivery:350},
];
export const DEBATES = [
  {q:"Fuel prices are hurting families. What will you do in your first 100 days?",a:[["Cut waste and protect the poorest first",2.2,6],["Promise cheap fuel for everyone",1.4,-2],["Blame the last government",0.6,-5]]},
  {q:"Young people want jobs, not speeches. Where will the jobs come from?",a:[["Support small business and skills training",2.1,6],["Government will employ everyone",1.2,-3],["Jobs will come on their own",0.5,-5]]},
  {q:"How will you unite a divided country?",a:[["Fair appointments and equal treatment for every zone",2.0,7],["Reward only my supporters",0.7,-6],["Avoid the question",0.4,-4]]},
];
export const EVENTS = [
  ["A viral clip from your rally spreads online.",1.2,3],["A newspaper questions your campaign spending.",-0.7,-4],
  ["Community leaders praise your town hall.",0.9,4],["Bad weather cuts rally turnout.",-0.5,0],
  ["A popular musician mentions your campaign.",1.0,2],["A rival spreads a rumour about you.",-0.8,-3],
  ["Market women endorse your plan in public.",1.1,4],["Your convoy is stuck in traffic for hours.",-0.4,-1],
];
export function seeded(seed){let s=0;const str=String(seed);for(let i=0;i<str.length;i++)s=(s*31+str.charCodeAt(i))>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
export function fmtMoney(m){if(m>=1000)return "₦"+(m/1000).toFixed(2)+"bn";if(m===0)return "₦0";return "₦"+(Math.round(m*10)/10)+"m";}
export function normaliseHandle(h){return String(h||"").trim().replace(/^@/,"").toLowerCase();}
export function validHandle(h){return /^[a-z0-9_]{1,15}$/.test(normaliseHandle(h));}
export function dayDiff(a,b){ return Math.round((new Date(b)-new Date(a))/86400000); }
// Lagos is UTC+1 year-round with no DST, so all date keys are computed with a
// fixed +1h offset on UTC parts — never by parsing toLocaleString output.
const iso=(y,m,d)=>`${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
export function todayKey(){const t=new Date(Date.now()+3600000);return iso(t.getUTCFullYear(),t.getUTCMonth(),t.getUTCDate());}
export function weekKey(dateStr=todayKey()){const x=new Date(dateStr+"T12:00:00Z");const day=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-day);return iso(x.getUTCFullYear(),x.getUTCMonth(),x.getUTCDate());}
// Seasons: fixed 14-day windows starting at SEASON_ZERO. Season of any date is
// derivable, so no extra column is needed on scores/x_posts.
export const SEASON_ZERO="2026-12-15";
export function seasonOf(dateStr=todayKey()){return Math.max(1,Math.floor(dayDiff(SEASON_ZERO,dateStr)/SEASON_DAYS)+1);}
export function seasonInfo(n=seasonOf()){
  const start=new Date(SEASON_ZERO+"T00:00:00Z"); start.setUTCDate(start.getUTCDate()+(n-1)*SEASON_DAYS);
  const end=new Date(start); end.setUTCDate(end.getUTCDate()+SEASON_DAYS-1);
  return {n,start:start.toISOString().slice(0,10),end:end.toISOString().slice(0,10),daysLeft:Math.max(0,dayDiff(todayKey(),end.toISOString().slice(0,10)))};
}
export function makeCode(prefix){const c="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<6;i++)s+=c[Math.floor(Math.random()*c.length)];return prefix+"-"+s;}

export const SEASON_DAYS = 14;
export const STREAK_REWARDS = [{days:3,points:25,label:"3 day streak"},{days:7,points:75,label:"7 day streak"},{days:14,points:150,label:"14 day streak"}];

export function streakBonus(streak){return STREAK_REWARDS.filter(r=>streak>=r.days).reduce((a,r)=>a+r.points,0);}

export const SITE_URL = "https://mandate-arena.vercel.app";
export const REF_BONUS = 25;
