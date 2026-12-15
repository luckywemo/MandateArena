"use client";
import {useState,useEffect} from "react";
export default function Admin(){
  const [key,setKey]=useState("");
  const [data,setData]=useState(null);
  const [err,setErr]=useState("");
  const load=async(k)=>{
    setErr(""); setData(null);
    try{
      const r=await fetch("/api/admin/funnel?key="+encodeURIComponent(k),{cache:"no-store"});
      const j=await r.json();
      if(!r.ok){setErr(j.error||"Denied.");return;}
      setData(j);
    }catch(e){setErr(e.message||"Failed");}
  };
  useEffect(()=>{const k=new URLSearchParams(location.search).get("key"); if(k){setKey(k);load(k);}},[]);
  const days=data?Object.keys(data.days).sort().reverse():[];
  const events=data?Object.keys(data.totals).sort((a,b)=>data.totals[b]-data.totals[a]):[];
  return <main style={{maxWidth:680,margin:"40px auto",padding:"0 20px",fontFamily:"system-ui"}}>
    <h1>Mandate Arena — funnel</h1>
    {!data&&<form onSubmit={e=>{e.preventDefault();load(key);}}>
      <input value={key} onChange={e=>setKey(e.target.value)} placeholder="CRON_SECRET" style={{padding:10,width:"70%"}}/>
      <button style={{padding:10}}>Load</button>
    </form>}
    {err&&<p style={{color:"#c00"}}>{err}</p>}
    {data&&<>
      <h2>Totals</h2>
      <table border="1" cellPadding="6" style={{borderCollapse:"collapse",width:"100%"}}>
        <tbody>{events.map(ev=><tr key={ev}><td><strong>{ev}</strong></td><td>{data.totals[ev]}</td></tr>)}</tbody>
      </table>
      <h2>By day</h2>
      <table border="1" cellPadding="6" style={{borderCollapse:"collapse",width:"100%",fontSize:13}}>
        <thead><tr><th>Day</th>{events.map(ev=><th key={ev}>{ev}</th>)}</tr></thead>
        <tbody>{days.map(d=><tr key={d}><td><strong>{d}</strong></td>{events.map(ev=><td key={ev}>{data.days[d][ev]||""}</td>)}</tr>)}</tbody>
      </table>
      <p><button onClick={()=>load(key)} style={{padding:10}}>Refresh</button></p>
    </>}
  </main>;
}
