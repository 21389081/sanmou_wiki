// PROTOTYPE — frozen source data, no battle_info database access.
import { readFileSync, writeFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '');
const rows = [];
let row = [], field = '', quoted = false;
for (let i = 0; i < text.length; i++) {
  const c = text[i];
  if (c === '"') { if (quoted && text[i + 1] === '"') { field += '"'; i++; } else quoted = !quoted; }
  else if (c === ',' && !quoted) { row.push(field); field = ''; }
  else if ((c === '\n' || c === '\r') && !quoted) { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); if (row.some(Boolean)) rows.push(row); row = []; field = ''; }
  else field += c;
}
if (field || row.length) { row.push(field); rows.push(row); }
const headers = rows.shift();
const seasons = new Map();
for (const cells of rows) {
  const r = Object.fromEntries(headers.map((h, i) => [h, cells[i]]));
  if (!seasons.has(r.season)) seasons.set(r.season, { season: r.season, battles: 0, lineups: new Map() });
  const season = seasons.get(r.season);
  season.battles++;
  for (const side of ['attacker', 'defender']) {
    const heroes = [1, 2, 3].map(n => ({
      id: r[side + '_hero_' + n + '_id'],
      name: r[side + '_hero_' + n + '_name'],
      tactics: [1, 2, 3].map(t => r[side + '_hero_' + n + '_tactic_' + t]),
    })).sort((a, b) => Number(a.id) - Number(b.id));
    const formation = r[side + '_formation'];
    const key = JSON.stringify([heroes.map(h => h.id), formation]);
    if (!season.lineups.has(key)) season.lineups.set(key, { id: key, heroes, formation, appearances: 0, wins: 0, losses: 0, variants: new Map() });
    const lineup = season.lineups.get(key);
    // Compare each hero's complete tactic combination, ignoring tactic slot order.
    // Keep ownership: moving a tactic to a different hero creates a different variant.
    const variantKey = JSON.stringify(heroes.map(h => [h.id, [...h.tactics].sort()]));
    if (!lineup.variants.has(variantKey)) lineup.variants.set(variantKey, { id: variantKey, heroes, appearances: 0, wins: 0, losses: 0 });
    for (const item of [lineup, lineup.variants.get(variantKey)]) {
      item.appearances++;
      if (r.winner === side) item.wins++;
      else if (r.winner !== 'draw') item.losses++;
    }
  }
}
const data = [...seasons.values()].sort((a, b) => Number(b.season.slice(1)) - Number(a.season.slice(1))).map(s => ({
  ...s,
  lineups: [...s.lineups.values()].sort((a, b) => b.appearances - a.appearances).map(l => ({
    ...l, variants: [...l.variants.values()].sort((a, b) => b.appearances - a.appearances),
  })),
}));
writeFileSync(new URL('./prototype-data.json', import.meta.url), JSON.stringify(data));
console.log(data.map(s => ({season: s.season, battles: s.battles, lineups: s.lineups.length, visible: s.lineups.filter(l => l.appearances >= 10).length})));

