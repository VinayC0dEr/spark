import { useEffect, useMemo, useRef, useState } from "react";
import { useIdeas } from "./useIdeas";
import Sort from "./Sort";
import Garden from "./Garden";

const dkey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const fmt = (t) =>
  new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function Tagged({ text }) {
  return text
    .split(/(#[\w-]+)/g)
    .map((s, i) => (/^#[\w-]+$/.test(s) ? <span className="tag" key={i}>{s}</span> : s));
}

const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export default function App() {
  const { ideas, add, update, remove, restore } = useIdeas();
  const [text, setText] = useState("");
  const [view, setView] = useState("active");
  const [tag, setTag] = useState(null);
  const [dayId, setDayId] = useState(null);
  const [saved, setSaved] = useState(false);
  const [screen, setScreen] = useState("ideas");
  const [msg, setMsg] = useState("");
  const boxRef = useRef(null);
  const fileRef = useRef(null);

  const pool = useMemo(() => ideas.filter((i) => !i.done && i.status !== "discarded"), [ideas]);
  const inbox = ideas.filter((i) => (i.status || "inbox") === "inbox" && !i.done).length;
  const allTags = useMemo(() => [...new Set(ideas.flatMap((i) => i.tags))].sort(), [ideas]);
  const activeTag = allTags.includes(tag) ? tag : null;

  const streak = useMemo(() => {
    const days = new Set(ideas.map((i) => dkey(i.createdAt)));
    let n = 0;
    let t = Date.now();
    if (!days.has(dkey(t))) t -= 864e5;
    while (days.has(dkey(t))) {
      n++;
      t -= 864e5;
    }
    return n;
  }, [ideas]);

  // Idea to revisit: favors ideas shown least recently.
  const pickNext = () => {
    if (!pool.length) return setDayId(null);
    const others = pool.filter((i) => i.id !== dayId).sort((a, b) => a.shown - b.shown);
    const top = (others.length ? others : pool).slice(0, 3);
    const pick = top[Math.floor(Math.random() * top.length)];
    setDayId(pick.id);
    update(pick.id, { shown: Date.now() });
  };

  useEffect(() => {
    if (!pool.length) {
      if (dayId) setDayId(null);
    } else if (!pool.some((i) => i.id === dayId)) {
      pickNext();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, dayId]);

  const dayIdea = ideas.find((i) => i.id === dayId);

  const save = () => {
    const t = text.trim();
    if (!t) return;
    add(t);
    setText("");
    boxRef.current?.focus();
    setSaved(true);
    setTimeout(() => setSaved(false), 900);
  };

  const rows = ideas
    .filter((i) => i.status !== "discarded")
    .filter((i) => (view === "done" ? i.done : view === "pinned" ? i.pinned && !i.done : !i.done))
    .filter((i) => !activeTag || i.tags.includes(activeTag))
    .sort((a, b) => b.pinned - a.pinned || b.createdAt - a.createdAt);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(ideas, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `spark-backup-${dkey(Date.now())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error("bad");
      restore(data);
      setMsg("Restored.");
    } catch {
      setMsg("That file isn’t a valid backup.");
    }
    e.target.value = "";
  };

  const speak = () => {
    try {
      const r = new SR();
      r.lang = navigator.language || "en-IN";
      r.onresult = (e) => setText((v) => (v ? v + " " : "") + e.results[0][0].transcript);
      r.start();
    } catch {}
  };

  return (
    <main>
      <header>
        <h1>Spark</h1>
        <div className="streak">
          <b>{streak}</b>-day streak · <b>{ideas.length}</b> saved
        </div>
      </header>

      <div className="tabs nav">
        {[["ideas", "Ideas"], ["sort", `Sort${inbox ? " (" + inbox + ")" : ""}`], ["garden", "Garden"]].map(([k, l]) => (
          <button key={k} className={"tab" + (screen === k ? " on" : "")} onClick={() => setScreen(k)}>{l}</button>
        ))}
      </div>

      {screen === "sort" && <Sort ideas={ideas} update={update} />}
      {screen === "garden" && <Garden ideas={ideas} update={update} goSort={() => setScreen("sort")} />}

      {screen === "ideas" && (<>
      <div className="cap">
        <textarea
          ref={boxRef}
          autoFocus
          value={text}
          placeholder="What’s the idea? Add #tags if you like."
          aria-label="New idea"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              save();
            }
          }}
        />
        <div className="row">
          <span className="hint">Enter saves. Shift+Enter adds a line.</span>
          <span>
            {SR && (
              <button onClick={speak} aria-label="Speak an idea">🎤</button>
            )}{" "}
            <button className={"save" + (saved ? " ok" : "")} onClick={save}>
              {saved ? "Saved ✓" : "Save idea"}
            </button>
          </span>
        </div>
      </div>

      {dayIdea && (
        <section className="day">
          <h2>Idea to revisit</h2>
          <p><Tagged text={dayIdea.text} /></p>
          <button onClick={pickNext}>Show another</button>{" "}
          <button onClick={() => update(dayIdea.id, { done: true })}>Mark done</button>
        </section>
      )}

      <div className="tabs">
        {[["active", "Active"], ["pinned", "Pinned"], ["done", "Done"]].map(([k, l]) => (
          <button key={k} className={"tab" + (view === k ? " on" : "")} onClick={() => setView(k)}>
            {l}
          </button>
        ))}
      </div>

      {allTags.length > 0 && (
        <div className="chips">
          {allTags.map((t) => (
            <button
              key={t}
              className={"chip" + (activeTag === t ? " on" : "")}
              onClick={() => setTag(activeTag === t ? null : t)}
            >
              #{t}
            </button>
          ))}
        </div>
      )}

      <div>
        {rows.length === 0 && (
          <div className="empty">
            {ideas.length ? "Nothing here yet." : "No ideas yet. Type the first one above and press Save."}
          </div>
        )}
        {rows.map((i) => (
          <div key={i.id} className={"idea" + (i.done ? " done" : "")}>
            <p className="t"><Tagged text={i.text} /></p>
            <div className="meta">
              <span>{fmt(i.createdAt)}</span>
              <span className="acts">
                <button aria-label="Pin idea" onClick={() => update(i.id, { pinned: !i.pinned })}>
                  {i.pinned ? "📌 Unpin" : "📌"}
                </button>
                <button aria-label="Toggle done" onClick={() => update(i.id, { done: !i.done })}>
                  {i.done ? "Undo" : "✓ Done"}
                </button>
                <button
                  aria-label="Delete idea"
                  onClick={() => window.confirm("Delete this idea?") && remove(i.id)}
                >
                  ✕
                </button>
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="bk">
        <button onClick={exportJson}>Download backup</button>{" "}
        <button onClick={() => fileRef.current?.click()}>Restore from file</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={importJson} />{" "}
        <span className="hint">{msg}</span>
      </div>
      </>)}
    </main>
  );
}
