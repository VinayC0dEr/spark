import { useRef, useState } from "react";
import Tagged from "./Tagged";

const T = 90;
const LABEL = { doing: "Do it", discarded: "Discard", someday: "Someday" };

export default function Sort({ ideas, update }) {
  const queue = ideas
    .filter((i) => (i.status || "inbox") === "inbox" && !i.done)
    .sort((a, b) => a.createdAt - b.createdAt);
  const card = queue[0];
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [last, setLast] = useState(null);
  const start = useRef(null);

  const verdict = (x, y) => {
    if (y < -T && Math.abs(y) > Math.abs(x)) return "someday";
    if (x > T) return "doing";
    if (x < -T) return "discarded";
    return null;
  };
  const v = verdict(pos.x, pos.y);

  const decide = (status) => {
    if (!card) return;
    update(card.id, status === "doing" ? { status, plantedAt: Date.now() } : { status });
    setLast(card.id);
    setPos({ x: 0, y: 0 });
  };
  const undo = () => {
    if (!last) return;
    update(last, { status: "inbox" });
    setLast(null);
  };

  const down = (e) => {
    start.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (start.current) setPos({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  };
  const up = () => {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    if (v) decide(v);
    else setPos({ x: 0, y: 0 });
  };

  return (
    <section>
      <p className="hint">
        {queue.length} to sort. Swipe right to do it, left to discard, up for someday.
      </p>
      {card ? (
        <div className="stack">
          {queue[1] && <div className="card behind" />}
          <div
            className="card"
            style={{
              transform: `translate(${pos.x}px, ${pos.y}px) rotate(${pos.x / 18}deg)`,
              transition: dragging ? "none" : "transform 0.2s",
            }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          >
            {v && <span className={"stamp " + v}>{LABEL[v]}</span>}
            <p><Tagged text={card.text} /></p>
          </div>
        </div>
      ) : (
        <div className="empty">Inbox is clear. New ideas show up here to sort.</div>
      )}
      <div className="sortbtns">
        <button onClick={() => decide("discarded")} disabled={!card}>Discard</button>
        <button onClick={() => decide("someday")} disabled={!card}>Someday</button>
        <button className="save" onClick={() => decide("doing")} disabled={!card}>Do it</button>
      </div>
      <p><button className="tab" onClick={undo} disabled={!last}>Undo last</button></p>
    </section>
  );
}
