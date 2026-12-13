import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

type Verdict =
  | 'Supported'
  | 'Partially supported'
  | 'Not supported'
  | 'Needs core work'
  | 'Unknown';

type Status = 'supported' | 'in-progress' | 'open' | 'triage' | 'core-deferred';

interface LedgerEntry {
  readonly path: string;
  readonly prompt: string;
  readonly domain: string;
  readonly verdict: Verdict;
  status: Status;
  note?: string;
}

interface Ledger {
  readonly generatedAt: string;
  readonly entries: LedgerEntry[];
  readonly summary: Record<string, number>;
}

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));
const reportsRoot = join(repoRoot, 'gameplay_ux_reports');

function verdictOf(text: string): Verdict {
  const match = /##\s*Verdict\s*\n+([^\n]+)/.exec(text);
  const raw = (match?.[1] ?? '').trim().replace(/\*\*/g, '');
  if (raw.startsWith('Needs core work')) return 'Needs core work';
  if (raw.startsWith('Not supported')) return 'Not supported';
  if (raw.startsWith('Partially supported')) return 'Partially supported';
  if (raw.startsWith('Supported')) return 'Supported';
  return 'Unknown';
}

function defaultStatus(verdict: Verdict): Status {
  if (verdict === 'Supported') return 'supported';
  if (verdict === 'Needs core work') return 'core-deferred';
  if (verdict === 'Not supported') return 'triage';
  return 'open';
}

function domainOf(relativePath: string): string {
  const [folder, name = ''] = relativePath.split('/');
  if (folder === 'sales-prompts') return 'sales';
  return name.split('-')[0] ?? 'other';
}

async function walk(directory: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'walkthroughs') continue;
      out.push(...(await walk(full)));
    } else if (
      entry.name.endsWith('.md') &&
      entry.name !== 'README.md' &&
      entry.name !== 'TEMPLATE.md' &&
      entry.name !== 'LEDGER.md' &&
      entry.name !== 'core-backlog.md'
    ) {
      out.push(full);
    }
  }
  return out;
}

async function priorLedger(): Promise<Map<string, LedgerEntry>> {
  try {
    const parsed = JSON.parse(
      await readFile(join(reportsRoot, 'LEDGER.json'), 'utf8'),
    ) as Ledger;
    return new Map(parsed.entries.map((entry) => [entry.path, entry]));
  } catch {
    return new Map();
  }
}

const prior = await priorLedger();
const entries: LedgerEntry[] = [];
for (const path of (await walk(reportsRoot)).sort()) {
  const relativePath = relative(reportsRoot, path).replaceAll('\\', '/');
  const text = await readFile(path, 'utf8');
  const verdict = verdictOf(text);
  const previous = prior.get(relativePath);
  const keepPrevious =
    previous !== undefined && previous.verdict === verdict && previous.status;
  entries.push({
    path: relativePath,
    prompt: `gameplay_ux_prompts/${relativePath}`,
    domain: domainOf(relativePath),
    verdict,
    status: keepPrevious ? previous.status : defaultStatus(verdict),
    ...(keepPrevious && previous.note !== undefined
      ? { note: previous.note }
      : {}),
  });
}

const summary: Record<string, number> = {};
for (const entry of entries) {
  summary[entry.verdict] = (summary[entry.verdict] ?? 0) + 1;
  summary[`status:${entry.status}`] =
    (summary[`status:${entry.status}`] ?? 0) + 1;
}

const ledger: Ledger = {
  generatedAt: new Date().toISOString(),
  entries,
  summary,
};
await writeFile(
  join(reportsRoot, 'LEDGER.json'),
  `${JSON.stringify(ledger, null, 2)}\n`,
);

const domains = [...new Set(entries.map((entry) => entry.domain))].sort();
const lines = [
  '# Gameplay UX support ledger',
  '',
  `${entries.length} reports tracked. Statuses are preserved across runs unless the verdict changes.`,
  '',
  '## Summary',
  '',
  ...Object.entries(summary)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `- ${key}: ${value}`),
  '',
  '## By domain',
  '',
  '| Domain | Reports | Supported | In progress | Open | Triage | Core-deferred |',
  '|---|---|---|---|---|---|---|',
  ...domains.map((domain) => {
    const rows = entries.filter((entry) => entry.domain === domain);
    const count = (status: Status) =>
      rows.filter((entry) => entry.status === status).length;
    return `| ${domain} | ${rows.length} | ${count('supported')} | ${count('in-progress')} | ${count('open')} | ${count('triage')} | ${count('core-deferred')} |`;
  }),
  '',
  '## Non-open entries',
  '',
  '| Report | Verdict | Status |',
  '|---|---|---|',
  ...entries
    .filter((entry) => entry.status !== 'open')
    .map(
      (entry) =>
        `| ${entry.path} | ${entry.verdict} | ${entry.status}${entry.note === undefined ? '' : ` - ${entry.note}`} |`,
    ),
  '',
];
await writeFile(join(reportsRoot, 'LEDGER.md'), lines.join('\n'));
process.stdout.write(
  `wrote LEDGER.md and LEDGER.json for ${entries.length} reports\n`,
);
