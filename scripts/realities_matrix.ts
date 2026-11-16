/** Generates the Plan 19 evidence matrix from its register and evidence map. */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface RealityRow {
  readonly id: string;
  readonly reality: string;
  readonly fidelity: string;
  readonly challenges: string;
  readonly specification: string;
}

export interface RealityEvidence {
  readonly status: 'partial' | 'provisional' | 'catalog-only' | 'unimplemented';
  readonly state: string;
  readonly mechanic: string;
  readonly observationTool: string;
  readonly costTime: string;
  readonly event: string;
  readonly outcomeMetric: string;
  readonly test: string;
  readonly calibration: string;
}

const REGISTER_PATH = resolve(
  import.meta.dir,
  '../plans/19-farming-realities-register.md',
);
const MATRIX_PATH = resolve(import.meta.dir, '../plans/19-realities-matrix.md');
const EVIDENCE_PATH = resolve(
  import.meta.dir,
  '../plans/19-reality-evidence.json',
);
const MAPPING_GAP = 'Not mapped';
const EVIDENCE_FIELDS = [
  'state',
  'mechanic',
  'observationTool',
  'costTime',
  'event',
  'outcomeMetric',
  'test',
  'calibration',
] as const;
const EVIDENCE_STATUSES = [
  'partial',
  'provisional',
  'catalog-only',
  'unimplemented',
] as const;

/** Is evidence status. */
function isEvidenceStatus(value: unknown): value is RealityEvidence['status'] {
  return (
    typeof value === 'string' &&
    (EVIDENCE_STATUSES as readonly string[]).includes(value)
  );
}

/** Require evidence string. */
function requireEvidenceString(
  record: Record<string, unknown>,
  id: string,
  field: (typeof EVIDENCE_FIELDS)[number],
): string {
  const value = record[field];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(
      `Reality evidence for ${id} has a missing or blank ${field} cell`,
    );
  }
  return value;
}

/** Is deferred or excluded. */
function isDeferredOrExcluded(specification: string): boolean {
  return !/[✔＋]/u.test(specification) && /[◇✖]/u.test(specification);
}

/** Parse reality register. */
export function parseRealityRegister(markdown: string): RealityRow[] {
  const start = markdown.indexOf('## 2. Register by Domain');
  const end = markdown.indexOf('## 3. Cross-Cutting Realities', start);
  if (start < 0 || end < 0) {
    throw new Error('Plan 19 register section boundaries were not found');
  }

  const rows: RealityRow[] = [];
  const seenIds = new Set<string>();
  const lineOffset = markdown.slice(0, start).split(/\r?\n/).length - 1;
  const lines = markdown.slice(start, end).split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    if (!/^\|\s*[A-Y]\d+\s*\|/.test(line)) {
      continue;
    }

    const cells = line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());
    if (cells.length !== 5 || cells.some((cell) => cell.length === 0)) {
      throw new Error(
        `Plan 19 line ${lineOffset + index + 1} has an empty or malformed reality row`,
      );
    }

    const [id, reality, fidelity, challenges, specification] = cells;
    if (
      id === undefined ||
      reality === undefined ||
      fidelity === undefined ||
      challenges === undefined ||
      specification === undefined
    ) {
      throw new Error(
        `Plan 19 line ${lineOffset + index + 1} is missing a reality cell`,
      );
    }
    if (seenIds.has(id)) {
      throw new Error(`Plan 19 contains duplicate reality ID ${id}`);
    }
    seenIds.add(id);
    rows.push({ id, reality, fidelity, challenges, specification });
  }

  if (rows.length === 0) {
    throw new Error('Plan 19 contains no reality rows');
  }
  return rows;
}

/** Validates evidence mappings against known reality IDs and required cells. */
export function parseRealityEvidence(
  json: string,
  rows: readonly RealityRow[],
): ReadonlyMap<string, RealityEvidence> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    throw new Error('Reality evidence file is not valid JSON', {
      cause: error,
    });
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Reality evidence file must contain an object keyed by ID');
  }

  const knownIds = new Set(rows.map((row) => row.id));
  const evidence = new Map<string, RealityEvidence>();
  for (const [id, value] of Object.entries(parsed)) {
    if (!knownIds.has(id)) {
      throw new Error(`Reality evidence contains unknown ID ${id}`);
    }
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new Error(`Reality evidence for ${id} must be an object`);
    }
    const record = value as Record<string, unknown>;
    if (!isEvidenceStatus(record['status'])) {
      throw new Error(`Reality evidence for ${id} has an invalid status`);
    }
    evidence.set(id, {
      status: record['status'],
      state: requireEvidenceString(record, id, 'state'),
      mechanic: requireEvidenceString(record, id, 'mechanic'),
      observationTool: requireEvidenceString(record, id, 'observationTool'),
      costTime: requireEvidenceString(record, id, 'costTime'),
      event: requireEvidenceString(record, id, 'event'),
      outcomeMetric: requireEvidenceString(record, id, 'outcomeMetric'),
      test: requireEvidenceString(record, id, 'test'),
      calibration: requireEvidenceString(record, id, 'calibration'),
    });
  }
  return evidence;
}

