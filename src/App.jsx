import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const SEED = [
  { id: 1, kind: "Found", title: "Blue Casio Watch", area: "Library", prompt: "Which wrist has the scratch?", secretAnswer: "left", status: "open", claimNote: "", verified: false, handoverCode: "HC-3091" },
  { id: 2, kind: "Lost", title: "Casio Watch", area: "Library", prompt: "Color of strap?", secretAnswer: "silver", status: "open", claimNote: "", verified: false, handoverCode: "HC-5120" },
];
export default function App() {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [kind, setKind] = useState("Found"); const [title, setTitle] = useState(""); const [area, setArea] = useState("Library");
  const [prompt, setPrompt] = useState("Identifying mark?"); const [secret, setSecret] = useState("");
  const [guess, setGuess] = useState({}); const [msg, setMsg] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {} }, [items]);
  const add = (e) => { e.preventDefault(); if (!title.trim()||!secret.trim()) return;
    setItems([{ id: Date.now(), kind, title: title.trim(), area: area.trim()||"Campus", prompt: prompt.trim()||"Secret detail?", secretAnswer: secret.trim().toLowerCase(), status: "open", claimNote: "", verified: false, handoverCode: "HC-" + Math.floor(1000+Math.random()*9000) }, ...items]);
    setTitle(""); setSecret("");
  };
  const matchesFor = (item) => items.filter((other) => other.id !== item.id && other.kind !== item.kind && (other.area.toLowerCase() === item.area.toLowerCase() || other.title.toLowerCase().includes(item.title.toLowerCase().split(" ")[0])));
  const submitAndCheck = (id) => {
    const ans = (guess[id]||"").trim().toLowerCase(); if (!ans) return;
    setItems(items.map((x) => {
      if (x.id !== id) return x;
      const ok = ans.includes(x.secretAnswer);
      setMsg(ok ? "Verification answer matched — ready for finder approval." : "Answer did not match private proof.");
      return { ...x, claimNote: ans, verified: ok, status: ok ? "pending_review" : x.status };
    }));
  };
  const approve = (id) => setItems(items.map((x)=>x.id===id?{...x,status:"approved"}:x));
  const closeHandover = (id) => setItems(items.map((x)=>x.id===id?{...x,status:"closed"}:x));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">CC</div><div><h1>ClaimCheck</h1><div className="muted">Verified Lost &amp; Found · Match Suggestions &amp; Hidden Proof</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("claimcheck.csv", items.map(({secretAnswer,...r})=>r))}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <form className="card" onSubmit={add}><h3>Report Item</h3><div className="grid">
      <select className="input" value={kind} onChange={(e)=>setKind(e.target.value)}><option>Found</option><option>Lost</option></select>
      <input className="input" placeholder="Item title" value={title} onChange={(e)=>setTitle(e.target.value)} />
      <input className="input" placeholder="Area" value={area} onChange={(e)=>setArea(e.target.value)} />
      <input className="input" placeholder="Verification prompt" value={prompt} onChange={(e)=>setPrompt(e.target.value)} />
      <input className="input" placeholder="Private answer (never shown)" value={secret} onChange={(e)=>setSecret(e.target.value)} />
      <button className="btn primary" type="submit">+ Report</button>
    </div></form>
    {msg && <div className="card"><div className="muted">{msg}</div></div>}
    <div className="card"><h3>Items &amp; Match Suggestions</h3>{items.map((x)=>{
      const sugg = matchesFor(x);
      return (<div key={x.id} className="item">
        <div className="between"><div><span className="pill">{x.kind}</span> <strong>{x.title}</strong> · {x.area} <span className={"pill " + (x.status==="closed"?"ok":x.verified?"warn":"")}>{x.status.toUpperCase()}</span></div>
          <div className="row">
            {x.status==="pending_review" && <button className="btn primary" onClick={()=>approve(x.id)}>Finder Approve</button>}
            {x.status==="approved" && <button className="btn ok" onClick={()=>closeHandover(x.id)}>Confirm Handover ({x.handoverCode})</button>}
          </div></div>
        <div className="muted">Prompt: {x.prompt} · Matches: {sugg.length ? sugg.map((s)=>s.title+" ("+s.kind+")").join(", ") : "None yet"}</div>
        {x.status!=="closed" && <div className="row" style={{marginTop:8}}><input className="input" placeholder="Answer prompt" value={guess[x.id]||""} onChange={(e)=>setGuess({...guess,[x.id]:e.target.value})} /><button className="btn" onClick={()=>submitAndCheck(x.id)}>Verify Claim</button></div>}
      </div>);
    })}</div>
    <footer className="footer"><span>ClaimCheck · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}