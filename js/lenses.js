import { fmt } from './dom.js';

// A "mode" recolours the map. value() returns a number (or null = no data); t() maps it to 0..1 for the colour ramp.
export function buildModes(stats) {
  const [Y0, Y1] = stats.years;
  const maxOf = (f) => Math.max(1, ...Object.entries(stats.states).filter(([k]) => k !== 'central').map(([, s]) => f(s) ?? 0));
  const modes = [
    { id: 'count', group: 'Overview', icon: '📚', label: 'Laws on record', hue: 28, desc: 'How many Acts each state or UT has on India Code.', value: (s) => s.count, fmt: (n) => `${fmt(n)} laws`, scale: 'sqrt' },
    { id: 'density', group: 'Overview', icon: '👥', label: 'Laws per million people', hue: 200, desc: 'Laws on record divided by population (Census 2011). Small places with long histories rank high.', value: (s) => s.perMillion, fmt: (n) => `${fmt(n)} laws per million people`, scale: 'sqrt' },
    { id: 'fresh', group: 'Overview', icon: '🆕', label: 'Newest law', hue: 150, desc: 'The year of the most recent Act on record. Greener means more recent lawmaking.', value: (s) => s.newest?.y ?? null, fmt: (y) => `latest Act from ${y}`, scale: 'recent' },
    { id: 'time', group: 'Overview', icon: '⏳', label: 'Time machine', hue: 262, desc: 'Press play and watch laws accumulate, 1790 to today. Only laws still listed on India Code are counted.', value: null, fmt: (n) => `${fmt(n)} laws by then`, scale: 'sqrt', time: true },
    ...stats.topics.map((t) => ({ id: `t:${t.id}`, group: 'By topic', icon: t.icon, label: t.label, hue: t.hue, desc: `${t.desc}. Counted by keywords in Act titles.`, topic: t.id,
      value: (s) => s.byTopic[t.id], fmt: (n) => `${fmt(n)} ${t.label.toLowerCase()} laws`, scale: 'sqrt' })),
  ];
  for (const m of modes) {
    m.max = m.time ? maxOf((s) => s.count) : m.scale === 'recent' ? Y1 : maxOf(m.value);
    m.min = m.scale === 'recent' ? 1950 : 0;
  }
  return modes;
}

export const ramp = (hue, t) => `hsl(${hue} ${Math.round(38 + 32 * t)}% ${Math.round(94 - 62 * t)}%)`;
export function tOf(mode, v) {
  if (v == null) return null;
  const x = Math.max(0, Math.min(1, (v - mode.min) / ((mode.max - mode.min) || 1)));
  return mode.scale === 'sqrt' ? Math.sqrt(x) : x;
}
export function ranking(stats, mode, year) {
  return Object.entries(stats.states).filter(([k]) => k !== 'central')
    .map(([slug, s]) => ({ slug, name: s.name, v: valueOf(stats, mode, slug, year) })).filter((r) => r.v != null && r.v > 0)
    .sort((a, b) => b.v - a.v || a.name.localeCompare(b.name));
}
export function valueOf(stats, mode, slug, year) {
  const s = stats.states[slug];
  return mode.time ? s.cum[Math.min(s.cum.length - 1, Math.max(0, year - stats.years[0]))] : mode.value(s);
}