/** Render realities matrix. */
export function renderRealitiesMatrix(
  rows: readonly RealityRow[],
  evidence: ReadonlyMap<string, RealityEvidence> = new Map(),
): string {
  const deferredOrExcludedCount = rows.filter((row) =>
    isDeferredOrExcluded(row.specification),
  ).length;
  const eligibleRows = rows.filter(
    (row) => !isDeferredOrExcluded(row.specification),
  );
  const pendingCount = eligibleRows.filter(
    (row) => !evidence.has(row.id),
  ).length;
  const mappedCount = eligibleRows.length - pendingCount;
  const lines = [
    '# Generated Farming Realities Matrix',
    '',
    '> Generated from Plan 19 by `bun run realities:matrix`. Do not edit by hand.',
    '> Evidence mappings identify current code/test evidence and explicit gaps; they do not mean a requirement is accepted, calibrated, or complete.',
    '',
    `Register entries: ${rows.length}. Evidence mappings linked: ${mappedCount}. Evidence mappings pending: ${pendingCount}. Deferred or excluded: ${deferredOrExcludedCount}.`,
    '',
    '| ID | Reality | Fidelity | Challenges | Plan 19 specification | State | Mechanic | Observation/tool | Cost/time | Event | Outcome/metric | Test | Calibration | Audit status |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const row of rows) {
    const deferredOrExcluded = isDeferredOrExcluded(row.specification);
    const mapping = evidence.get(row.id);
    const evidenceCell = deferredOrExcluded
      ? 'Not required for current canonical gate'
      : MAPPING_GAP;
    const auditStatus = deferredOrExcluded
      ? 'Deferred/excluded in Plan 19'
      : mapping === undefined
        ? 'Evidence mapping pending'
        : `${mapping.status}; acceptance open`;
    const cells = [
      row.id,
      row.reality,
      row.fidelity,
      row.challenges,
      row.specification,
      mapping?.state ?? evidenceCell,
      mapping?.mechanic ?? evidenceCell,
      mapping?.observationTool ?? evidenceCell,
      mapping?.costTime ?? evidenceCell,
      mapping?.event ?? evidenceCell,
      mapping?.outcomeMetric ?? evidenceCell,
      mapping?.test ?? evidenceCell,
      mapping?.calibration ?? evidenceCell,
      auditStatus,
    ];
    lines.push(`| ${cells.map(escapeCell).join(' | ')} |`);
  }

  return `${lines.join('\n')}\n`;
}

/** Escape cell. */
function escapeCell(value: string): string {
  return value.replace(/\|/g, '&#124;').replace(/\r?\n/g, ' ').trim();
}

/** Main. */
function main(): void {
  const args = Bun.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    throw new Error('Usage: bun run realities:matrix [--check]');
  }

  const rows = parseRealityRegister(readFileSync(REGISTER_PATH, 'utf8'));
  const evidence = parseRealityEvidence(
    readFileSync(EVIDENCE_PATH, 'utf8'),
    rows,
  );
  const generated = renderRealitiesMatrix(rows, evidence);
  if (args[0] === '--check') {
    let committed: string;
    try {
      committed = readFileSync(MATRIX_PATH, 'utf8');
    } catch (error) {
      if (
        !(error instanceof Error) ||
        !('code' in error) ||
        error.code !== 'ENOENT'
      ) {
        throw error;
      }
      throw new Error(
        'Generated realities matrix is missing; run `bun run realities:matrix`',
      );
    }
    if (committed !== generated) {
      throw new Error(
        'Generated realities matrix is stale; run `bun run realities:matrix`',
      );
    }
    console.log(`Realities matrix is current (${rows.length} entries).`);
    return;
  }

  writeFileSync(MATRIX_PATH, generated, 'utf8');
  console.log(`Wrote realities matrix (${rows.length} entries).`);
}

if (import.meta.main) {
  main();
}
