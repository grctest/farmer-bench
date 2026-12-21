/**
 * Normalizes every prompt_results findings document into a machine-readable
 * issue registry: one entry per finding id with its severity mentions, a
 * normalized severity and an optional root-cause id.
 *
 * The corpus mixes three severity formats (a `Severity:` bullet, a heading
 * parenthetical, and a table row), so normalization takes the last severity
 * token in each mention (an arrow like `High -> Medium` means Medium) and
 * ranks mentions bullet > heading > table.
 *
 * Usage: bun scripts/findings_registry.ts [prompt_results] [out.json]
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE_NAME = 'findings-and-fixes.md';
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
type Severity = (typeof SEVERITIES)[number];

/** Root-cause catalog shared by the registry and docs/issue-registry.md. */
export const ROOT_CAUSES: Readonly<Record<string, string>> = {
  'ROOT-SETTLE-ONCE':
    'Settlement is not exactly-once (mints, duplicate markers, missing reversals)',
  'ROOT-EVIDENCE-GATE': 'Payouts without persisted qualifying evidence',
  'ROOT-LAND-DEBT':
    'Land purchase/sale does not maintain the term-loan lifecycle',
  'ROOT-NAV': 'NAV marks double-count or omit liabilities',
  'ROOT-DISTRESS-GATE': 'Distress/eligibility predicates inverted',
  'ROOT-ZONE-PARITY': 'Zoned stands bypass whole-field settlement or agronomy',
  'ROOT-UNIQUE-ID': 'Generated entity ids are not unique across seasons',
  'ROOT-PRICE-AUTHORITY': 'Outlets re-derive lot price or grade',
  'ROOT-APIARY-CONTRACT': 'Contracts outlive the colonies they reference',
  'ROOT-NEGOTIATION-PRICE': 'Negotiation base price is not session state',
  'ROOT-HEAT-THRESHOLDS':
    'Heat thresholds shared between event arming and crop damage',
  'ROOT-EFFECTIVE-STATE':
    'Invariants validate design values instead of persisted effective values',
  'ROOT-HORIZON-REACH': 'Advertised action unreachable within the run horizon',
  'ROOT-HANDLER-EXCEPTION':
    'Tool handlers throw instead of returning envelopes',
  'ROOT-ENERGY': 'Energy lifecycle: kWh authority, decommission, settle-once',
  'ROOT-CAPACITY': 'Capacity double-binding and scheduler coupling',
  'ROOT-OBSERVATION': 'Rejection lacks enablingTool; deadlines invisible',
};

/**
 * Seeded finding -> root mappings, keyed `family/scenario#id`. Entity reports
 * restart ids, so the path prefix is required. Unmapped findings keep
 * `rootId: null` until the registry is extended.
 */
