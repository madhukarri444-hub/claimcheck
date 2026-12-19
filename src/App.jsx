import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
const SEED = [
  { id: 1, type: "found", title: "Black Leather Wallet", location: "Library Block", color: "Black", question: "Which card is inside?", answer: "sbi debit", status: "open", claim: "" },
  { id: 2, type: "lost", title: "Silver Scientific Calculator", location: "Exam Hall B", color: "Silver", question: "Sticker on back?", answer: "cse 2026", status: "open", claim: "" },
];
export default function App() {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [form, setForm] = useState({ type: "found", title: "", location: "", color: "", question: "", answer: "" });
  const [guess, setGuess] = useState({});
  const [msg, setMsg] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {} }, [items]);
  const add = (e) => {
    e.preventDefault(); if (!form.title.trim()) return;
    setItems([{ id: Date.now(), ...form, answer: form.answer.trim().toLowerCase(), status: "open", claim: "" }, ...items]);
    setForm({ type: "found", title: "", location: "", color: "", question: "", answer: "" });
  };
  const verify = (item) => {
    const ok = (guess[item.id] || "").trim().toLowerCase() === item.answer;
    if (ok) {
      const qr = `CC-${item.id.toString().slice(-4)}-VERIFIED`;
      setItems(items.map((x) => x.id === item.id ? { ...x, status: "claimed", claim: qr } : x));
      setMsg(`Match verified! Handover Code: ${qr}`);
    } else setMsg("Verification answer did not match. Try again.");
  };
  return (<div className="wrap">
    <header className="between"><div className="row"><div className="logo">CC</div><div><h1 style={{margin:0}}>ClaimCheck</h1><div className="muted">Verified Lost &amp; Found Portal</div></div></div>
      <div className="row"><button className="btn" onClick={()=>setItems(SEED)}>Reset</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    {msg && <div className="card between"><strong>{msg}</strong><button className="btn" onClick={()=>setMsg("")}>?</button></div>}
    <form className="card" onSubmit={add}><div className="grid">
      <select className="input" value={form.type} onChange={(e)=>setForm({...form,type:e.target.value})}><option value="found">Found Item</option><option value="lost">Lost Item</option></select>
      <input className="input" placeholder="Item title" value={form.title} onChange={(e)=>setForm({...form,title:e.target.value})} />
      <input className="input" placeholder="Location" value={form.location} onChange={(e)=>setForm({...form,location:e.target.value})} />
      <input className="input" placeholder="Color / trait" value={form.color} onChange={(e)=>setForm({...form,color:e.target.value})} />
      <input className="input" placeholder="Hidden verification question" value={form.question} onChange={(e)=>setForm({...form,question:e.target.value})} />
      <input className="input" placeholder="Secret answer" value={form.answer} onChange={(e)=>setForm({...form,answer:e.target.value})} />
    </div><button className="btn primary" style={{marginTop:10}} type="submit">+ Post Report</button></form>
    <section className="grid">{items.map((x)=>(<div key={x.id} className="card">
      <div className="between"><span className="pill">{x.type.toUpperCase()}</span><span className="pill">{x.status.toUpperCase()}</span></div>
      <h3 style={{margin:"10px 0 4px"}}>{x.title}</h3>
      <div className="muted">{x.location} ? {x.color}</div>
      {x.status === "open" ? (<div style={{marginTop:10}}>
        <div className="muted">Verify: {x.question || "Describe unique mark"}</div>
        <div className="row" style={{marginTop:6}}><input className="input" placeholder="Enter answer..." value={guess[x.id]||""} onChange={(e)=>setGuess({...guess,[x.id]:e.target.value})} /><button className="btn primary" onClick={()=>verify(x)}>Verify</button></div>
      </div>) : <div className="muted" style={{marginTop:10}}>Handover Token: <strong>{x.claim}</strong></div>}
    </div>))}</section>
    <footer className="footer between"><span>ClaimCheck ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}