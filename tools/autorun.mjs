// Použití: npm run auto -- [počet cyklů]   (výchozí 3, Ctrl+C ukončí)
// Každý cyklus je nová relace `claude -p`, tedy s čistým kontextem (jako po /clear).
// Skončí dřív, když cyklus selže, nic necommitne nebo nechá rozdělanou práci.
import { spawnSync, execSync } from 'node:child_process';

const cycles = Number(process.argv[2] || 3);
const git = (cmd) => execSync(`git ${cmd}`, { encoding: 'utf8' }).trim();

const PROMPT = `Udělej jeden cyklus práce na hře podle CLAUDE.md, bez otázek na uživatele.
Vyber největší nedostatek z PROGRESS.md (Známé slabiny), zapiš cíl do CYCLES.md, oprav ho,
spusť "npm run shots -- N" (N = další číslo kola), zkontroluj prehled.jpg a chyby v report.json,
zapiš kolo do PROGRESS.md a výsledek do CYCLES.md, commitni (včetně shots/kolo-N) a pushni. Soubory upravuj nástrojem Edit.`;

// Povoleno jen to, co cyklus potřebuje; ostatní příkazy se bez dotazu zamítnou.
const ALLOWED = ['Bash(npm run shots:*)', 'Bash(git status:*)', 'Bash(git diff:*)', 'Bash(git log:*)',
  'Bash(git add:*)', 'Bash(git commit:*)', 'Bash(git push)'];

if (git('status --porcelain --untracked-files=no')) { console.error('Nejdřív commitni rozdělanou práci.'); process.exit(1); }

for (let i = 1; i <= cycles; i++) {
  console.log(`\n=== cyklus ${i}/${cycles} ===`);
  const before = git('rev-parse HEAD');
  // na Windows je claude soubor .cmd: jde jen přes shell, proto uvozovky kolem pravidel
  const run = spawnSync(['claude -p --permission-mode acceptEdits --no-chrome --strict-mcp-config --output-format json --allowedTools',
    ...ALLOWED.map((a) => `"${a}"`)].join(' '), { shell: true, input: PROMPT, encoding: 'utf8', maxBuffer: 1 << 26 });
  let out = {};
  try { out = JSON.parse(run.stdout); } catch { /* vypíše se níže */ }
  console.log(out.result ?? run.stdout ?? '', run.stderr ?? '', run.error?.message ?? '');
  if (out.usage) console.log('tokeny:', JSON.stringify({ vstup: out.usage.input_tokens, zCache: out.usage.cache_read_input_tokens, doCache: out.usage.cache_creation_input_tokens, vystup: out.usage.output_tokens }));
  if (run.status !== 0 || out.is_error) { console.error('Cyklus selhal, končím.'); break; }
  if (git('rev-parse HEAD') === before) { console.error('Cyklus nic necommitnul, končím.'); break; }
  if (git('status --porcelain --untracked-files=no')) { console.error('Zůstaly necommitnuté změny, končím.'); break; }
}
