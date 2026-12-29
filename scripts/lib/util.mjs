// Shared helpers for the 510 Society sync and build scripts.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { dirname } from 'node:path';

export const TZ = 'America/Los_Angeles';

export const exists = (p) => access(p).then(() => true, () => false);
export const readJSON = async (p, fallback) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return fallback; } };
export const writeJSON = async (p, data) => { await mkdir(dirname(p), { recursive: true }); await writeFile(p, JSON.stringify(data, null, 2) + '\n'); };
export const writeText = async (p, text) => { await mkdir(dirname(p), { recursive: true }); await writeFile(p, text); };

// Escape text for HTML element content and attribute values.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

// "Pilates & Prosecco" + 2027-01-09 -> "pilates-and-prosecco-january-2027"
export const slugify = (s) => String(s || '')
  .normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/&/g, ' and ').replace(/\+/g, ' and ')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-');

export const editionSlug = (title, start) => {
  const d = new Date(start);
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: 'numeric' }).formatToParts(d);
  const m = Number(parts.find((p) => p.type === 'month').value), y = parts.find((p) => p.type === 'year').value;
  return `${slugify(title)}-${MONTHS[m - 1]}-${y}`;
};

const f = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, ...o }).format(new Date(d));
export const fmt = f;
export const ymd = (d) => f(d, { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/(\d+)\/(\d+)\/(\d+)/, '$3-$1-$2');
export const longDate = (d) => f(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export const shortDate = (d) => f(d, { weekday: 'short', month: 'short', day: 'numeric' });
export const monthDay = (d) => f(d, { month: 'short', day: 'numeric' });
export const time = (d) => f(d, { hour: 'numeric', minute: '2-digit' }).replace(':00', '');
export const timeRange = (a, b) => {
  if (!b) return time(a) + ' PT';
  const sameDay = ymd(a) === ymd(b);
  return sameDay ? `${time(a)} to ${time(b)} PT` : `${shortDate(a)}, ${time(a)} to ${shortDate(b)}, ${time(b)} PT`;
};
export const dateRange = (a, b) => {
  if (!b || ymd(a) === ymd(b)) return longDate(a);
  const sameYear = f(a, { year: 'numeric' }) === f(b, { year: 'numeric' });
  return `${f(a, { weekday: 'long', month: 'long', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) })} to ${longDate(b)}`;
};
export const isoLocal = (d) => new Date(d).toISOString();

// 2999 cents -> "$29.99", 4000 -> "$40"
export const money = (cents) => {
  if (cents == null) return '';
  const n = Number(cents) / 100;
  return '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(2));
};

// Plain text with line breaks -> paragraphs and simple lists. Strips markdown and links but keeps the words.
export const textToHtml = (txt) => {
  if (!txt) return '';
  const clean = stripEmoji(decodeEntities(String(txt))).replace(/^[\s—–\-_=~*·•]{3,}$/gm, '').replace(/\s*[—–]\s*/g, ', ').replace(/\r/g, '').replace(/\\([&*_#>`])/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#>]+/g, '');
  const blocks = clean.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const out = [];
  let list = [];
  const flush = () => { if (list.length) { out.push('<ul>' + list.map((li) => `<li>${esc(li)}</li>`).join('') + '</ul>'); list = []; } };
  for (const b of blocks) {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.every((l) => /^[-•·]\s+/.test(l))) { lines.forEach((l) => list.push(l.replace(/^[-•·]\s+/, ''))); continue; }
    flush();
    if (lines.length === 1 && lines[0] === lines[0].toUpperCase() && lines[0].length < 40 && /[A-Z]/.test(lines[0])) { out.push(`<h3>${esc(lines[0].charAt(0) + lines[0].slice(1).toLowerCase())}</h3>`); continue; }
    out.push(`<p>${lines.map(esc).join('<br>')}</p>`);
  }
  flush();
  return out.join('\n');
};

export const decodeEntities = (s) => String(s || '').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
export const stripEmoji = (s) => String(s || '')
  .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu, '')
  .replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/gm, '');
export const titleCase = (s = '') => (s === s.toUpperCase() && /[A-Z]/.test(s) ? s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bAnd\b/g, 'and') : s).replace(/\s+/g, ' ').trim();
