// 数字と補足の書き方は、ここの関数だけで作る（手順10）。画面で直に書かない。
export const num = (n) => Math.round(n).toLocaleString('ja-JP');
// 大きい数：12,345 → 1.2万。3けたほど残す
const UNITS = [['京', 1e16], ['兆', 1e12], ['億', 1e8], ['万', 1e4]];
export function big(n, fixed = false) { n = Math.round(n); for (const [u, v] of UNITS) if (n >= v) { const x = n / v; const s = x >= 1000 ? Math.floor(x).toLocaleString('ja-JP') : x >= 100 ? String(Math.floor(x)) : (Math.floor(x * 10) / 10).toFixed(1); return (fixed ? s : s.replace(/\.0$/, '')) + u; } return n.toLocaleString('ja-JP'); }
export const mult = (x) => `×${x.toFixed(1)}`;
export const gain = (n) => `＋${num(n)}`;
export const steps = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
export function time(sec) { const s = Math.max(0, Math.floor(sec)); if (s < 60) return `${s}秒`; const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); if (h) return `${h}時間${m}分`; return `${m}分${String(s % 60).padStart(2, '0')}秒`; }