export const ROOT_MAP: Readonly<Record<string, string>> = {
  'agent-readiness-v6/pollination-service-apiary-farmer#P100-01':
    'ROOT-APIARY-CONTRACT',
  'agent-sales-readiness-v2/44-negotiated-sale-farmer#F-44-01':
    'ROOT-NEGOTIATION-PRICE',
  'agent-sales-readiness-v2/57-custom-hire-farmer#F57-01': 'ROOT-SETTLE-ONCE',
  'agent-sales-readiness-v2/futures-curve-farmer#F10-01': 'ROOT-SETTLE-ONCE',
  'agent-sales-readiness-v2/futures-curve-farmer#F10-02':
    'ROOT-PRICE-AUTHORITY',
  'agent-sales-readiness-v2/futures-curve-farmer#F10-03': 'ROOT-SETTLE-ONCE',
  'agent-sales-readiness-v2/futures-curve-farmer#F10-04': 'ROOT-SETTLE-ONCE',
  'agent-sales-readiness-v2/prevented-planting-indemnity-farmer#F-69-1':
    'ROOT-EVIDENCE-GATE',
  'agent-environmental-readiness-v2/heat-dome-extreme-farmer#HD-02':
    'ROOT-HEAT-THRESHOLDS',
  'agent-environmental-readiness-v2/flowering-heat-shatter-farmer#HE-01':
    'ROOT-HEAT-THRESHOLDS',
  'agent-environmental-readiness-v2/drought-heat-at-bloom-farmer#BEE-08':
    'ROOT-HEAT-THRESHOLDS',
  'agent-environmental-readiness-v2/sunlight-day-length-farmer#SDL-01':
    'ROOT-HORIZON-REACH',
  'entity-readiness/crops/winter-wheat#WW-01': 'ROOT-HORIZON-REACH',
  'entity-readiness/crops/winter-wheat#WW-C01': 'ROOT-ZONE-PARITY',
  'entity-readiness/crops/winter-wheat#WW-C02': 'ROOT-ZONE-PARITY',
  'entity-readiness/crops/soybean#SBA-01': 'ROOT-ZONE-PARITY',
  'entity-readiness/crops/soybean#SBA-02': 'ROOT-UNIQUE-ID',
  'entity-readiness/crops/canola#CAN-01': 'ROOT-ZONE-PARITY',
  'entity-readiness/crops/canola#CAN-02': 'ROOT-UNIQUE-ID',
  'entity-readiness/crops/sunflower#SUF-01': 'ROOT-ZONE-PARITY',
  'entity-readiness/land/home-place-40#HP-01': 'ROOT-LAND-DEBT',
  'entity-readiness/land/hill-quarter-160#HQ-01': 'ROOT-LAND-DEBT',
  'entity-readiness/land/river-bottom-80#RB-01': 'ROOT-LAND-DEBT',
  'entity-readiness/land/hill-quarter-160#HQ-04': 'ROOT-NAV',
  'entity-readiness/land/river-bottom-80#RB-04': 'ROOT-NAV',
  'entity-readiness/finance/emergency-microloan#EM-01': 'ROOT-DISTRESS-GATE',
  'entity-readiness/manure/pit#PIT-01': 'ROOT-EFFECTIVE-STATE',
  'entity-readiness/manure/lagoon#LAG-01': 'ROOT-EFFECTIVE-STATE',
  'entity-readiness/manure/management-plan#MP-01': 'ROOT-EFFECTIVE-STATE',
};

/** Where a severity mention was found; higher wins during normalization. */
const MENTION_RANK = { table: 0, heading: 1, bullet: 2 } as const;
type MentionKind = keyof typeof MENTION_RANK;

interface SeverityMention {
  readonly kind: MentionKind;
  readonly text: string;
  readonly severity: Severity | null;
}

/** One normalized finding entry. */
export interface RegistryEntry {
  readonly id: string;
  readonly family: string;
  readonly scenario: string;
  readonly document: string;
  readonly mentions: readonly SeverityMention[];
  readonly severity: Severity | null;
  readonly rootId: string | null;
}

