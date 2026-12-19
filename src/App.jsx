import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const SEED = [
  { id: 1, kind: "Found", title: "Blue Casio Watch", area: "Library", publicHint: "Metallic strap near desk", secretAnswer: "scratch left", status: "open", claimNote: "", handoverCode: "HC-3091" },
  { id: 2, kind: "Lost", title: "Graphite Backpack", area: "Lab 1", publicHint: "Zipper tag missing", secretAnswer: "red pen", status: "pending_review", claimNote: "Inside pocket has red pen", handoverCode: "HC-7412" },
];
export default function App() {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [kind, setKind] = useState("Found"); const [title, setTitle] = useState(""); const [area, setArea] = useState("Library");
  const [hint, setHint] = useState(""); const [secret, setSecret] = useState(""); const [search, setSearch] = useState("");
  const [claimText, setClaimText] = useState({}); const [feedback, setFeedback] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {} }, [items]);
  const add = (e) => { e.preventDefault(); if (!title.trim()||!secret.trim()) return;
    setItems([{ id: Date.now(), kind, title: title.trim(), area: area.trim()||"Campus", publicHint: hint.trim()||"General item", secretAnswer: secret.trim().toLowerCase(), status: "open", claimNote: "", handoverCode: "HC-" + Math.floor(1000+Math.random()*9000) }, ...items]);
    setTitle(""); setHint(""); setSecret("");
  };
  const submitClaim = (id) => { const ans = (claimText[id]||"").trim(); if (!ans) return;
    setItems(items.map((x)=>x.id===id?{...x,claimNote:ans,status:"pending_review"}:x)); setFeedback("Claim submitted for finder review (secret answer remains hidden).");
  };
  const approve = (id) => setItems(items.map((x)=>x.id===id?{...x,status:"approved"}:x));
  const confirmHandover = (id) => setItems(items.map((x)=>x.id===id?{...x,status:"closed"}:x));
  const q = search.trim().toLowerCase();
  const visible = items.filter((x)=>!q || (x.title+" "+x.area+" "+x.publicHint).toLowerCase().includes(q));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">CC</div><div><h1>ClaimCheck</h1><div className="muted">Verified Lost &amp; Found · Private Proof Never Exposed</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("claimcheck.csv", items.map(({secretAnswer,...rest})=>rest))}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <form className="card" onSubmit={add}><h3>Report Lost / Found Item</h3><div className="grid">
      <select className="input" value={kind} onChange={(e)=>setKind(e.target.value)}><option>Found</option><option>Lost</option></select>
      <input className="input" placeholder="Item title" value={title} onChange={(e)=>setTitle(e.target.value)} />
      <input className="input" placeholder="Area / building" value={area} onChange={(e)=>setArea(e.target.value)} />
      <input className="input" placeholder="Public hint (no secrets)" value={hint} onChange={(e)=>setHint(e.target.value)} />
      <input className="input" placeholder="Private verification answer" value={secret} onChange={(e)=>setSecret(e.target.value)} />
      <button className="btn primary" type="submit">+ Submit</button>
    </div></form>
    <div className="card"><div className="between"><h3>Search &amp; Match Feed</h3><input className="input" placeholder="Search items / area" value={search} onChange={(e)=>setSearch(e.target.value)} /></div>
      {feedback && <div className="muted" style={{marginTop:6}}>{feedback}</div>}
      {visible.map((x)=><div key={x.id} className="item">
        <div className="between"><div><span className="pill">{x.kind}</span> <strong>{x.title}</strong> · {x.area} · Hint: {x.publicHint} <span className={"pill " + (x.status==="closed"?"ok":x.status==="approved"?"warn":"")}>{x.status.toUpperCase()}</span></div>
          <div className="row">
            {x.status==="pending_review" && <button className="btn primary" onClick={()=>approve(x.id)}>Finder Approve</button>}
            {x.status==="approved" && <button className="btn ok" onClick={()=>confirmHandover(x.id)}>Confirm Handover ({x.handoverCode})</button>}
          </div></div>
        {x.claimNote && <div className="muted" style={{marginTop:4}}>Claim answer submitted: "{x.claimNote}"</div>}
        {x.status!=="closed" && <div className="row" style={{marginTop:8}}><input className="input" placeholder="Answer verification question to claim" value={claimText[x.id]||""} onChange={(e)=>setClaimText({...claimText,[x.id]:e.target.value})} /><button className="btn" onClick={()=>submitClaim(x.id)}>Submit Claim</button></div>}
      </div>)}</div>
    <footer className="footer"><span>ClaimCheck · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}