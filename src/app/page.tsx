"use client";
import { useEffect, useState } from "react";

type AnalyzeResult = {
  commitmentDetected?: boolean;
  action?: string | null;
  deadline?: string | null;
  assignee?: string | null;
  followUpDraft?: string | null;
  reasoning?: string | null;
};

type SavedFollowUp = {
  id: string;
  textSnippet: string;
  createdAt: string; // ISO
  dueAt?: string | null; // ISO or human text
  draft?: string | null;
  action?: string | null;
  assignee?: string | null;
  resolved?: boolean;
};

const STORAGE_KEY = "pulse_replay.followups.v1";

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function encodeMailto(to: string | undefined, subject: string, body: string) {
  const addr = to ?? "";
  const q = new URLSearchParams({ subject, body }).toString();
  return `mailto:${addr}?${q}`;
}

export default function Home() {
  const [text, setText] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedFollowUp[]>([]);
  const [selected, setSelected] = useState<SavedFollowUp | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSaved(JSON.parse(raw));
    } catch (e) {
      console.warn("read error", e);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (e) {
      console.warn("write error", e);
    }
  }, [saved]);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err?.error ?? "Server error");
        setLoading(false);
        return;
      }
      const json = await res.json();
      setResult(json);
    } catch (e: any) {
      setError(e?.message ?? "Network error");
    } finally {
      setLoading(false);
    }
  }

  function handleInsertSample() {
    const sample = `Hi Rahul,

I will review the proposal and send feedback by Friday.

Thanks,
Alankrit`;
    setText(sample);
    setResult(null);
    setError(null);
  }

  function saveFollowUpFromResult() {
    if (!result) return;
    const snippet = text.slice(0, 220);
    const id = generateId();
    const item: SavedFollowUp = {
      id,
      textSnippet: snippet,
      createdAt: new Date().toISOString(),
      dueAt: result.deadline ?? null,
      draft: result.followUpDraft ?? null,
      action: result.action ?? null,
      assignee: result.assignee ?? null,
      resolved: false,
    };
    setSaved((s) => [item, ...s]);
    setSelected(item);
  }

  function deleteFollowUp(id: string) {
    setSaved((s) => s.filter((x) => x.id !== id));
    if (selected?.id === id) setSelected(null);
  }

  function snoozeFollowUp(id: string, days: number) {
    setSaved((s) =>
      s.map((it) => {
        if (it.id !== id) return it;
        const now = new Date();
        now.setDate(now.getDate() + days);
        return { ...it, dueAt: now.toISOString() };
      })
    );
  }

  function markResolved(id: string) {
    setSaved((s) => s.map((it) => (it.id === id ? { ...it, resolved: true } : it)));
  }

  // container-level style to override global theme bleed
  const containerStyle: React.CSSProperties = {
    background: "#fff",
    color: "#111",
    minHeight: "100vh",
    padding: 24,
    boxSizing: "border-box",
    fontFamily: "Inter, system-ui, sans-serif",
  };

  const pageStyle: React.CSSProperties = {
    maxWidth: 1100,
    margin: "0 auto",
  };

  // responsive two-column layout using flex with wrapping so right column never overflows
  const layoutStyle: React.CSSProperties = {
    display: "flex",
    flexWrap: "wrap",
    gap: 18,
  };

  const leftStyle: React.CSSProperties = {
    flex: "1 1 600px",
    minWidth: 300,
  };

  const rightStyle: React.CSSProperties = {
    flex: "0 0 360px",
    minWidth: 260,
    maxHeight: "70vh",
    overflow: "auto",
    border: "1px solid #eee",
    borderRadius: 8,
    padding: 12,
    background: "#fafafa",
  };

  const textareaStyle: React.CSSProperties = {
    width: "100%",
    padding: 12,
    borderRadius: 8,
    border: "1px solid #ddd",
    marginBottom: 12,
    resize: "vertical",
    minHeight: 160,
    boxSizing: "border-box",
    background: "white",
    color: "#111",
  };

  const btnPrimary: React.CSSProperties = {
    padding: "10px 16px",
    borderRadius: 8,
    border: "none",
    background: "#0b74ff",
    color: "white",
    cursor: "pointer",
  };

  const btnGhost: React.CSSProperties = {
    padding: "10px 14px",
    borderRadius: 8,
    border: "1px solid #ddd",
    background: "white",
    cursor: "pointer",
  };

  const smallBtn: React.CSSProperties = {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #ddd",
    background: "white",
    cursor: "pointer",
  };

  return (
    <div style={containerStyle}>
      <div style={pageStyle}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 18 }}>
          <div>
            <h1 style={{ fontSize: 28, margin: 0 }}>Pulse Replay — MVP</h1>
            <div style={{ color: "#666", marginTop: 6 }}>Analyze text to detect implicit commitments and save follow-ups.</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, color: "#666" }}>Saved follow-ups</div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{saved.length}</div>
          </div>
        </header>

        <section style={layoutStyle}>
          <div style={leftStyle}>
            <textarea
              placeholder="Paste email content here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={textareaStyle}
            />

            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
              <button onClick={handleAnalyze} disabled={loading || text.trim().length < 3} style={{ ...btnPrimary, opacity: loading || text.trim().length < 3 ? 0.6 : 1 }}>
                {loading ? "Analyzing…" : "Analyze"}
              </button>

              <button onClick={handleInsertSample} style={btnGhost}>Insert sample</button>

              <button onClick={() => { setText(""); setResult(null); setError(null); }} style={btnGhost}>Clear</button>
            </div>

            {error && <div style={{ color: "red", marginBottom: 12 }}>{error}</div>}

            {result && (
              <section style={{ padding: 12, borderRadius: 8, border: "1px solid #eee", background: "#fbfbfb", marginBottom: 12 }}>
                <h2 style={{ marginTop: 0 }}>Analysis</h2>
                <div><strong>Commitment Detected:</strong> {result.commitmentDetected ? "Yes" : "No"}</div>
                {result.action && <div><strong>Action:</strong> {result.action}</div>}
                {result.deadline && <div><strong>Deadline:</strong> {result.deadline}</div>}
                {result.assignee && <div><strong>Assignee / Target:</strong> {result.assignee}</div>}

                {result.followUpDraft && (
                  <>
                    <h3 style={{ marginBottom: 6 }}>Suggested Follow-up Draft</h3>
                    <pre style={{ whiteSpace: "pre-wrap", padding: 10, borderRadius: 6, border: "1px solid #eee", background: "white" }}>{result.followUpDraft}</pre>
                  </>
                )}

                {result.reasoning && <div style={{ marginTop: 8, color: "#666" }}><strong>Reasoning:</strong> {result.reasoning}</div>}

                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  <button onClick={saveFollowUpFromResult} style={btnPrimary}>Save follow-up</button>
                  <button onClick={() => {
                    const subj = "Follow up";
                    const body = result.followUpDraft ?? "Following up";
                    const mailto = encodeMailto(result.assignee ?? undefined, subj, body);
                    window.location.href = mailto;
                  }} style={smallBtn}>Open draft (mailto)</button>
                </div>
              </section>
            )}
          </div>

          <aside style={rightStyle}>
            <h3 style={{ marginTop: 0 }}>Follow-up Board</h3>

            {saved.length === 0 && <div style={{ color: "#666" }}>No saved follow-ups yet — analyze text and Save follow-up.</div>}

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
              {saved.map((fu) => {
                const dueText = fu.dueAt ? (isNaN(Date.parse(String(fu.dueAt))) ? String(fu.dueAt) : new Date(String(fu.dueAt)).toLocaleString()) : "No due date";
                return (
                  <div key={fu.id} style={{ border: "1px solid #f0f0f0", padding: 10, borderRadius: 8, background: fu.resolved ? "#f6fff6" : "white" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{fu.action ?? "Follow-up"}</div>
                      <div style={{ color: "#666", fontSize: 12 }}>{dueText}</div>
                    </div>

                    <div style={{ marginTop: 6, color: "#444", whiteSpace: "pre-wrap", fontSize: 13 }}>{fu.textSnippet}</div>

                    <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                      <button onClick={() => setSelected(fu)} style={smallBtn}>Open</button>

                      <button onClick={() => {
                        const subj = "Follow up";
                        const body = fu.draft ?? `Following up on ${fu.action ?? "our conversation"}.`;
                        const mailto = encodeMailto(fu.assignee ?? undefined, subj, body);
                        window.location.href = mailto;
                      }} style={{ ...smallBtn, background: "#111827", color: "#fff", border: "none" }}>
                        Send (mailto)
                      </button>

                      <button onClick={() => snoozeFollowUp(fu.id, 1)} style={smallBtn}>Snooze 1d</button>
                      <button onClick={() => snoozeFollowUp(fu.id, 3)} style={smallBtn}>Snooze 3d</button>
                      <button onClick={() => snoozeFollowUp(fu.id, 7)} style={smallBtn}>Snooze 7d</button>

                      <button onClick={() => markResolved(fu.id)} style={{ ...smallBtn, background: "#eaffea", border: "1px solid #3bbf3b" }}>Mark done</button>

                      <button onClick={() => deleteFollowUp(fu.id)} style={{ ...smallBtn, border: "1px solid #f0a", color: "#c00" }}>Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </section>

        {/* Detail panel */}
        {selected && (
          <div style={{ marginTop: 18, border: "1px solid #eee", borderRadius: 8, padding: 12, background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <strong>Follow-up details</strong>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setSelected(null)} style={smallBtn}>Close</button>
              </div>
            </div>

            <div style={{ marginTop: 8 }}>
              <div><strong>Created:</strong> {new Date(selected.createdAt).toLocaleString()}</div>
              <div><strong>Due:</strong> {selected.dueAt ?? "—"}</div>

              <h4 style={{ marginTop: 12 }}>Draft</h4>
              <pre style={{ whiteSpace: "pre-wrap", padding: 10, borderRadius: 6, border: "1px solid #eee", background: "white" }}>{selected.draft}</pre>

              <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                <button onClick={() => {
                  const mailto = encodeMailto(selected.assignee ?? undefined, "Follow up", selected.draft ?? "");
                  window.location.href = mailto;
                }} style={{ padding: "8px 10px", borderRadius: 8, background: "#111827", color: "white", border: "none" }}>Send (mailto)</button>

                <button onClick={() => markResolved(selected.id)} style={smallBtn}>Mark done</button>
                <button onClick={() => deleteFollowUp(selected.id)} style={{ ...smallBtn, border: "1px solid #f0a", color: "#c00" }}>Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