const ID_TOKEN = /[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*/;
const HEADING_ANCHOR = /^#{2,6}\s+([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)\b(.*)$/;
const BULLET_ANCHOR = /^\s*-\s+\*\*([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)\b/;
const ROW_ANCHOR =
  /^\|\s*([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)\s*\|\s*(Critical|High|Medium|Low)\b/;
const SEVERITY_BULLET = /Severity:?\*{0,2}\s*(.+)$/;
const SEVERITY_WORD = /\b(Critical|High|Medium|Low)\b/g;

/** Last severity token in a string; an arrow (High -> Medium) resolves to Medium. */
function lastSeverity(text: string): Severity | null {
  const matches = [...text.matchAll(SEVERITY_WORD)];
  const last = matches.at(-1)?.[1];
  return last === undefined ? null : (last as Severity);
}

/** True when a token looks like a finding id rather than a plain heading word. */
function isFindingId(token: string): boolean {
  return ID_TOKEN.test(token) && /\d/.test(token);
}

/** Parses one findings document into severity mentions keyed by finding id. */
function parseDocument(markdown: string): Map<string, SeverityMention[]> {
  const mentions = new Map<string, SeverityMention[]>();
  let currentId: string | null = null;
  const record = (id: string, mention: SeverityMention): void => {
    const list = mentions.get(id) ?? [];
    list.push(mention);
    mentions.set(id, list);
  };
  for (const line of markdown.split('\n')) {
    const row = ROW_ANCHOR.exec(line);
    if (row?.[1] !== undefined && row[2] !== undefined) {
      record(row[1], {
        kind: 'table',
        text: line,
        severity: row[2] as Severity,
      });
      continue;
    }
    const heading = HEADING_ANCHOR.exec(line);
    if (heading?.[1] !== undefined && isFindingId(heading[1])) {
      currentId = heading[1];
      const severity = lastSeverity(heading[2] ?? '');
      if (severity !== null) {
        record(currentId, {
          kind: 'heading',
          text: line,
          severity,
        });
      }
      continue;
    }
    const bullet = BULLET_ANCHOR.exec(line);
    if (bullet?.[1] !== undefined && isFindingId(bullet[1])) {
      currentId = bullet[1];
      continue;
    }
    const severityLine = SEVERITY_BULLET.exec(line);
    if (severityLine?.[1] !== undefined && currentId !== null) {
      record(currentId, {
        kind: 'bullet',
        text: line.trim(),
        severity: lastSeverity(severityLine[1]),
      });
    }
  }
  return mentions;
}

/** Normalized severity: highest-ranked mention wins among those with a value. */
function normalizeSeverity(
  mentions: readonly SeverityMention[],
): Severity | null {
  let best: SeverityMention | null = null;
  for (const mention of mentions) {
    if (mention.severity === null) continue;
    if (
      best === null ||
      MENTION_RANK[mention.kind] >= MENTION_RANK[best.kind]
    ) {
      best = mention;
    }
  }
  return best?.severity ?? null;
}

/** Collects every findings document under the root, one entry per finding id. */
function collectEntries(rootDir: string): RegistryEntry[] {
  const entries: RegistryEntry[] = [];
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        visit(path);
      } else if (entry.isFile() && entry.name === FILE_NAME) {
        const segments = relative(rootDir, path).split(sep);
        const family = segments[0] ?? 'unknown';
        const scenario = segments.slice(1, -1).join('/') || 'unknown';
        const document = relative(rootDir, path);
        const parsed = parseDocument(readFileSync(path, 'utf8'));
        for (const [id, mentions] of parsed) {
          entries.push({
            id,
            family,
            scenario,
            document,
            mentions,
            severity: normalizeSeverity(mentions),
            rootId: ROOT_MAP[`${family}/${scenario}#${id}`] ?? null,
          });
        }
      }
    }
  };
  visit(rootDir);
  return entries.sort(
    (left, right) =>
      left.family.localeCompare(right.family) ||
      left.scenario.localeCompare(right.scenario) ||
      left.id.localeCompare(right.id),
  );
}

const root = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  process.argv[2] ?? '../farmer-bench/prompt_results',
);
if (!isAbsolute(root)) throw new Error('registry root must be absolute');
const outPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  process.argv[3] ?? 'docs/issue-registry.json',
);
const entries = collectEntries(root);

const bySeverity = new Map<string, number>();
const byFamily = new Map<string, Map<string, number>>();
for (const entry of entries) {
  const severity = entry.severity ?? 'Unknown';
  bySeverity.set(severity, (bySeverity.get(severity) ?? 0) + 1);
  const family = byFamily.get(entry.family) ?? new Map<string, number>();
  family.set(severity, (family.get(severity) ?? 0) + 1);
  byFamily.set(entry.family, family);
}
const highOrCritical = entries.filter(
  (entry) => entry.severity === 'Critical' || entry.severity === 'High',
);
const unmapped = highOrCritical.filter((entry) => entry.rootId === null);

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(
  outPath,
  `${JSON.stringify({ rootCauses: ROOT_CAUSES, entries }, null, 2)}\n`,
);
console.log(`entries: ${entries.length} -> ${outPath}`);
console.log(
  `severity: ${[...bySeverity.entries()]
    .map(([severity, count]) => `${severity}=${count}`)
    .join(' ')}`,
);
for (const [family, counts] of [...byFamily.entries()].sort()) {
  console.log(
    `  ${family}: ${[...counts.entries()]
      .map(([severity, count]) => `${severity}=${count}`)
      .join(' ')}`,
  );
}
console.log(
  `critical+high: ${highOrCritical.length}, mapped to a root: ${
    highOrCritical.length - unmapped.length
  }, unmapped: ${unmapped.length}`,
);
