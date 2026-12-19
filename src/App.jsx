import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";
const SEED = [
  { id: 1, type: "found", title: "Black Leather Wallet", location: "Central Library", color: "Black", category: "Accessories", q: "Which bank card is inside?", a: "sbi", status: "open", code: "" },
  { id: 2, type: "lost", title: "Casio FX-991EX Calculator", location: "Exam Hall B", color: "Silver", category: "Electronics", q: "Sticker text on the back?", a: "cse", status: "open", code: "" },
  { id: 3, type: "found", title: "Blue Hydro Bottle", location: "Canteen Block", color: "Blue", category: "Personal", q: "Name engraved on cap?", a: "rohan", status: "claimed", code: "CC-4821-OK" },
];
export default function App() {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ type: "found", title: "", location: "", color: "", category: "Electronics", q: "", a: "" });
  const [ans, setAns] = useState({});
  const [toast, setToast] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {} }, [items]);
  const visible = items.filter((x) => filter === "all" || x.type === filter || x.status === filter);
  const add = (e) => {
    e.preventDefault(); if (!form.title.trim()) return;
    setItems([{ id: Date.now(), ...form, a: form.a.trim().toLowerCase(), status: "open", code: "" }, ...items]);
    setForm({ type: "found", title: "", location: "", color: "", category: "Electronics", q: "", a: "" });
    setToast("Report published with hidden ownership verification.");
  };
  const verify = (x) => {
    if ((ans[x.id] || "").trim().toLowerCase() === x.a) {
      const code = `CC-${String(x.id).slice(-4)}-OK`;
      setItems(items.map((i) => i.id === x.id ? { ...i, status: "claimed", code } : i));
      setToast(`Ownership verified! Handover Code: ${code}`);
    } else setToast("Verification failed ? answer did not match hidden owner record.");
  };
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">CC</div><div><h1>ClaimCheck</h1><div className="muted">Verified Lost &amp; Found with Hidden Proof Handover</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("claimcheck.csv", items)}>Export CSV</button><button className="btn" onClick={()=>setItems(SEED)}>Reset</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    {toast && <div className="toast"><strong>{toast}</strong><button className="btn" onClick={()=>setToast("")}>?</button></div>}
    <section className="kpis">
      <div className="kpi"><div className="label">Total Reports</div><h2>{items.length}</h2></div>
      <div className="kpi"><div className="label">Open Cases</div><h2>{items.filter((x)=>x.status==="open").length}</h2></div>
      <div className="kpi"><div className="label">Verified Handovers</div><h2>{items.filter((x)=>x.status==="claimed").length}</h2></div>
    </section>
    <form className="card" onSubmit={add}><h3>File Lost or Found Report</h3><div className="grid">
      <select className="input" value={form.type} onChange={(e)=>setForm({...form,type:e.target.value})}><option value="found">Found Item</option><option value="lost">Lost Item</option></select>
      <input className="input" placeholder="Item title" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} />
      <input className="input" placeholder="Location seen / lost" value={form.location} onChange={(e)=>setForm({...form,location:e.target.value})} />
      <input className="input" placeholder="Color / distinct trait" value={form.color} onChange={(e)=>setForm({...form,color:e.target.value})} />
      <input className="input" placeholder="Secret verification question" value={form.q} onChange={(e)=>setForm({...form,q:e.target.value})} />
      <input className="input" placeholder="Hidden expected answer" value={form.a} onChange={(e)=>setForm({...form,a:e.target.value})} />
    </div><button className="btn primary" style={{marginTop:12}} type="submit">+ Publish Verified Report</button></form>
    <div className="row" style={{marginTop:14}}>{["all","found","lost","open","claimed"].map((f)=><button key={f} className={`btn ${filter===f?"primary":""}`} onClick={()=>setFilter(f)}>{f.toUpperCase()}</button>)}</div>
    <section className="grid">{visible.map((x)=>(<div key={x.id} className="card" style={{marginTop:0}}>
      <div className="between"><span className={`pill ${x.type==="found"?"ok":"warn"}`}>{x.type.toUpperCase()}</span><span className="pill">{x.status.toUpperCase()}</span></div>
      <h3 style={{marginTop:10}}>{x.title}</h3><div className="muted">{x.category} ? {x.location} ? {x.color}</div>
      {x.status==="open" ? <div style={{marginTop:12}}><div className="muted">Proof Prompt: {x.q || "Unique mark"}</div><div className="row" style={{marginTop:6}}><input className="input" style={{flex:1}} placeholder="Enter answer..." value={ans[x.id]||""} onChange={(e)=>setAns({...ans,[x.id]:e.target.value})} /><button className="btn primary" onClick={()=>verify(x)}>Verify</button></div></div> : <div className="item"><strong>Handover Code: {x.code}</strong><div className="muted">Cleared for desk pickup</div></div>}
    </div>))}</section>
    <footer className="footer"><span>ClaimCheck ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}