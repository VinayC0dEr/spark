import { useEffect, useState } from "react";

const KEY = "spark.ideas.v1";

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
};

export function useIdeas() {
  const [ideas, setIdeas] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(ideas));
    } catch {}
  }, [ideas]);

  // Ask the browser not to clear our data when storage is low.
  useEffect(() => {
    navigator.storage?.persist?.();
  }, []);

  const add = (text) => {
    const tags = [...new Set((text.match(/#[\w-]+/g) || []).map((t) => t.slice(1).toLowerCase()))];
    const idea = {
      id: Date.now() + Math.random().toString(36).slice(2, 6),
      text,
      tags,
      createdAt: Date.now(),
      pinned: false,
      done: false,
      status: "inbox",
      water: 0,
      log: [],
      shown: 0,
    };
    setIdeas((list) => [...list, idea]);
  };

  const update = (id, patch) =>
    setIdeas((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const remove = (id) => setIdeas((list) => list.filter((i) => i.id !== id));

  const restore = (incoming) =>
    setIdeas((list) => {
      const have = new Set(list.map((i) => i.id));
      return [...list, ...incoming.filter((i) => i && i.id && i.text && !have.has(i.id))];
    });

  return { ideas, add, update, remove, restore };
}
