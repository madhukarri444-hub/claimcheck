import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const SEED = [
  { id: 1, type: "Found", title: "Blue Casio Watch", location: "Library Desk 3", question: "Strap color & scratch side?", answer: "black left", code: "CC-4821", status: "open", note: "" },
  { id: 2, type: "Lost", title: "Black Laptop Sleeve", location: "Lab 2", question: "Sticker on zipper?", answer: "react", code: "CC-9104", status: "open", note: "" },
];
export default function App() {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [title, setTitle] = useState(""); const [type, setType] = useState("Found"); const [location, setLocation] = useState("");
  const [question, setQuestion] = useState(""); const [answer, setAnswer] = useState("");
  const [guess, setGuess] = useState({}); const [query, setQuery] = useState(""); const [filter, setFilter] = useState("all");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {} }, [items]);
  const add = (e) => {
    e.preventDefault(); if (!title.trim() || !answer.trim()) return;
    setItems([{ id: Date.now(), type, title: title.trim(), location: location.trim()||"Campus", question: question.trim()||"Identifying mark?", answer: answer.trim().toLowerCase(), code: "CC-"+Math.floor(1000+Math.random()*9000), status: "open", note: "" }, ...items]);
    setTitle(""); setLocation(""); setQuestion(""); setAnswer("");
  };
  const verify = (id) => {
    const g = (guess[id] || "").trim().toLowerCase();
    setItems(items.map((x) => x.id === id ? (x.answer && g.includes(x.answer) ? { ...x, status: "claimed", note: "Verified proof match" } : { ...x, note: "Proof mismatch — retry" }) : x));
  };
  const setStatus = (id, status) => setItems(items.map((x) => x.id === id ? { ...x, status } : x));
  const remove = (id) => setItems(items.filter((x) => x.id !== id));
  const q = query.trim().toLowerCase();
  const visible = items.filter((x) => (filter==="all"||x.status===filter) && (!q || (x.title+" "+x.location+" "+x.code).toLowerCase().includes(q)));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">CC</div><div><h1>ClaimCheck</h1><div className="muted">Verified Lost &amp; Found with Search, Archive &amp; Proof Handover</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("claimcheck.csv", items)}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <form className="card" onSubmit={add}><h3>Log Lost / Found Item</h3><div className="grid">
      <select className="input" value={type} onChange={(e)=>setType(e.target.value)}><option>Found</option><option>Lost</option></select>
      <input className="input" placeholder="Item title" value={title} onChange={(e)=>setTitle(e.target.value)} />
      <input className="input" placeholder="Location" value={location} onChange={(e)=>setLocation(e.target.value)} />
      <input className="input" placeholder="Verification question" value={question} onChange={(e)=>setQuestion(e.target.value)} />
      <input className="input" placeholder="Secret answer keyword" value={answer} onChange={(e)=>setAnswer(e.target.value)} />
      <button className="btn primary" type="submit">+ Log</button>
    </div></form>
    <div className="card"><div className="between"><h3>Records</h3><div className="row"><input className="input" placeholder="Search title / code" value={query} onChange={(e)=>setQuery(e.target.value)} />{["all","open","claimed","archived"].map((f)=><button key={f} className={"btn " + (filter===f?"primary":"")} onClick={()=>setFilter(f)}>{f.toUpperCase()}</button>)}</div></div>
      {visible.map((x)=><div key={x.id} className="item">
        <div className="between"><div><span className="pill">{x.type}</span> <strong>{x.title}</strong> · {x.location} · Code: <code>{x.code}</code> <span className={"pill " + (x.status==="claimed"?"ok":x.status==="archived"?"":"warn")}>{x.status.toUpperCase()}</span></div>
          <div className="row"><button className="btn" onClick={()=>setStatus(x.id,"archived")}>Archive</button><button className="btn danger" onClick={()=>remove(x.id)}>Delete</button></div></div>
        <div className="muted" style={{marginTop:6}}>Q: {x.question} {x.note ? ("· " + x.note) : ""}</div>
        {x.status === "open" && <div className="row" style={{marginTop:8}}><input className="input" placeholder="Enter proof answer" value={guess[x.id]||""} onChange={(e)=>setGuess({...guess,[x.id]:e.target.value})} /><button className="btn primary" onClick={()=>verify(x.id)}>Verify &amp; Handover</button></div>}
      </div>)}</div>
    <footer className="footer"><span>ClaimCheck · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}
