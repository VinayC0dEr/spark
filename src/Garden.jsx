import { useState } from "react";
import Tagged from "./Tagged";

const DAY = 864e5;
const idleDays = (i) => (Date.now() - (i.wateredAt || i.plantedAt || i.createdAt)) / DAY;

function stage(i) {
  if (i.done) return { e: "🌸", l: "In bloom" };
  const d = idleDays(i);
  if (d >= 8) return { e: "🥀", l: "Withered. Water it to revive." };
  if (d >= 4) return { e: "🍂", l: "Wilting. Needs water." };
  const w = i.water || 0;
  if (w >= 5) return { e: "🌳", l: "Fully grown" };
  if (w >= 3) return { e: "🪴", l: "Growing well" };
  if (w >= 1) return { e: "🌿", l: "Sprouting" };
  return { e: "🌱", l: "Just planted" };
}

function Plant({ idea, update }) {
  const [note, setNote] = useState("");
  const s = stage(idea);
  const lastNote = (idea.log || []).filter((x) => x.note).slice(-1)[0];
  const water = () => {
    update(idea.id, {
      water: (idea.water || 0) + 1,
      wateredAt: Date.now(),
      log: [...(idea.log || []).slice(-9), { t: Date.now(), note: note.trim() }],
    });
    setNote("");
  };
  return (
    <div className={"idea plant" + (idea.done ? " bloom" : "")}>
      <div className="emoji" aria-hidden="true">{s.e}</div>
      <div className="pbody">
        <p className="t"><Tagged text={idea.text} /></p>
        <div className="hint">{s.l}{lastNote ? ` Last step: ${lastNote.note}` : ""}</div>
        {!idea.done && (
          <div className="water">
            <input
              value={note}
              placeholder="What did you do? (optional)"
              aria-label="Step you took"
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && water()}
            />
            <button className="save small" onClick={water}>Water</button>
            <button onClick={() => update(idea.id, { done: true, bloomedAt: Date.now() })}>Bloom</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Garden({ ideas, update, goSort }) {
  const planted = ideas.filter((i) => i.status === "doing");
  const growing = planted.filter((i) => !i.done).sort((a, b) => idleDays(b) - idleDays(a));
  const bloomed = planted.filter((i) => i.done);
  if (!planted.length)
    return (
      <div className="empty">
        Your garden is empty. Swipe right on an idea in Sort to plant it.
        <p><button onClick={goSort}>Go to Sort</button></p>
      </div>
    );
  return (
    <section>
      <p className="hint">{growing.length} growing · {bloomed.length} bloomed. Thirstiest plants come first.</p>
      {[...growing, ...bloomed].map((i) => <Plant key={i.id} idea={i} update={update} />)}
    </section>
  );
}
