// @lat: [[validity-evidence#Validity evidence#Coverage and methodology#Coverage registers and calibration bands]]
/** Parses findings-and-fixes audit documents into a disposition ledger by family. */
import { compareCodeUnits } from '../core/canonical.ts';

/** The four dispositions a finding id can be resolved into. */
const FINDING_STATUSES = [
  'fix',
  'product-decision',
  'already-fixed',
  'open',
] as const;

/** Disposition assigned to a parsed finding id. */
export type FindingStatus = (typeof FINDING_STATUSES)[number];

/** One findings-and-fixes document with its audit family and scenario. */
export interface FindingDocument {
  readonly family: string;
  readonly scenario: string;
  readonly markdown: string;
}

/** A single finding id together with its resolved disposition. */
export interface FindingEntry {
  readonly id: string;
  readonly family: string;
  readonly scenario: string;
  readonly status: FindingStatus;
}

/** Per-family counts of finding dispositions. */
export interface FamilyCoverage {
  readonly family: string;
  readonly fix: number;
  readonly productDecision: number;
  readonly alreadyFixed: number;
  readonly open: number;
  readonly total: number;
}

/** Parsed findings grouped by family with overall totals. */
export interface FindingCoverageLedger {
  readonly entries: readonly FindingEntry[];
  readonly families: readonly FamilyCoverage[];
  readonly totals: FamilyCoverage;
}

const ID_TOKEN = /[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*/;
const HEADING_ANCHOR = /^#{2,6}\s+([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)\b/;
const ROW_ANCHOR = /^\|\s*([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)\s*\|/;
const BULLET_ANCHOR = /^\s*-\s+\*\*([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*)\b/;
const RESOLVED =
  /\b(?:FIXED|RESOLVED|CLOSED|NOW-FIXED|already[- ]fixed|no longer reproduces|source-resolved|partially resolved)\b/i;
const DECISION =
  /\b(?:product decision|documentation correction|specification divergence|by design|no fix(?: needed| required)?|non-finding|working as intended|accept(?:ed)? as intended)\b/i;
const FIX =
  /\b(?:fix|fixes|proposed|recommended|exact fix|fix order|regressions?)\b/i;

/** True when a token looks like a finding id rather than a plain heading word. */
function isFindingId(token: string): boolean {
  return ID_TOKEN.test(token) && /\d/.test(token);
}

/** Extracts the finding id anchored at a heading, table row, or bullet line. */
function anchorId(
  line: string,
): { readonly id: string; readonly heading: boolean } | undefined {
  const heading = HEADING_ANCHOR.exec(line);
  if (heading?.[1] !== undefined && isFindingId(heading[1])) {
    return { id: heading[1], heading: true };
  }
  const row = ROW_ANCHOR.exec(line);
  if (row?.[1] !== undefined && isFindingId(row[1])) {
    return { id: row[1], heading: false };
  }
  const bullet = BULLET_ANCHOR.exec(line);
  if (bullet?.[1] !== undefined && isFindingId(bullet[1])) {
    return { id: bullet[1], heading: false };
  }
  return undefined;
}

/** Resolves one finding's context into a single disposition. */
function classifyFinding(text: string): FindingStatus {
  if (RESOLVED.test(text)) return 'already-fixed';
  if (DECISION.test(text)) return 'product-decision';
  if (FIX.test(text)) return 'fix';
  return 'open';
}

/** Parses one findings-and-fixes document into deduplicated finding entries. */
function parseFindingEntries(
  markdown: string,
  family: string,
  scenario: string,
): FindingEntry[] {
  const lines = markdown.split(/\r?\n/);
  const contexts = new Map<string, string[]>();
  lines.forEach((line, index) => {
    const anchor = anchorId(line);
    if (anchor === undefined) return;
    const context = contexts.get(anchor.id) ?? [];
    context.push(line);
    if (anchor.heading) {
      for (
        let cursor = index + 1;
        cursor < lines.length && !/^#{1,6}\s/.test(lines[cursor] ?? '');
        cursor += 1
      ) {
        context.push(lines[cursor] ?? '');
      }
    }
    contexts.set(anchor.id, context);
  });
  return [...contexts.entries()]
    .sort(([left], [right]) => compareCodeUnits(left, right))
    .map(([id, context]) => ({
      id,
      family,
      scenario,
      status: classifyFinding(context.join('\n')),
    }));
}

function emptyFamily(family: string): FamilyCoverage {
  return {
    family,
    fix: 0,
    productDecision: 0,
    alreadyFixed: 0,
    open: 0,
    total: 0,
  };
}

function increment(
  coverage: FamilyCoverage,
  status: FindingStatus,
): FamilyCoverage {
  const next = { ...coverage, total: coverage.total + 1 };
  if (status === 'product-decision') next.productDecision += 1;
  else if (status === 'already-fixed') next.alreadyFixed += 1;
  else if (status === 'fix') next.fix += 1;
  else next.open += 1;
  return next;
}

/** Aggregates parsed findings into per-family counts and overall totals. */
export function buildFindingCoverageLedger(
  documents: readonly FindingDocument[],
): FindingCoverageLedger {
  const entries = documents
    .flatMap((document) =>
      parseFindingEntries(
        document.markdown,
        document.family,
        document.scenario,
      ),
    )
    .sort(
      (left, right) =>
        compareCodeUnits(left.family, right.family) ||
        compareCodeUnits(left.scenario, right.scenario) ||
        compareCodeUnits(left.id, right.id),
    );
  const byFamily = new Map<string, FamilyCoverage>();
  let totals = emptyFamily('TOTAL');
  for (const entry of entries) {
    byFamily.set(
      entry.family,
      increment(
        byFamily.get(entry.family) ?? emptyFamily(entry.family),
        entry.status,
      ),
    );
    totals = increment(totals, entry.status);
  }
  const families = [...byFamily.entries()]
    .sort(([left], [right]) => compareCodeUnits(left, right))
    .map(([, coverage]) => coverage);
  return { entries, families, totals };
}

/** Renders the ledger as a compact family-by-disposition table. */
export function formatFindingCoverageReport(
  ledger: FindingCoverageLedger,
): string {
  const header = [
    'family',
    'fix',
    'product-decision',
    'already-fixed',
    'open',
    'total',
  ];
  const rows = [
    header,
    ...ledger.families.map((coverage) => [
      coverage.family,
      String(coverage.fix),
      String(coverage.productDecision),
      String(coverage.alreadyFixed),
      String(coverage.open),
      String(coverage.total),
    ]),
    [
      ledger.totals.family,
      String(ledger.totals.fix),
      String(ledger.totals.productDecision),
      String(ledger.totals.alreadyFixed),
      String(ledger.totals.open),
      String(ledger.totals.total),
    ],
  ];
  const widths = header.map((label, column) =>
    Math.max(label.length, ...rows.map((row) => row[column]?.length ?? 0)),
  );
  const render = (row: readonly string[]): string =>
    row
      .map((cell, column) =>
        column === 0
          ? cell.padEnd(widths[column] ?? 0)
          : (cell ?? '').padStart(widths[column] ?? 0),
      )
      .join('  ');
  return [
    'Finding coverage by family',
    render(rows[0] ?? header),
    ...rows.slice(1).map((row) => render(row)),
  ].join('\n');
}
