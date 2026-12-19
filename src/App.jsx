import React, { useMemo, useState } from "react";
import { Badge, MiniQr, Shell, Stat, downloadCsv, nowTime, readSmallImage, uid, useStore } from "./ui.jsx";

const SEED_ITEMS = [
  { id: "it-1", type: "found", title: "Black Leather Wallet", category: "Wallet", location: "Library 2F", description: "Found near table 4", question: "Which sticker is inside the inner pocket?", image: "", status: "open", handoverCode: "", createdAt: "09:15" },
  { id: "it-2", type: "lost", title: "Black Wallet with ID", category: "Wallet", location: "Library", description: "Lost after morning class", question: "", image: "", status: "open", handoverCode: "", createdAt: "09:45" },
  { id: "it-3", type: "found", title: "Blue Steel Bottle", category: "Bottle", location: "Canteen", description: "Small dent near base", question: "What brand is faded on the cap?", image: "", status: "open", handoverCode: "", createdAt: "10:20" }
];
const SEED_VAULT = { "it-1": "green metro sticker", "it-3": "milton" };

export default function App() {
  const [items, setItems] = useStore("shore_claimcheck_public_v3", SEED_ITEMS);
  const [vault, setVault] = useStore("shore_claimcheck_vault_v3", SEED_VAULT);
  const [claims, setClaims] = useStore("shore_claimcheck_claims_v3", []);
  const [tab, setTab] = useState("browse");
  const [search, setSearch] = useState("");
  const [locFilter, setLocFilter] = useState("");
  const [notice, setNotice] = useState("");

  const [rType, setRType] = useState("found");
  const [rTitle, setRTitle] = useState("");
  const [rCat, setRCat] = useState("Electronics");
  const [rLoc, setRLoc] = useState("");
  const [rDesc, setRDesc] = useState("");
  const [rImg, setRImg] = useState("");
  const [rQuestion, setRQuestion] = useState("");
  const [rSecret, setRSecret] = useState("");

  const [claimItem, setClaimItem] = useState(null);
  const [claimant, setClaimant] = useState("");
  const [claimAns, setClaimAns] = useState("");
  const [revealIds, setRevealIds] = useState({});
  const [codeDraft, setCodeDraft] = useState({});

  const locations = [...new Set(items.map((i) => i.location))];
  const filtered = items.filter((i) => {
    const q = search.trim().toLowerCase();
    return (!q || `${i.title} ${i.category} ${i.location} ${i.description}`.toLowerCase().includes(q)) && (!locFilter || i.location === locFilter);
  });

  const matchSuggestions = useMemo(() => {
    const lost = items.filter((i) => i.type === "lost" && i.status !== "closed");
    const found = items.filter((i) => i.type === "found" && i.status !== "closed");
    const pairs = [];
    for (const l of lost) {
      for (const f of found) {
        const lWords = new Set(`${l.title} ${l.category} ${l.location}`.toLowerCase().split(/\W+/).filter((w) => w.length > 2));
        const score = `${f.title} ${f.category} ${f.location}`.toLowerCase().split(/\W+/).filter((w) => lWords.has(w)).length + (l.category === f.category ? 2 : 0);
        if (score >= 2) pairs.push({ lost: l, found: f, score });
      }
    }
    return pairs.sort((a, b) => b.score - a.score);
  }, [items]);

  const submitReport = (e) => {
    e.preventDefault();
    if (!rTitle.trim() || !rLoc.trim()) return;
    if (rType === "found" && (!rQuestion.trim() || !rSecret.trim())) return;
    const id = uid("it");
    // Private verification answer intentionally stored ONLY in separate vault state, never on public item
    const pubItem = { id, type: rType, title: rTitle.trim(), category: rCat, location: rLoc.trim(), description: rDesc.trim(), question: rType === "found" ? rQuestion.trim() : "", image: rImg, status: "open", handoverCode: "", createdAt: nowTime() };
    setItems((all) => [pubItem, ...all]);
    if (rType === "found") setVault((v) => ({ ...v, [id]: rSecret.trim().toLowerCase() }));
    setRTitle(""); setRLoc(""); setRDesc(""); setRImg(""); setRQuestion(""); setRSecret("");
    setNotice("Report published (verification answer isolated from public listings and CSV).");
    setTab("browse");
  };

  const submitClaim = (e) => {
    e.preventDefault();
    if (!claimItem || !claimant.trim() || !claimAns.trim()) return;
    const stored = String(vault[claimItem.id] || "").trim().toLowerCase();
    const given = claimAns.trim().toLowerCase();
    const exactMatch = Boolean(stored && given === stored);
    const prevByUser = claims.filter((c) => c.itemId === claimItem.id && c.claimant.toLowerCase() === claimant.trim().toLowerCase()).length;
    const suspicious = prevByUser >= 1 || given.length < 2 || (!exactMatch && stored.length > 0 && !stored.includes(given) && !given.includes(stored));
    setClaims((all) => [{ id: uid("cl"), itemId: claimItem.id, itemTitle: claimItem.title, claimant: claimant.trim(), answer: claimAns.trim(), matchHint: exactMatch ? "Exact match" : "Manual review", suspicious, status: "pending", note: "", time: nowTime() }, ...all]);
    setClaimItem(null); setClaimant(""); setClaimAns("");
    setNotice("Claim submitted privately for finder review.");
    setTab("browse");
  };

  const decideClaim = (claim, approve) => {
    setClaims((all) => all.map((c) => {
      if (c.id === claim.id) return { ...c, status: approve ? "approved" : "rejected", note: approve ? "Approved by finder" : "Rejected by finder" };
      if (approve && c.itemId === claim.itemId && c.status === "pending") {
        return { ...c, status: "rejected", note: "Auto-rejected (another claim approved)" };
      }
      return c;
    }));
    if (approve) {
      const code = `CC-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      setItems((all) => all.map((i) => (i.id === claim.itemId ? { ...i, status: "approved", handoverCode: code } : i)));
      setNotice(`Approved claim by ${claim.claimant}. Competing pending claims auto-rejected. Code: ${code}`);
    }
  };

  const confirmHandover = (item) => {
    const typed = (codeDraft[item.id] || "").trim().toUpperCase();
    if (typed !== item.handoverCode) {
      return setNotice(`Handover code mismatch for "${item.title}". Enter ${item.handoverCode} to confirm.`);
    }
    setItems((all) => all.map((x) => (x.id === item.id ? { ...x, status: "closed" } : x)));
    setCodeDraft((d) => ({ ...d, [item.id]: "" }));
    setNotice(`Verified handover code and closed "${item.title}".`);
  };

  const exportPublicCsv = () => {
    const safeRows = items.map(({ id, type, title, category, location, description, question, status, createdAt }) => ({ id, type, title, category, location, description, question, status, createdAt }));
    downloadCsv("claimcheck-public-items.csv", safeRows, ["secretAnswer", "verificationAnswer", "privateDetail"]);
  };

  return (
    <Shell title="ClaimCheck" subtitle="Verified Lost & Found (Private Ownership Checks)" repo="claimcheck" live="claimcheck-sage.vercel.app">
      {notice && <div className="alert info row" style={{ justifyContent: "space-between" }}><span>{notice}</span><button className="sm" onClick={() => setNotice("")}>Dismiss</button></div>}

      <div className="grid g4" style={{ marginBottom: 14 }}>
        <Stat label="Reports" value={items.length} />
        <Stat label="Match Suggestions" value={matchSuggestions.length} tone="info" />
        <Stat label="Pending Claims" value={claims.filter((c) => c.status === "pending").length} tone="warn" />
        <Stat label="Closed Handovers" value={items.filter((i) => i.status === "closed").length} tone="ok" />
      </div>

      <div className="row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          {[["browse", "Public Listings"], ["report", "Report Item"], ["finder", "Finder Review & Handover"]].map(([k, l]) => (
            <button key={k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        <button onClick={exportPublicCsv}>Export Public CSV</button>
      </div>

      {tab === "browse" && (
        <div className="col" style={{ gap: 14 }}>
          <div className="card row">
            <input placeholder="Search items..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 2 }} />
            <select value={locFilter} onChange={(e) => setLocFilter(e.target.value)} style={{ maxWidth: 200 }}>
              <option value="">All locations</option>
              {locations.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>

          {matchSuggestions.length > 0 && (
            <div className="card">
              <h3>Match Suggestions</h3>
              {matchSuggestions.map((m, i) => (
                <div key={i} className="alert info" style={{ marginBottom: 6 }}>
                  Lost: <strong>{m.lost.title}</strong> ({m.lost.location}) &lt;-&gt; Found: <strong>{m.found.title}</strong> ({m.found.location}) <Badge text={`Score ${m.score}`} tone="ok" />
                </div>
              ))}
            </div>
          )}

          <div className="grid g2">
            {filtered.map((item) => (
              <div key={item.id} className="card col">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <div className="row"><Badge text={item.type.toUpperCase()} tone={item.type === "found" ? "info" : "warn"} /><Badge text={item.status} tone={item.status === "closed" ? "ok" : item.status === "approved" ? "info" : ""} /></div>
                  <span className="muted">{item.createdAt}</span>
                </div>
                <strong>{item.title}</strong>
                <div className="muted">{item.category} | {item.location}</div>
                <div style={{ fontSize: "0.86rem" }}>{item.description}</div>
                {item.image && <img src={item.image} alt={item.title} className="thumb" />}
                {item.type === "found" && item.status === "open" && <button className="pri sm" onClick={() => setClaimItem(item)}>Submit Claim</button>}
                {item.status === "approved" && item.handoverCode && <div className="alert ok" style={{ marginBottom: 0 }}><strong>Approved for Handover</strong><div style={{ marginTop: 6 }}><MiniQr code={item.handoverCode} label="Handover confirmation code" /></div></div>}
              </div>
            ))}
          </div>

          {claimItem && (
            <form className="card col" onSubmit={submitClaim} style={{ borderColor: "#4f46e5" }}>
              <h2>Claim: {claimItem.title}</h2>
              <div className="alert info" style={{ marginBottom: 4 }}><strong>Verification Question:</strong> {claimItem.question}</div>
              <label>Your Name<input value={claimant} onChange={(e) => setClaimant(e.target.value)} required /></label>
              <label>Your Answer<input value={claimAns} onChange={(e) => setClaimAns(e.target.value)} required placeholder="Sent to finder review queue" /></label>
              <div className="row"><button className="pri" type="submit">Send Claim</button><button type="button" onClick={() => setClaimItem(null)}>Cancel</button></div>
            </form>
          )}
        </div>
      )}

      {tab === "report" && (
        <form className="card col" onSubmit={submitReport}>
          <h2>Report Lost or Found Item</h2>
          <div className="row">
            <label>Type<select value={rType} onChange={(e) => setRType(e.target.value)}><option value="found">Found</option><option value="lost">Lost</option></select></label>
            <label>Category<select value={rCat} onChange={(e) => setRCat(e.target.value)}><option>Electronics</option><option>Wallet</option><option>Keys</option><option>Bottle</option><option>ID Card</option><option>Other</option></select></label>
          </div>
          <div className="row">
            <label>Public Title<input value={rTitle} onChange={(e) => setRTitle(e.target.value)} required /></label>
            <label>Location<input value={rLoc} onChange={(e) => setRLoc(e.target.value)} required /></label>
          </div>
          <label>Public Description<textarea value={rDesc} onChange={(e) => setRDesc(e.target.value)} placeholder="Avoid revealing private identifiers" /></label>
          <label>Photo Upload (optional, resized locally)<input type="file" accept="image/*" onChange={async (e) => setRImg(await readSmallImage(e.target.files?.[0]))} /></label>
          {rImg && <img src={rImg} alt="Preview" className="thumb" />}
          {rType === "found" && (
            <>
              <div className="alert warn" style={{ marginBottom: 0 }}>Demo notice: answers are stored in separate browser state and excluded from public cards and CSV exports (a real deployment requires a backend).</div>
              <label>Verification Question<input value={rQuestion} onChange={(e) => setRQuestion(e.target.value)} required placeholder="What sticker or serial mark is inside?" /></label>
              <label>Private Verification Answer<input type="password" value={rSecret} onChange={(e) => setRSecret(e.target.value)} required /></label>
            </>
          )}
          <button className="pri" type="submit">Publish Report</button>
        </form>
      )}

      {tab === "finder" && (
        <div className="col" style={{ gap: 14 }}>
          <div className="card tbl-wrap">
            <h2>Claims Queue & Suspicious Flags</h2>
            <table>
              <thead><tr><th>Item</th><th>Claimant</th><th>Submitted Answer</th><th>Auto Check & Finder Key</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.itemTitle}</strong><div className="muted">{c.time}</div></td>
                    <td>{c.claimant}</td>
                    <td>{c.answer}</td>
                    <td>
                      <Badge text={c.matchHint} tone={c.matchHint === "Exact match" ? "ok" : "warn"} /> {c.suspicious && <Badge text="Suspicious flag" tone="bad" />}
                      <div style={{ marginTop: 4 }}>
                        <button className="sm" onClick={() => setRevealIds((r) => ({ ...r, [c.id]: !r[c.id] }))}>{revealIds[c.id] ? "Hide Key" : "Reveal Key (Finder)"}</button>
                        {revealIds[c.id] && <div className="muted" style={{ marginTop: 2 }}>Stored: <strong>{vault[c.itemId] || "N/A"}</strong></div>}
                      </div>
                    </td>
                    <td><Badge text={c.status} tone={c.status === "approved" ? "ok" : c.status === "rejected" ? "bad" : "info"} /> {c.note && <div className="muted">{c.note}</div>}</td>
                    <td className="row">{c.status === "pending" && <><button className="sm ok" onClick={() => decideClaim(c, true)}>Approve</button><button className="sm bad" onClick={() => decideClaim(c, false)}>Reject</button></>}</td>
                  </tr>
                ))}
                {!claims.length && <tr><td colSpan="6" className="muted">No claims submitted yet.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card">
            <h2>Handover Code Verification & Closure</h2>
            {items.filter((i) => i.status === "approved").map((i) => (
              <div key={i.id} className="row" style={{ justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #e2e8f0" }}>
                <div><strong>{i.title}</strong><MiniQr code={i.handoverCode} label="Required to close" /></div>
                <div className="row">
                  <input style={{ width: 150 }} placeholder="Enter handover code" value={codeDraft[i.id] || ""} onChange={(e) => setCodeDraft({ ...codeDraft, [i.id]: e.target.value })} />
                  <button className="ok" onClick={() => confirmHandover(i)}>Verify & Close</button>
                </div>
              </div>
            ))}
            {!items.some((i) => i.status === "approved") && <span className="muted">Approve a claim above to generate a handover code.</span>}
          </div>
        </div>
      )}
    </Shell>
  );
}