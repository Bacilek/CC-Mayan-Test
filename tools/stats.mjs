// Přepočítá tabulku v STATS.md z lokálních logů Claude Code (do repa jdou jen součty).
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const dir = join(homedir(), '.claude', 'projects', process.cwd().replace(/[^a-zA-Z0-9]/g, '-'));
const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.jsonl'));
const lines = files.flatMap((f) => readFileSync(join(dir, f), 'utf8').trim().split('\n').map((l) => JSON.parse(l)))
  .filter((l) => l.timestamp)
  .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

const turns = [];
const seen = new Map(); // jedna odpověď API má v logu víc řádků
let tools = 0;
for (const l of lines) {
  const isPrompt = l.type === 'user' && !l.isSidechain && !l.isMeta && l.origin?.kind === 'human';
  if (isPrompt) turns.push({ start: Date.parse(l.timestamp), end: Date.parse(l.timestamp), ids: new Set(), tools: 0 });
  const t = turns.at(-1);
  if (!t || (l.type !== 'assistant' && l.type !== 'user')) continue;
  t.end = Date.parse(l.timestamp);
  if (l.type !== 'assistant' || !l.message.usage) continue;
  seen.set(l.message.id, l.message.usage);
  t.ids.add(l.message.id);
  for (const c of l.message.content) if (c.type === 'tool_use') { t.tools++; tools++; }
}

const sum = (ids, key) => [...ids].reduce((a, id) => a + (seen.get(id)[key] || 0), 0);
const f = (n) => n.toLocaleString('cs-CZ');
const row = (name, ids, minutes, toolCount) =>
  `| ${name} | ${minutes.toFixed(1)} | ${ids.size} | ${toolCount} | ${f(sum(ids, 'input_tokens'))} | ${f(sum(ids, 'cache_creation_input_tokens'))} | ${f(sum(ids, 'cache_read_input_tokens'))} | ${f(sum(ids, 'output_tokens'))} |`;

const table = [
  '| Zadání | Čas práce (min) | Kola agenta (volání modelu) | Volání nástrojů | Vstup | Zápis do cache | Čtení z cache | Výstup |',
  '|---|---|---|---|---|---|---|---|',
  ...turns.map((t, i) => row(i + 1, t.ids, (t.end - t.start) / 60000, t.tools)),
  row('**celkem**', new Set(seen.keys()), turns.reduce((a, t) => a + (t.end - t.start), 0) / 60000, tools),
].join('\n');

const file = 'STATS.md', begin = '<!-- auto:start -->', end = '<!-- auto:end -->';
const doc = existsSync(file) ? readFileSync(file, 'utf8') : `# Statistika\n\n${begin}\n${end}\n`;
writeFileSync(file, doc.slice(0, doc.indexOf(begin) + begin.length) + `\n${table}\n\nAktualizováno ${new Date().toISOString().slice(0, 16)} UTC.\n` + doc.slice(doc.indexOf(end)));
console.log(table);
