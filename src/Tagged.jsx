export default function Tagged({ text }) {
  return text
    .split(/(#[\w-]+)/g)
    .map((s, i) => (/^#[\w-]+$/.test(s) ? <span className="tag" key={i}>{s}</span> : s));
}
