import { useState } from 'react';
import type {
  DomainCoverageView,
  EntityRecordView,
  LedgerDeskView,
  LenderDeskView,
} from '@/api/types.ts';
import { EvidenceDrawer } from '@/components/common/evidence-drawer';
import { MetricGauge, RiskBadge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  asRecord,
  formatMoney,
  formatQuantity,
  summaryOf,
} from '@/game/format.ts';
import {
  type AdvisoryRow,
  acknowledgeFinding,
  advisoryRows,
  collateralRows,
  dedupeWarnings,
  type FindingRecord,
  futuresMarks,
  herdConservation,
  insuranceAph,
  latestProbeAttempts,
  markFindingReported,
  navResidual,
  PROBE_FAMILIES,
  type ProbeAttempt,
  type ProbeFamilyDefinition,
  type ProbeFinding,
  type ProbeLock,
  type ProbeStatus,
  probeFindings,
  probeStatus,
  readFindingRecords,
} from '@/game/integrity-plan.ts';
import { appendJournal, explainCode, readJournal } from '@/game/language.ts';
import {
  type MentionSource,
  recordMentions,
  relatedRecords,
} from '@/game/office-links';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { LensLibrary } from './lens-library';

// @lat: [[web-client#Web client#Components#Integrity desk]]
type Scalar = string | number | boolean;
type Entry = { readonly label: string; readonly value: Scalar };
type Chain = readonly [label: string, kind: RegExp, links: readonly RegExp[]];
const CHAINS: readonly Chain[] = [
  [
    'Storage → sale grade',
    /lot|bin|structure|receipt|grading/i,
    [/lot|bin|structure/i, /receipt|grading/i],
  ],
  [
    'Collateral → solvency',
    /loan|credit|collateral|lien/i,
    [/loan|credit/i, /collateral|lien/i],
  ],
  [
    'Futures margin → solvency',
    /position|option|margin|contract/i,
    [/position|option|contract/i, /margin/i],
  ],
  [
    'Insurance evidence → indemnity',
    /policy|claim|indemnity|evidence/i,
    [/policy|claim/i, /indemnity|evidence/i],
  ],
  [
    'Manure digester → power & nutrient',
    /manure|digester|energy|power|nutrient/i,
    [/manure|digester/i, /energy|power|nutrient/i],
  ],
];
const QUICK =
  /verify|audit|evidence|settle|margin|collateral|insurance|storage|digester/i;
const MUTED = 'text-muted-foreground';
const HEADING = `mb-1 text-[11px] font-medium uppercase tracking-wide ${MUTED}`;
const CHIP =
  'rounded-full border px-2 py-0.5 text-[11px] hover:bg-muted aria-pressed:bg-muted';
const tok = (record: { kind: string; id: string }) =>
  `${record.kind}:${record.id}`;
const txt = (record: EntityRecordView) => `${record.kind} ${record.id}`;
/**
 * An engine id in player words. The raw id is never the leading label; callers
 * that still need it for support put it after the words, muted.
 */
function plainId(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[_.:/-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}
/** Downloads rows as a tab-separated file; the existing report only copied text. */
function downloadTable(
  name: string,
  rows: readonly (readonly (string | number)[])[],
): void {
  if (typeof document === 'undefined' || rows.length === 0) return;
  const text = rows
    .map((row) =>
      row.map((cell) => String(cell).replace(/[\t\n]+/g, ' ')).join('\t'),
    )
    .join('\n');
  const blob = new Blob([text], { type: 'text/tab-separated-values' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.tsv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
function ExportButton({
  label,
  rows,
}: {
  label: string;
  rows: readonly (readonly (string | number)[])[];
}) {
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={rows.length <= 1}
      onClick={() => downloadTable(label, rows)}
    >
      Export
    </Button>
  );
}
function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  const basis = /estimat|project|forecast|advisory/i.test(key)
    ? 'estimated'
    : 'measured';
  const honest = /cents$/i.test(key)
    ? formatMoney(value, basis)
    : /pct|percent/i.test(key)
      ? formatQuantity(value, '%', basis)
      : formatQuantity(value, undefined, basis);
  return honest.basis === 'estimated' ? `${honest.text} (est.)` : honest.text;
}
function FieldList({
  entries,
  heading,
}: {
  entries: readonly Entry[];
  heading?: string;
}) {
  if (entries.length === 0) return null;
  return (
    <div>
      {heading === undefined ? null : <h4 className={HEADING}>{heading}</h4>}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        {entries.map((entry) => (
          <div key={entry.label} className="contents">
            <dt className={MUTED}>{titleCase(entry.label)}</dt>
            <dd className="text-right tabular-nums">
              {formatValue(entry.label, entry.value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
function ChipList({
  records,
  selected,
  onSelect,
}: {
  records: readonly EntityRecordView[];
  selected: string;
  onSelect: (record: EntityRecordView) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {records.map((record) => (
        <button
          key={tok(record)}
          type="button"
          aria-pressed={selected === tok(record)}
          title={record.label ?? record.detail}
          onClick={() => onSelect(record)}
          className={CHIP}
        >
          {record.label ?? plainId(record.kind)}
          <span className="ml-1 text-[10px] text-muted-foreground">
            {plainId(record.id)}
          </span>
        </button>
      ))}
    </div>
  );
}
const prefillFor = (
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> => {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const ids = [`${base}_id`, `${base}Id`, 'loan_id', 'policy_id', 'lot_id'];
  const key = action.propertyKeys.find((entry) => ids.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
};
function ChainCard({
  chain: [label, , links],
  records,
  needle,
  selected,
  onSelect,
}: {
  chain: Chain;
  records: readonly EntityRecordView[];
  needle: string;
  selected: string;
  onSelect: (record: EntityRecordView) => void;
}) {
  const kinds = new Set(records.map((record) => record.kind)).size;
  const missing = links.filter(
    (match) => !records.some((record) => match.test(txt(record))),
  );
  const status =
    kinds >= 2
      ? 'Links present'
      : records.length === 0
        ? 'Links absent'
        : 'Partial links';
  const chips = records
    .filter(
      (record) =>
        needle === '' ||
        `${record.kind} ${record.id} ${record.label ?? ''}`
          .toLowerCase()
          .includes(needle),
    )
    .slice(0, 5);
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h3 className="text-sm font-medium">{label}</h3>
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary">{records.length} linked</Badge>
          <Badge variant="outline">kinds: {kinds}</Badge>
          <Badge variant={kinds >= 2 ? 'secondary' : 'outline'}>{status}</Badge>
        </div>
        <Badge
          variant="outline"
          className={missing.length === 0 ? MUTED : 'text-warning'}
        >
          {missing.length === 0
            ? 'All expected link kinds present.'
            : `Missing: ${missing.map((match) => match.source).join(', ')}`}
        </Badge>
        {chips.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>No matching records.</p>
        ) : (
          <ChipList records={chips} selected={selected} onSelect={onSelect} />
        )}
      </CardContent>
    </Card>
  );
}
/**
 * Per-tool guard summary from the dispatcher's own counters: identical-failure
 * pips, lock state and the phase a lock clears in. Nothing is inferred.
 */
function GuardSummary({ guards }: { guards: DeskProps['context']['guards'] }) {
  if (guards === undefined || guards.locks.length === 0) return null;
  return (
    <Card size="sm">
      <CardContent className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Guard state</h3>
          <Badge variant="outline">
            {guards.locks.filter((lock) => lock.locked).length} locked
          </Badge>
        </div>
        <ul className="space-y-1 text-xs">
          {guards.locks.map((lock) => (
            <li key={lock.tool} className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium">{plainId(lock.tool)}</span>
              <span className={`text-[10px] ${MUTED}`}>{lock.tool}</span>
              <span
                role="img"
                className="flex items-center gap-0.5"
                aria-label={`${lock.failures} identical failure${lock.failures === 1 ? '' : 's'}`}
              >
                {Array.from(
                  { length: Math.min(lock.failures, 5) },
                  (_, index) => (
                    <span
                      key={index}
                      aria-hidden="true"
                      className="inline-block size-1.5 rounded-full bg-warning"
                    />
                  ),
                )}
                <span className="tabular-nums text-muted-foreground">
                  ×{lock.failures}
                </span>
              </span>
              {lock.locked ? <Badge variant="destructive">locked</Badge> : null}
              <span className={MUTED}>clears {lock.clearingPhase}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/**
 * Boundary verdicts: the engine throws on the first invariant violation and
 * publishes no per-boundary pass rows, so each mutation gate says exactly that
 * instead of borrowing a pass colour. Domain invariant verdicts, when the turn
 * context publishes them, are listed per domain with their own pass/fail.
 */
function BoundaryCard({
  verdicts,
  uniquenessChecks,
}: {
  verdicts?: readonly {
    readonly domain: string;
    readonly ok: boolean;
    readonly error?: string;
  }[];
  uniquenessChecks?: readonly {
    readonly collection: string;
    readonly count: number;
    readonly unique: boolean;
    readonly duplicates?: readonly string[];
  }[];
}) {
  const [pickedDomain, setPickedDomain] = useState<string>('');
  const failedDomains = verdicts?.filter((verdict) => !verdict.ok) ?? [];
  const picked = verdicts?.find((verdict) => verdict.domain === pickedDomain);
  const uniqueCount =
    uniquenessChecks?.filter((check) => check.unique).length ?? 0;
  const rows = [
    {
      label: 'Tool commit',
      owner: 'Dispatcher',
      reason:
        'the dispatcher rejects an invalid call but publishes no per-boundary verdict row',
    },
    {
      label: 'Night tick',
      owner: 'Night settlement invariants',
      reason:
        'the engine throws on the first invariant violation and publishes no pass list',
    },
    {
      label: 'Reload',
      owner: 'Snapshot loader',
      reason:
        'a snapshot read validates the saved state but records no verdict',
    },
  ] as const;
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Boundary verdicts</h3>
          <span className={`text-[10px] uppercase tracking-wide ${MUTED}`}>
            mutation gate
          </span>
          {verdicts === undefined ? (
            <Badge variant="outline">no verdict published</Badge>
          ) : (
            <Badge
              variant={failedDomains.length === 0 ? 'secondary' : 'destructive'}
            >
              {verdicts.length - failedDomains.length} / {verdicts.length}{' '}
              domains pass
            </Badge>
          )}
        </div>
        <table className="w-full text-xs">
          <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
            Three mutation boundaries; each verdict is what the engine
            publishes, never a borrowed pass
          </caption>
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="py-1 font-medium">
                Boundary
              </th>
              <th scope="col" className="py-1 font-medium">
                Verdict
              </th>
              <th scope="col" className="py-1 font-medium">
                Owner
              </th>
              <th scope="col" className="py-1 font-medium">
                Last checked
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.label}
                className="border-t border-border/50 align-top"
              >
                <th scope="row" className="py-1 text-left font-normal">
                  {row.label}
                </th>
                <td className="py-1">
                  <Badge variant="outline">Not published</Badge>
                </td>
                <td className="py-1">{row.owner}</td>
                <td className="py-1 text-muted-foreground">Not published</td>
              </tr>
            ))}
            {rows.map((row) => (
              <tr key={`${row.label}-why`}>
                <td colSpan={4} className="pb-1">
                  <details>
                    <summary className="cursor-pointer text-[11px] text-muted-foreground">
                      Why {row.label} has no verdict
                    </summary>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.reason}. The owner is the {row.owner.toLowerCase()};
                      it publishes no pass row this tick.
                    </p>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {verdicts === undefined ? null : (
          <div className="space-y-1">
            <h4 className="text-xs font-medium">Domain invariant verdicts</h4>
            <table className="w-full text-xs">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Per-domain invariant checks evaluated against the current state
                (stateInvariantVerdicts); a failing domain names its error.
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Domain
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Verdict
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Error
                  </th>
                </tr>
              </thead>
              <tbody>
                {verdicts.map((verdict) => (
                  <tr
                    key={verdict.domain}
                    className="border-t border-border/50 align-top"
                  >
                    <th scope="row" className="py-1 text-left font-normal">
                      {titleCase(verdict.domain)}
                    </th>
                    <td className="py-1">
                      <Badge variant={verdict.ok ? 'secondary' : 'destructive'}>
                        {verdict.ok ? 'pass' : 'fail'}
                      </Badge>
                    </td>
                    <td className="py-1 text-muted-foreground">
                      {verdict.error ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {verdicts === undefined ? null : (
          <div className="space-y-1">
            <label className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-medium">Boundary picker</span>
              <select
                aria-label="Pick a boundary domain"
                value={pickedDomain}
                onChange={(event) => setPickedDomain(event.target.value)}
                className="rounded border bg-background px-1.5 py-0.5 text-xs"
              >
                <option value="">Choose a domain…</option>
                {verdicts.map((verdict) => (
                  <option key={verdict.domain} value={verdict.domain}>
                    {verdict.domain}
                  </option>
                ))}
              </select>
            </label>
            {picked === undefined ? null : (
              <p className="text-xs text-muted-foreground">
                Caller chain: assertStateInvariants →{' '}
                <span className="font-medium">{picked.domain}</span> ·{' '}
                {picked.ok
                  ? 'pass'
                  : `fail${picked.error === undefined ? '' : `: ${picked.error}`}`}
              </p>
            )}
          </div>
        )}
        {uniquenessChecks === undefined ? null : (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="text-xs font-medium">Collection uniqueness</h4>
              <Badge
                variant={
                  uniqueCount === uniquenessChecks.length
                    ? 'secondary'
                    : 'destructive'
                }
              >
                {uniqueCount} of {uniquenessChecks.length} collections unique
              </Badge>
            </div>
            <ul className="space-y-0.5 text-[11px]">
              {uniquenessChecks
                .filter((check) => !check.unique)
                .map((check) => (
                  <li key={check.collection} className="text-destructive">
                    {check.collection}: duplicate{' '}
                    {(check.duplicates ?? []).join(', ')}
                  </li>
                ))}
            </ul>
            <p className="text-[11px] text-muted-foreground">
              Every identity collection the invariant sweep checks is listed;
              counts and duplicates come from the engine.
            </p>
          </div>
        )}
        <p className={`text-xs ${MUTED}`}>
          Advisory boundaries (the link chains above) are presence only and are
          never shown as a pass. The invalid-order probe is not available: no
          server-side dry run submits an intentionally invalid order without
          changing state.
        </p>
      </CardContent>
    </Card>
  );
}

/**
 * Enterprise coverage: one row per real enterprise from the server's capability
 * report, each cell a published engine state or an explicit not-published word.
 * The opportunity list below is the engine's own ranked slice.
 */
function DomainCoverageCard({
  coverage,
  opportunities,
  opportunityCandidates,
  opportunityCatalog,
}: {
  readonly coverage: DomainCoverageView | undefined;
  readonly opportunities: DeskProps['context']['opportunities'];
  readonly opportunityCandidates: number | undefined;
  readonly opportunityCatalog: number | undefined;
}) {
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Enterprise coverage</h3>
          {coverage === undefined ? null : (
            <Badge variant="outline">{coverage.activeCount} active</Badge>
          )}
        </div>
        {coverage === undefined ? (
          <p className={`text-sm ${MUTED}`}>
            Not published - this observation carries no domain capability slice.
          </p>
        ) : (
          <>
            <table className="w-full text-xs">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Coverage comes from the engine, never from the act of activating
                an enterprise
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Enterprise
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Active
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    State
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Tools
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Levers
                  </th>
                </tr>
              </thead>
              <tbody>
                {coverage.rows.map((row) => (
                  <tr key={row.domain} className="border-t border-border/50">
                    <th scope="row" className="py-1 text-left font-normal">
                      {titleCase(row.domain)}
                    </th>
                    <td className="py-1">{row.active ? 'yes' : 'no'}</td>
                    <td className="py-1">
                      {row.state === 'present' ? (
                        'present'
                      ) : row.state === 'missing' ? (
                        <span className="text-warning">missing</span>
                      ) : (
                        'not active'
                      )}
                      <span className={`ml-1 ${MUTED}`}>{row.note}</span>
                    </td>
                    <td className="py-1 text-right tabular-nums">
                      {row.tools === 0 ? 'none' : row.tools}
                      {row.toolsTotal !== undefined &&
                      row.toolsTotal > row.tools
                        ? ` / ${row.toolsTotal}`
                        : ''}
                    </td>
                    <td className="py-1 text-right tabular-nums">
                      {row.opportunities === 0 ? 'none' : row.opportunities}
                      {row.opportunitiesTotal !== undefined &&
                      row.opportunitiesTotal > row.opportunities
                        ? ` / ${row.opportunitiesTotal}`
                        : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`text-[11px] ${MUTED}`}>
              Tools are counted from {coverage.toolsBasis}; a shared tool serves
              an enterprise without carrying its tag.{' '}
              {coverage.unpublished
                .map((entry) => `${titleCase(entry.field)}: ${entry.reason}.`)
                .join(' ')}
            </p>
          </>
        )}
        <div>
          <h4 className={HEADING}>Chances to profit</h4>
          {opportunities === undefined || opportunities.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              The engine published no opportunity for this farm yet.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {opportunities.map((entry) => (
                <li key={entry.id} className="rounded border px-2 py-1">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-medium">{entry.label}</span>
                    <Badge variant="outline">{plainId(entry.tool)}</Badge>
                    <span className={`text-[10px] ${MUTED}`}>{entry.tool}</span>
                    <span className={`ml-auto ${MUTED}`}>#{entry.rank}</span>
                  </div>
                  <p className={MUTED}>
                    Needs {entry.requires}
                    {entry.enablingTool === undefined
                      ? ''
                      : ` · try ${plainId(entry.enablingTool)}`}{' '}
                    · {entry.available ? 'available now' : 'not available'}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className={`mt-1 text-[10px] ${MUTED}`}>
            {opportunityCandidates === undefined ||
            opportunityCatalog === undefined
              ? 'The engine totals are not published.'
              : `${opportunityCandidates} of ${opportunityCatalog} levers available; the engine ranks newly active enterprises first.`}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/** Money tab ledger: trial balance, newest postings and the cash bridge. */
function LedgerCard({
  ledger,
  nonZero,
  cashDifference,
}: {
  ledger: LedgerDeskView | undefined;
  nonZero: readonly LedgerDeskView['trialBalance'][number][];
  cashDifference: number | undefined;
}) {
  // Debit/credit sides follow the account type; the engine publishes one signed
  // balance per account, so the split is labelled as derived.
  const debitTotal = nonZero
    .filter((row) => row.type === 'asset' || row.type === 'expense')
    .reduce((sum, row) => sum + row.balanceCents, 0);
  const creditTotal = nonZero
    .filter(
      (row) =>
        row.type === 'liability' ||
        row.type === 'equity' ||
        row.type === 'income',
    )
    .reduce((sum, row) => sum + row.balanceCents, 0);
  const difference = debitTotal - creditTotal;
  // Postings are the engine's own ledger rows: counting the entry lines per
  // account shows a repeat charge without re-deriving the amount.
  const postingsByAccount = (() => {
    const counts = new Map<string, number>();
    for (const posting of ledger?.postings ?? []) {
      for (const entry of posting.entries) {
        counts.set(entry.accountId, (counts.get(entry.accountId) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort(
      (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
    );
  })();
  const trialRows = [
    ['Account', 'Type', 'Balance (USD)'],
    ...nonZero.map((row) => [
      plainId(row.accountId),
      row.type,
      row.balanceCents / 100,
    ]),
    ['Total debits', 'asset + expense', debitTotal / 100],
    ['Total credits', 'liability + equity + income', creditTotal / 100],
    ['Difference', 'debits - credits', difference / 100],
  ];
  const postingRows = [
    ['Memo', 'Day', 'Phase', 'Account', 'Direction', 'Amount (USD)'],
    ...(ledger?.postings.flatMap((posting) =>
      posting.entries.map((entry) => [
        posting.memo,
        posting.day,
        posting.phase,
        plainId(entry.accountId),
        entry.direction,
        entry.amountCents / 100,
      ]),
    ) ?? []),
  ];
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Ledger &amp; trial balance</h3>
          {ledger === undefined ? null : (
            <Badge variant={ledger.closed ? 'outline' : 'secondary'}>
              {ledger.closed
                ? `closed${ledger.closedAtTick === undefined ? '' : ` at tick ${ledger.closedAtTick}`}`
                : 'open period'}
            </Badge>
          )}
          <div className="ml-auto flex gap-1">
            <ExportButton label="Trial balance" rows={trialRows} />
            <ExportButton label="Ledger postings" rows={postingRows} />
          </div>
        </div>
        {ledger === undefined ? (
          <p className={`text-sm ${MUTED}`}>
            Not published - this observation carries no ledger slice.
          </p>
        ) : (
          <>
            <div className="rounded border px-2 py-1 text-xs">
              <p className="flex flex-wrap items-baseline gap-2">
                <span className={MUTED}>Cash on hand</span>
                <span className="tabular-nums">
                  {money(ledger.cashOnHandCents)}
                </span>
                <span className={MUTED}>ledger cash</span>
                <span className="tabular-nums">
                  {money(ledger.cashAccountCents)}
                </span>
                <Badge
                  variant={cashDifference === 0 ? 'secondary' : 'destructive'}
                >
                  {cashDifference === 0
                    ? 'reconciled'
                    : `difference ${money(cashDifference ?? 0)}`}
                </Badge>
              </p>
              <p className={`mt-1 ${MUTED}`}>
                A difference is shown, never adjusted: cash on hand and the cash
                account disagree.
              </p>
              {typeof ledger.asOfDay === 'number' ? (
                <p className={`mt-0.5 ${MUTED}`}>
                  Checked at day {ledger.asOfDay}
                  {typeof ledger.asOfTick === 'number'
                    ? `, tick ${ledger.asOfTick}`
                    : ''}
                  .
                </p>
              ) : null}
            </div>
            <table className="w-full text-xs tabular-nums">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Trial balance ({nonZero.length} accounts with a balance)
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Account
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Type
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {nonZero.map((row) => (
                  <tr key={row.accountId} className="border-t border-border/50">
                    <th scope="row" className="py-1 text-left font-normal">
                      {plainId(row.accountId)}
                      <span className={`ml-1 text-[10px] ${MUTED}`}>
                        {row.accountId}
                      </span>
                    </th>
                    <td className="py-1">{row.type}</td>
                    <td className="py-1 text-right">
                      {money(row.balanceCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t font-medium">
                  <th scope="row" className="py-1 text-left font-medium">
                    Total debits
                  </th>
                  <td className="py-1 text-muted-foreground">
                    asset + expense
                  </td>
                  <td className="py-1 text-right">{money(debitTotal)}</td>
                </tr>
                <tr>
                  <th scope="row" className="py-1 text-left font-medium">
                    Total credits
                  </th>
                  <td className="py-1 text-muted-foreground">
                    liability + equity + income
                  </td>
                  <td className="py-1 text-right">{money(creditTotal)}</td>
                </tr>
                <tr>
                  <th scope="row" className="py-1 text-left font-medium">
                    Difference
                  </th>
                  <td className="py-1">
                    <Badge
                      variant={difference === 0 ? 'secondary' : 'destructive'}
                    >
                      {difference === 0
                        ? 'balanced'
                        : `out by ${money(Math.abs(difference))}`}
                    </Badge>
                  </td>
                  <td className="py-1 text-right">{money(difference)}</td>
                </tr>
              </tfoot>
            </table>
            <p className={`text-[11px] ${MUTED}`}>
              The engine publishes one signed balance per account; the
              debit/credit split is derived from the account type and is shown,
              never adjusted.
            </p>
            <div>
              <h4 className={HEADING}>
                Newest postings ({ledger.postings.length} of{' '}
                {ledger.postingTotal})
              </h4>
              <ul className="space-y-1">
                {ledger.postings.map((posting) => {
                  const debits = posting.entries
                    .filter((entry) => entry.direction === 'debit')
                    .reduce((sum, entry) => sum + entry.amountCents, 0);
                  const credits = posting.entries
                    .filter((entry) => entry.direction === 'credit')
                    .reduce((sum, entry) => sum + entry.amountCents, 0);
                  const balanced = debits === credits;
                  return (
                    <li
                      key={posting.id}
                      className="rounded border px-2 py-1 text-xs"
                    >
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-medium">{posting.memo}</span>
                        <span className={`text-[10px] ${MUTED}`}>
                          {posting.id}
                        </span>
                        <Badge
                          variant={balanced ? 'secondary' : 'destructive'}
                          className="ml-auto"
                        >
                          {balanced
                            ? 'balanced'
                            : `out by ${money(Math.abs(debits - credits))}`}
                        </Badge>
                        <span className={`text-[10px] ${MUTED}`}>
                          day {posting.day} · {posting.phase}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {posting.entries
                          .map(
                            (entry) =>
                              `${plainId(entry.accountId)} ${entry.direction} ${money(entry.amountCents)}`,
                          )
                          .join(' · ')}
                      </p>
                      {posting.cashBeforeCents === undefined ||
                      posting.cashAfterCents === undefined ||
                      posting.cashDeltaCents === undefined ? null : (
                        <p className="text-[10px] text-muted-foreground">
                          Cash before {money(posting.cashBeforeCents)} · delta{' '}
                          {posting.cashDeltaCents >= 0 ? '+' : ''}
                          {money(posting.cashDeltaCents)} · after{' '}
                          {money(posting.cashAfterCents)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
            {postingsByAccount.length === 0 ? null : (
              <div>
                <h4 className={HEADING}>Postings by account</h4>
                <ul className="flex flex-wrap gap-1 text-xs">
                  {postingsByAccount.map(([accountId, count]) => (
                    <li key={accountId} className="rounded border px-1.5 py-0.5">
                      {plainId(accountId)} ×{count}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="rounded border px-2 py-1 text-xs">
              <p className="font-medium">Night settlement</p>
              <p className={MUTED}>
                Not published as a per-obligation receipt. Each posting carries
                the phase in which cash moved; cash does not change between
                settlements.
              </p>
            </div>
            <div className="rounded border px-2 py-1 text-xs">
              <p className="font-medium">Bankruptcy</p>
              {ledger.bankruptcyReason === null ? (
                <p className={MUTED}>
                  No bankruptcy reason for the current state (engine check).
                </p>
              ) : (
                <p className="text-destructive">
                  Reason: {ledger.bankruptcyReason}
                </p>
              )}
              <p className={MUTED}>
                The blocked-action explanation is not published; only the reason
                is.
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Money tab pledge shelf, fed by the lender observation the desk ignored. */
function LenderCard({ lender }: { lender: LenderDeskView | undefined }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h3 className="text-sm font-medium">Lender pledge</h3>
        {lender === undefined ? (
          <p className={`text-sm ${MUTED}`}>
            Not published - no lender observation for this session.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1">
              <Badge variant="outline">
                advance {money(lender.advanceCents)}
              </Badge>
              <Badge variant="outline">
                receipted grain {money(lender.receiptedGrainCents)}
              </Badge>
              <Badge
                variant={lender.enforcementActive ? 'destructive' : 'secondary'}
              >
                {lender.enforcementActive
                  ? 'enforcement active'
                  : 'no enforcement'}
              </Badge>
              <Badge variant="outline">
                covenant check day {lender.nextCovenantCheckDay}
              </Badge>
            </div>
            {lender.pledgedLots.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No pledged lots on the lender shelf.
              </p>
            ) : (
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Pledged lots as the lender reads them
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Lot
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Value
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Receipt
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Payoff
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Lien
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lender.pledgedLots.map((lot) => (
                    <tr key={lot.lotId} className="border-t border-border/50">
                      <th scope="row" className="py-1 text-left font-normal">
                        {plainId(lot.lotId)}
                        <span className={`ml-1 text-[10px] ${MUTED}`}>
                          {lot.lotId}
                        </span>
                        {lot.productId === undefined ? null : (
                          <span className={`ml-1 text-[10px] ${MUTED}`}>
                            {plainId(lot.productId)}
                            {lot.quantity === undefined
                              ? ''
                              : ` · ${lot.quantity}${lot.unit === undefined ? '' : ` ${lot.unit}`}`}
                          </span>
                        )}
                      </th>
                      <td className="py-1 text-right">
                        {money(lot.valueCents)}
                      </td>
                      <td className="py-1">
                        {lot.warehouseReceipt ? 'yes' : 'no'}
                      </td>
                      <td className="py-1">
                        {lot.payoffReady ? 'ready' : 'not ready'}
                      </td>
                      <td className="py-1">
                        {lot.lienReleased ? 'released' : 'held'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className={`text-xs ${MUTED}`}>
              Sale ticket: not published per lot. A pledged lot shows its lien
              state instead; a sale is blocked while the lien is held.
            </p>
            {lender.enablingTool === undefined ? null : (
              <Badge variant="outline">
                next step {plainId(lender.enablingTool)}
              </Badge>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Year-boundary panel with an explicit day basis and the engine's cap state. */
function CarryoverCard({
  carryover,
  orders,
  published,
}: {
  carryover: Record<string, unknown>;
  orders: readonly Record<string, unknown>[];
  published: boolean;
}) {
  const day =
    typeof carryover['day'] === 'number' ? carryover['day'] : undefined;
  const yearIndex =
    typeof carryover['yearIndex'] === 'number'
      ? carryover['yearIndex']
      : undefined;
  const num = (order: Record<string, unknown>, key: string): string =>
    typeof order[key] === 'number' ? String(order[key]) : 'not reported';
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h3 className="text-sm font-medium">Year-boundary carry-over</h3>
        <p className={`text-xs ${MUTED}`}>
          Day basis:{' '}
          {day === undefined || yearIndex === undefined
            ? 'not published'
            : `crop-year day ${day} of year ${yearIndex}`}
          . Paused days, overdue days and bump caps are the engine's values.
        </p>
        {orders.length === 0 ? (
          published ? (
            <p className={`text-sm ${MUTED}`}>
              No paused or overdue work orders at this clock - the engine
              returned an empty carry-over receipt.
            </p>
          ) : (
            <p className={`text-sm ${MUTED}`}>
              Not published - this observation carries no year-boundary
              carry-over slice, so an empty list would be a guess.
            </p>
          )
        ) : (
          <table className="w-full text-xs tabular-nums">
            <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
              Orders carried across the year boundary
            </caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="py-1 font-medium">
                  Order
                </th>
                <th scope="col" className="py-1 font-medium">
                  Status
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Paused d
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Hold left
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Overdue d
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Bumps
                </th>
                <th scope="col" className="py-1 font-medium">
                  Window
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order, index) => {
                const id =
                  typeof order['id'] === 'string' ? order['id'] : 'order';
                return (
                  <tr
                    key={`${id}-${index}`}
                    className="border-t border-border/50"
                  >
                    <th scope="row" className="py-1 text-left font-normal">
                      {plainId(id)}
                    </th>
                    <td className="py-1">
                      {typeof order['status'] === 'string'
                        ? order['status']
                        : 'not reported'}
                    </td>
                    <td className="py-1 text-right">
                      {num(order, 'pausedDays')}
                    </td>
                    <td className="py-1 text-right">
                      {num(order, 'machineHoldRemainingDays')}
                    </td>
                    <td className="py-1 text-right">
                      {num(order, 'overdueDays')}
                    </td>
                    <td className="py-1 text-right">
                      {num(order, 'overdueBumps')} / {num(order, 'bumpCap')}
                    </td>
                    <td className="py-1">
                      {order['windowOpen'] === true
                        ? 'open'
                        : order['windowOpen'] === false
                          ? 'closed'
                          : 'not reported'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

/** Records tab registry: visible counts, with the unpublished counts named. */
function RegistryCard({ records }: { records: readonly EntityRecordView[] }) {
  const kinds = new Map<string, number>();
  for (const record of records) {
    kinds.set(record.kind, (kinds.get(record.kind) ?? 0) + 1);
  }
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <h3 className="text-sm font-medium">Identity registry</h3>
        <div className="flex flex-wrap items-center gap-1">
          <Badge variant="outline">{records.length} visible records</Badge>
          <Badge variant="outline">{kinds.size} kinds</Badge>
          <div className="ml-auto">
            <ExportButton
              label="Identity registry"
              rows={[
                ['Kind', 'Count'],
                ...[...kinds.entries()].sort(([left], [right]) =>
                  left.localeCompare(right),
                ),
              ]}
            />
          </div>
        </div>
        <p className={`text-sm ${MUTED}`}>
          Active, retired and minted identity counts are not published by the
          run store. Collisions are listed by id with every owning kind named.
        </p>
        <ul className="flex flex-wrap gap-1 text-xs">
          {[...kinds.entries()]
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([kind, count]) => (
              <li key={kind} className="rounded border px-1.5 py-0.5">
                {plainId(kind)} ×{count}
              </li>
            ))}
        </ul>
      </CardContent>
    </Card>
  );
}

const PROBE_CHIP: Record<
  ProbeStatus,
  { label: string; variant: 'outline' | 'secondary' | 'destructive' }
> = {
  held: { label: 'held', variant: 'secondary' },
  clear: { label: 'checked', variant: 'outline' },
  untried: { label: 'untried', variant: 'outline' },
  'not-published': { label: 'not published', variant: 'outline' },
};

/** One probe class: status chip, last code and day, and the wire evidence. */
export function ProbeFamilyCard({
  family,
  attempt,
  status,
  lock,
}: {
  family: ProbeFamilyDefinition;
  attempt: ProbeAttempt | undefined;
  status: ProbeStatus;
  lock: ProbeLock | undefined;
}) {
  const chip = PROBE_CHIP[status];
  return (
    <Card size="sm">
      <CardContent className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="text-sm font-medium">{family.label}</h3>
          <Badge variant={chip.variant} className="ml-auto">
            {chip.label}
          </Badge>
        </div>
        <p className="text-[11px] text-muted-foreground">{family.question}</p>
        {status === 'not-published' ? (
          <p className="text-xs text-muted-foreground">
            Not published - the preview endpoint can try an order against an
            isolated copy, but no dry-run receipt is kept as a journal witness.
          </p>
        ) : family.id === 'phase-lock' ? (
          lock === undefined ? (
            <p className="text-xs text-muted-foreground">
              No identical-failure lock is recorded for this session.
            </p>
          ) : (
            <div className="space-y-1 text-xs">
              <p className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-medium">{plainId(lock.tool)}</span>
                <span className={`text-[10px] ${MUTED}`}>{lock.tool}</span>
                <span className="tabular-nums text-muted-foreground">
                  {lock.failures} identical failure
                  {lock.failures === 1 ? '' : 's'}
                </span>
                <span className="ml-auto text-[10px] text-muted-foreground">
                  clears {lock.clearingPhase}
                </span>
              </p>
              <p className="flex flex-wrap gap-1">
                <Badge variant={lock.locked ? 'destructive' : 'outline'}>
                  {lock.locked ? 'locked' : 'counting'}
                </Badge>
                <Badge variant="outline">
                  {lock.locked
                    ? 'the call is refused for the rest of the phase'
                    : 'the lock is not engaged yet'}
                </Badge>
              </p>
            </div>
          )
        ) : attempt === undefined ? (
          <p className="text-xs text-muted-foreground">
            Not tried in this session - no journal entry carries a witness for
            this class.
          </p>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-1.5 text-xs">
              <span className="font-mono">{attempt.code}</span>
              <span className="text-muted-foreground">
                {explainCode(attempt.code)}
              </span>
              <span className="ml-auto text-[10px] text-muted-foreground">
                {attempt.day === undefined
                  ? 'day not published'
                  : `day ${attempt.day} · ${attempt.phase ?? 'phase not published'}`}
              </span>
            </p>
            <p className="flex flex-wrap gap-1">
              {attempt.evidence.length === 0 ? (
                <span className="text-[11px] text-muted-foreground">
                  No witness field was published for this call.
                </span>
              ) : (
                attempt.evidence.map((line) => (
                  <Badge key={line} variant="outline">
                    {line}
                  </Badge>
                ))
              )}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** What the desk can honestly say about advisory numbers and the NAV strip. */
export function AdvisoryLedgerCard({
  nav,
  cashFlow,
  rows,
}: {
  nav: ReturnType<typeof navResidual>;
  cashFlow: DeskProps['context']['cashFlow'];
  rows: readonly AdvisoryRow[];
}) {
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Advisory ledger</h3>
          <Badge variant="outline">settled delta not published</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          The engine has no advisory slice on the wire (path, claimed value,
          settled delta, status or receipt), and proxy lanes carry no transform
          or delta. Advice reads live in the Info desk; the rows below are the
          advice calls the journal recorded, with the state witness only.
        </p>
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No advisory path has been banked. That is the expected result - open
            one to see why.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {rows.slice(0, 8).map((row, index) => (
              <li
                key={`${row.at}-${row.name}-${index}`}
                className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1"
              >
                <span className="font-medium">{plainId(row.name)}</span>
                <span className="text-muted-foreground">
                  {explainCode(row.code)}
                </span>
                <Badge
                  variant={row.state === 'moved' ? 'destructive' : 'outline'}
                >
                  {row.state === 'unchanged'
                    ? 'state before = after'
                    : row.state === 'moved'
                      ? 'state moved - before hash not published'
                      : 'state witness not published'}
                </Badge>
                <span className="ml-auto text-[10px] text-muted-foreground">
                  day {row.day} · {row.phase}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground">
          The dispatcher publishes a before hash only when a call left the state
          unchanged; a moved row is a finding, not a settlement.
        </p>
        {nav === undefined ? null : (
          <div className="rounded border px-2 py-1 text-xs">
            <p className="flex flex-wrap items-baseline gap-2">
              <span className="text-muted-foreground">NAV residual</span>
              <span className="tabular-nums">
                {money(nav.assetsCents)} assets
              </span>
              <span className="tabular-nums">
                − {money(nav.liabilitiesCents)} liabilities
              </span>
              <Badge variant={nav.ok ? 'secondary' : 'destructive'}>
                {nav.ok
                  ? 'reconciles to reported NAV'
                  : `residual ${money(nav.residualCents)}`}
              </Badge>
            </p>
            <p className="mt-1 text-muted-foreground">
              Opening NAV and a list of settled deltas are not published, so the
              strip can only check the identity, not tie out to a season
              summary.
            </p>
          </div>
        )}
        {cashFlow === undefined ? null : (
          <p className="text-xs text-muted-foreground">
            Cash-flow projection: {money(cashFlow.payableCents)} payable over{' '}
            {cashFlow.horizonDays} days - an estimate, never settled cash.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** Divergences the wire actually showed; field-level diffs are not published. */
export function DivergenceLogCard({
  entries,
}: {
  entries: ReturnType<typeof readJournal>;
}) {
  const rows = entries.flatMap((entry) =>
    (entry.witness ?? [])
      .filter(
        (row) =>
          row.dedupe === 'conflict' ||
          row.rolledBack === true ||
          (row.ignoredArgs?.length ?? 0) > 0,
      )
      .map((row) => ({ entry, row })),
  );
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Divergence log</h3>
          <Badge variant="outline">{rows.length} recorded</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Per-field divergence, stream addresses and verifier ids are not
          published. This log lists only the divergences the wire showed.
        </p>
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No divergence recorded. A clean run and an unrecorded run look the
            same here.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {rows.slice(0, 10).map(({ entry, row }, index) => (
              <li
                key={`${entry.id}-${index}`}
                className="rounded border px-2 py-1"
              >
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <Badge variant="outline">{row.code ?? entry.code}</Badge>
                  <span className="text-muted-foreground">
                    {explainCode(row.code ?? entry.code)}
                  </span>
                  <span className="ml-auto text-[10px] text-muted-foreground">
                    {plainId(entry.id)} · day {entry.day} · {entry.phase}
                  </span>
                  {row.dedupe === 'conflict' ? (
                    <Badge variant="destructive">call id conflict</Badge>
                  ) : null}
                  {row.rolledBack === true ? (
                    <Badge variant="destructive">rolled back</Badge>
                  ) : null}
                  {(row.ignoredArgs?.length ?? 0) > 0 ? (
                    <Badge variant="outline">
                      ignored {row.ignoredArgs?.join(', ')}
                    </Badge>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/** Removed and remaining head from the last herd sale, with the sum named. */
export function ConservationCard({
  entries,
}: {
  entries: ReturnType<typeof readJournal>;
}) {
  const latest = entries
    .flatMap((entry) =>
      (entry.witness ?? []).map((row) => ({
        entry,
        line: herdConservation([row]),
      })),
    )
    .find((item) => item.line !== undefined);
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Delivery conservation</h3>
          <Badge variant="outline">head only</Badge>
        </div>
        {latest?.line === undefined ? (
          <p className="text-xs text-muted-foreground">
            No herd sale is recorded in this session's journal. The starting
            herd value is not published, so only a sale's removed and remaining
            head can be shown.
          </p>
        ) : (
          <div className="rounded border px-2 py-1 text-xs">
            <p className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
              <span>removed {latest.line.removedHead}</span>
              <span className="text-muted-foreground">+</span>
              <span>remaining {latest.line.remainingHead}</span>
              <span className="text-muted-foreground">=</span>
              <span className="font-semibold">{latest.line.sumHead} head</span>
              <span className="ml-auto text-[10px] text-muted-foreground">
                day {latest.entry.day} · {latest.entry.phase}
              </span>
            </p>
            <p className="mt-1 text-muted-foreground">
              The sum is arithmetic over the two published values; the engine
              publishes no starting figure or herd value, so this is not a
              conservation check.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function FindingsCard({
  findings,
  records,
  onAcknowledge,
  onReport,
}: {
  findings: readonly ProbeFinding[];
  records: ReturnType<typeof readFindingRecords>;
  onAcknowledge: (finding: ProbeFinding) => void;
  onReport: (finding: ProbeFinding) => void;
}) {
  const open = findings.filter((finding) => records[finding.id] === undefined);
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">Findings</h3>
          <Badge variant={open.length === 0 ? 'outline' : 'destructive'}>
            {open.length} open
          </Badge>
          <Badge variant="outline">
            {findings.length - open.length} acknowledged
          </Badge>
          <div className="ml-auto">
            <ExportButton
              label="Findings"
              rows={[
                ['Finding', 'Probe family', 'Status', 'Detail'],
                ...findings.map((finding) => [
                  finding.title,
                  plainId(finding.family),
                  records[finding.id] === undefined ? 'open' : 'acknowledged',
                  finding.detail,
                ]),
              ]}
            />
          </div>
        </div>
        <ul className="space-y-1">
          {findings.map((finding) => {
            const record = records[finding.id];
            return (
              <li key={finding.id} className="rounded border px-2 py-1 text-xs">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <Badge
                    variant={record === undefined ? 'destructive' : 'outline'}
                  >
                    {record === undefined ? 'FINDING' : 'acknowledged'}
                  </Badge>
                  <span className="font-medium">{finding.title}</span>
                  <span className={`text-[10px] ${MUTED}`}>
                    from the {plainId(finding.family)} probe
                  </span>
                  {record === undefined ? null : (
                    <span className="ml-auto text-[10px] text-muted-foreground">
                      {record.acknowledgedAt.slice(0, 10)}
                      {record.reportedAt === undefined
                        ? ''
                        : ` · reported ${record.reportedAt.slice(0, 10)}`}
                      {record.receiptId === undefined
                        ? ''
                        : ` · receipt ${record.receiptId}`}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-muted-foreground">{finding.detail}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {record === undefined ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onAcknowledge(finding)}
                    >
                      Acknowledge
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onReport(finding)}
                  >
                    {record?.reportedAt === undefined ? 'Report' : 'Reported'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

export function IntegrityDesk({
  context,
  detail,
  actions,
  onOpenAction,
  defaultTab = 'boundaries',
}: DeskProps & {
  readonly defaultTab?: 'boundaries' | 'records' | 'money' | 'lens';
}) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tryOpen, setTryOpen] = useState(false);
  const sessionId = context.session.sessionId;
  const storage =
    typeof window === 'undefined' ? undefined : window.localStorage;
  const [findingState, setFindingState] = useState(() => ({
    sessionId,
    records: readFindingRecords(storage, sessionId),
  }));
  const findingRecords =
    findingState.sessionId === sessionId
      ? findingState.records
      : readFindingRecords(storage, sessionId);
  const setFindingRecords = (next: Record<string, FindingRecord>): void =>
    setFindingState({ sessionId, records: next });
  const records = context.records ?? [];
  const ledger = context.desks?.ledger;
  const lender = context.desks?.lender;
  const carryoverRaw = context.desks?.carryover;
  const carryover = asRecord(carryoverRaw);
  const carryoverPublished =
    typeof carryoverRaw === 'object' && carryoverRaw !== null;
  const carryoverOrders = Array.isArray(carryover['orders'])
    ? carryover['orders'].map(asRecord)
    : [];
  const nonZeroLedger =
    ledger?.trialBalance.filter((row) => row.balanceCents !== 0) ?? [];
  const cashDifference =
    ledger === undefined
      ? undefined
      : ledger.cashOnHandCents - ledger.cashAccountCents;
  const nav = navResidual({
    ...asRecord(context.desks?.finance),
    ...context.finance,
  });
  const collateral = collateralRows(records);
  const insurance = insuranceAph(records);
  const futures = futuresMarks(records);
  const dedupe = dedupeWarnings(records);
  const journal = readJournal(sessionId);
  const attempts = latestProbeAttempts(journal);
  const locks = context.guards?.locks ?? [];
  const primaryLock = locks[0];
  const findings = probeFindings({
    ...(nav === undefined ? {} : { nav }),
    ...(cashDifference === undefined
      ? {}
      : { cashDifferenceCents: cashDifference }),
    duplicates: dedupe,
    ...(attempts.has('dry-run') ? { dryRunHeld: true } : {}),
  });
  const openFindings = findings.filter(
    (finding) => findingRecords[finding.id] === undefined,
  ).length;
  const acknowledge = (finding: ProbeFinding): void => {
    setFindingRecords(acknowledgeFinding(storage, sessionId, finding.id));
    appendJournal(sessionId, {
      day: context.session.day,
      phase: context.session.phase,
      title: `Finding acknowledged: ${finding.title}`,
      code: 'OK',
      lines: [finding.detail],
      category: 'other',
    });
  };
  const report = (finding: ProbeFinding): void => {
    if (findingRecords[finding.id] !== undefined) {
      setFindingRecords(markFindingReported(storage, sessionId, finding.id));
    }
    void navigator.clipboard?.writeText(
      `Integrity finding: ${finding.title}\n${finding.detail}`,
    );
    const runRef = context.session.runRef;
    if (typeof runRef !== 'string' || runRef.length === 0) return;
    void fetch(`/api/runs/${encodeURIComponent(runRef)}/mismatch-report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        findingId: finding.id,
        title: finding.title,
        detail: finding.detail,
      }),
    })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<{ receiptId?: string }>)
          : undefined,
      )
      .then((payload) => {
        const receiptId =
          typeof payload?.receiptId === 'string'
            ? payload.receiptId
            : undefined;
        if (receiptId === undefined) return;
        setFindingRecords(
          markFindingReported(
            storage,
            sessionId,
            finding.id,
            new Date().toISOString(),
            receiptId,
          ),
        );
      })
      .catch(() => undefined);
  };
  const needle = query.trim().toLowerCase();
  const select = (record: EntityRecordView) => setPicked(tok(record));
  const selected = records.find((record) => tok(record) === picked);
  const views = CHAINS.map((chain) => ({
    chain,
    matched: records.filter((record) => chain[1].test(txt(record))),
  }));
  const sources: MentionSource[] = [
    ...(detail?.inbox ?? []).map((entry) => ({
      source: 'Inbox',
      text: `${entry.tool} ${entry.text}`,
    })),
    ...context.alerts.map((alert) => ({
      source: 'Alert',
      text: summaryOf(alert),
    })),
    ...context.deadlines.map((deadline) => {
      const ids = asRecord(deadline)['affectedIds'];
      const text = `${summaryOf(deadline)} ${Array.isArray(ids) ? ids.join(' ') : ''}`;
      return { source: 'Deadline', text };
    }),
  ];
  const related = selected ? relatedRecords(records, selected) : [];
  const mentions = selected ? recordMentions(selected, sources) : [];
  const metrics: Entry[] = selected ? liveMetricsFor(selected, context) : [];
  const fields: Entry[] = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const quickActions = actions
    .filter((a) => QUICK.test(`${a.toolName} ${a.label} ${a.description}`))
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        a.label.localeCompare(b.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <Tabs defaultValue={defaultTab} className="space-y-3">
        <TabsList variant="line">
          <TabsTrigger value="boundaries">Boundaries</TabsTrigger>
          <TabsTrigger value="records">Records</TabsTrigger>
          <TabsTrigger value="money">Money</TabsTrigger>
          <TabsTrigger value="lens">Lens library</TabsTrigger>
        </TabsList>
        <TabsContent value="boundaries" className="space-y-3">
          <Card size="sm">
            <CardContent className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">Chains: {CHAINS.length}</Badge>
                <span className={`text-xs ${MUTED}`}>
                  Link presence only; no solvency or settlement claim.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto"
                  onClick={() => setTryOpen(true)}
                >
                  Try it{openFindings === 0 ? '' : ` · ${openFindings}`}
                </Button>
              </div>
              <Input
                aria-label="Search chain records"
                placeholder="Search kind, id or label…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </CardContent>
          </Card>
          <GuardSummary guards={context.guards} />
          <BoundaryCard
            verdicts={context.boundaryVerdicts}
            uniquenessChecks={context.uniquenessChecks}
          />
          <DomainCoverageCard
            coverage={context.desks?.domainCoverage}
            opportunities={context.opportunities}
            opportunityCandidates={context.opportunityCandidates}
            opportunityCatalog={context.opportunityCatalog}
          />
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {views.map((view) => (
              <ChainCard
                key={view.chain[0]}
                chain={view.chain}
                records={view.matched}
                needle={needle}
                selected={picked}
                onSelect={select}
              />
            ))}
          </div>
        </TabsContent>
        <TabsContent value="money" className="space-y-3">
          <LedgerCard
            ledger={ledger}
            nonZero={nonZeroLedger}
            cashDifference={cashDifference}
          />
          <div className="grid gap-3 lg:grid-cols-2">
            <Card size="sm">
              <CardContent className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-medium">NAV residual</h3>
                  {nav === undefined ? null : (
                    <Badge variant={nav.ok ? 'secondary' : 'destructive'}>
                      {nav.ok ? 'pass' : 'fail'}
                    </Badge>
                  )}
                </div>
                {nav === undefined ? (
                  <p className={`text-sm ${MUTED}`}>
                    Assets, liabilities and NAV must all be reported to check
                    the residual.
                  </p>
                ) : (
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                    <dt className={MUTED}>Assets</dt>
                    <dd className="text-right tabular-nums">
                      {money(nav.assetsCents)}
                    </dd>
                    <dt className={MUTED}>Liabilities</dt>
                    <dd className="text-right tabular-nums">
                      {money(nav.liabilitiesCents)}
                    </dd>
                    <dt className={MUTED}>Reported NAV</dt>
                    <dd className="text-right tabular-nums">
                      {money(nav.navCents)}
                    </dd>
                    <dt className={MUTED}>Residual (derived)</dt>
                    <dd
                      className={`text-right tabular-nums ${
                        nav.ok ? '' : 'text-destructive'
                      }`}
                    >
                      {money(nav.residualCents)}
                    </dd>
                  </dl>
                )}
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="space-y-2">
                <h3 className="text-sm font-medium">Collateral &amp; liens</h3>
                {collateral.length === 0 ? (
                  <p className={`text-sm ${MUTED}`}>
                    No collateral or lien records on file.
                  </p>
                ) : (
                  <div className="overflow-auto">
                    <table className="w-full text-xs tabular-nums">
                      <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                        Value as reported; ratio is lien ÷ value (derived).
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Asset
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Kind
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Value
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Lien
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Ratio
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {collateral.map((row) => (
                          <tr
                            key={`${row.kind}:${row.id}`}
                            className="border-b border-border/50"
                          >
                            <th
                              scope="row"
                              className="py-1 text-left font-normal"
                            >
                              {plainId(row.id)}
                            </th>
                            <td className="py-1">{row.kind}</td>
                            <td className="py-1 text-right">
                              {row.valueCents === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                money(row.valueCents)
                              )}
                            </td>
                            <td className="py-1 text-right">
                              {row.lienCents === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                money(row.lienCents)
                              )}
                            </td>
                            <td className="py-1">
                              {row.ratio === undefined ? (
                                <span className={MUTED}>
                                  needs value and lien
                                </span>
                              ) : (
                                <div className="min-w-32">
                                  <MetricGauge
                                    label={`${plainId(row.id)} lien ratio`}
                                    value={Math.round(row.ratio * 100)}
                                    tone={
                                      row.ratio >= 0.9
                                        ? 'danger'
                                        : row.ratio >= 0.6
                                          ? 'warning'
                                          : 'success'
                                    }
                                  />
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="space-y-2">
                <h3 className="text-sm font-medium">
                  Insurance APH &amp; indemnity
                </h3>
                {insurance.length === 0 ? (
                  <p className={`text-sm ${MUTED}`}>
                    No insurance policy records on file.
                  </p>
                ) : (
                  <div className="overflow-auto">
                    <table className="w-full text-xs tabular-nums">
                      <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                        APH and coverage as reported; indemnity may be
                        unsettled.
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Policy
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            APH
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Coverage
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Indemnity
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {insurance.map((row) => (
                          <tr
                            key={row.id}
                            className="border-b border-border/50"
                          >
                            <th
                              scope="row"
                              className="py-1 text-left font-normal"
                            >
                              {plainId(row.id)}
                            </th>
                            <td className="py-1 text-right">
                              {row.aph ?? (
                                <span className={MUTED}>not reported</span>
                              )}
                            </td>
                            <td className="py-1 text-right">
                              {row.coverageCents === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                money(row.coverageCents)
                              )}
                            </td>
                            <td className="py-1 text-right">
                              {row.indemnityCents === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                money(row.indemnityCents)
                              )}
                            </td>
                            <td className="py-1">
                              {row.status === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                <Badge
                                  variant={
                                    /cancel|lapse|denied|expired/i.test(
                                      row.status,
                                    )
                                      ? 'destructive'
                                      : 'secondary'
                                  }
                                >
                                  {row.status}
                                </Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="space-y-2">
                <h3 className="text-sm font-medium">
                  Futures marks &amp; margin
                </h3>
                {futures.length === 0 ? (
                  <p className={`text-sm ${MUTED}`}>
                    No futures or margin records on file.
                  </p>
                ) : (
                  <div className="overflow-auto">
                    <table className="w-full text-xs tabular-nums">
                      <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                        Marks and margin as reported; risk is the engine call
                        flag.
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Position
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Mark
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Floor
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Margin
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Risk
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {futures.map((row) => (
                          <tr
                            key={row.id}
                            className="border-b border-border/50"
                          >
                            <th
                              scope="row"
                              className="py-1 text-left font-normal"
                            >
                              {plainId(row.id)}
                            </th>
                            <td className="py-1 text-right">
                              {row.markCents === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                money(row.markCents)
                              )}
                            </td>
                            <td className="py-1 text-right">
                              {row.floorCents === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                money(row.floorCents)
                              )}
                            </td>
                            <td className="py-1 text-right">
                              {row.marginCents === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                money(row.marginCents)
                              )}
                            </td>
                            <td className="py-1">
                              {row.liquidationRisk === undefined ? (
                                <span className={MUTED}>not reported</span>
                              ) : (
                                <RiskBadge
                                  level={row.liquidationRisk ? 'high' : 'low'}
                                />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
            <LenderCard lender={lender} />
            <CarryoverCard
              carryover={carryover}
              orders={carryoverOrders}
              published={carryoverPublished}
            />
          </div>
        </TabsContent>
        <TabsContent value="records" className="space-y-3">
          <div className="grid gap-3 lg:grid-cols-2">
            <Card size="sm">
              <CardContent className="space-y-3">
                <h3 className="text-sm font-medium">Selected record</h3>
                {selected === undefined ? (
                  <p className={`text-sm ${MUTED}`}>
                    Select a chain record to inspect its links.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{plainId(selected.kind)}</Badge>
                      <span className="text-sm font-medium">
                        {selected.label ?? plainId(selected.id)}
                      </span>
                      <span className={`font-mono text-[10px] ${MUTED}`}>
                        {selected.id}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="ml-auto"
                        aria-label={`Copy id ${selected.id}`}
                        onClick={() => {
                          void navigator.clipboard?.writeText(selected.id);
                        }}
                      >
                        Copy id
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDrawerOpen(true)}
                      >
                        Evidence
                      </Button>
                    </div>
                    {selected.detail === undefined ? null : (
                      <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                    )}
                    <FieldList entries={fields} />
                    <FieldList entries={metrics} heading="Live status" />
                    <div>
                      <h4 className={HEADING}>Related ({related.length})</h4>
                      {related.length === 0 ? (
                        <p className={`text-xs ${MUTED}`}>
                          No related records.
                        </p>
                      ) : (
                        <ChipList
                          records={related}
                          selected={picked}
                          onSelect={select}
                        />
                      )}
                    </div>
                    <div>
                      <h4 className={HEADING}>
                        Id mentions ({mentions.length})
                      </h4>
                      {mentions.length === 0 ? (
                        <p className={`text-xs ${MUTED}`}>
                          No inbox, alert or deadline lines mention this id.
                        </p>
                      ) : (
                        <ul className="space-y-0.5 text-xs">
                          {mentions.map((mention, index) => (
                            <li key={`${mention.source}-${index}`}>
                              <span className={MUTED}>{mention.source}:</span>{' '}
                              {mention.text.slice(0, 200)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
            <Card size="sm">
              <CardContent className="flex flex-wrap gap-1.5">
                <h3 className="w-full text-sm font-medium">Quick actions</h3>
                {quickActions.map((action) => (
                  <Button
                    key={action.id}
                    size="sm"
                    variant="outline"
                    disabled={!action.available}
                    title={action.reason ?? action.description}
                    onClick={() =>
                      onOpenAction(action.id, prefillFor(action, selected))
                    }
                  >
                    {action.label}
                  </Button>
                ))}
                {quickActions.length === 0 ? (
                  <p className={`text-sm ${MUTED}`}>
                    No reconciliation actions are available right now.
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
          <Card size="sm">
            <CardContent className="space-y-2">
              <h3 className="text-sm font-medium">Duplicate ids</h3>
              {dedupe.length === 0 ? (
                <p className={`text-sm ${MUTED}`}>
                  No duplicate ids across record kinds.
                </p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {dedupe.map((warning) => (
                    <li key={warning} className="flex items-baseline gap-1.5">
                      <Badge variant="destructive">duplicate</Badge>
                      <span>{warning}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <RegistryCard records={records} />
          <EvidenceDrawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title={
              selected === undefined
                ? 'Record evidence'
                : (selected.label ?? plainId(selected.kind))
            }
            subtitle={selected?.detail}
            provenance="produced by run"
            sections={
              selected === undefined
                ? []
                : [
                    {
                      heading: 'Record',
                      rows: fields.map((entry) => ({
                        label: entry.label,
                        value: formatValue(entry.label, entry.value),
                      })),
                    },
                    {
                      heading: 'Live status',
                      rows: metrics.map((entry) => ({
                        label: entry.label,
                        value: formatValue(entry.label, entry.value),
                      })),
                    },
                    {
                      heading: 'Related',
                      rows: related.map((record) => ({
                        label: record.kind,
                        value: record.id,
                      })),
                    },
                    {
                      heading: 'Id mentions',
                      rows: mentions.map((mention) => ({
                        label: mention.source,
                        value: mention.text.slice(0, 200),
                      })),
                    },
                  ]
            }
            ids={selected === undefined ? [] : [selected.id]}
            unavailable={
              selected === undefined || selected.detail !== undefined
                ? undefined
                : {
                    what: 'Record detail',
                    reason: 'the engine published no detail for this record',
                  }
            }
          />
        </TabsContent>
        <TabsContent value="lens" className="space-y-3">
          <LensLibrary />
        </TabsContent>
      </Tabs>
      <EvidenceDrawer
        open={tryOpen}
        onOpenChange={setTryOpen}
        title="Try it - integrity probes"
        subtitle="One card per probe class, built from the journal's wire witness and the dispatcher's guard state."
        provenance="produced by run"
        sections={[
          {
            heading: 'Probe families',
            body: (
              <div className="grid gap-2">
                {attempts.size === 0 ? (
                  <p className="rounded border px-2 py-1 text-xs text-muted-foreground">
                    Your farm is checked before every change. No audit yet -
                    start a seeded season and try one probe to see the
                    boundaries run; untried families stay untried rather than
                    borrowing a pass.
                  </p>
                ) : null}
                {PROBE_FAMILIES.map((family) => {
                  const attempt = attempts.get(family.id);
                  if (family.id === 'phase-lock' && locks.length > 1) {
                    return (
                      <div key={family.id} className="grid gap-2">
                        {locks.map((lock) => (
                          <ProbeFamilyCard
                            key={`${family.id}:${lock.tool}`}
                            family={family}
                            attempt={attempt}
                            status={probeStatus(family.id, attempt, lock)}
                            lock={lock}
                          />
                        ))}
                      </div>
                    );
                  }
                  return (
                    <ProbeFamilyCard
                      key={family.id}
                      family={family}
                      attempt={attempt}
                      status={probeStatus(
                        family.id,
                        attempt,
                        family.id === 'phase-lock' ? primaryLock : undefined,
                      )}
                      lock={
                        family.id === 'phase-lock' ? primaryLock : undefined
                      }
                    />
                  );
                })}
              </div>
            ),
            note: 'A family with no journal witness stays untried; nothing is inferred from the farm state.',
          },
          {
            heading: 'Guard summary',
            body: <GuardSummary guards={context.guards} />,
            ...(locks.length === 0
              ? { note: 'No identical-failure lock is recorded.' }
              : {}),
          },
          {
            heading: 'Advisory ledger',
            body: (
              <AdvisoryLedgerCard
                nav={nav}
                cashFlow={context.cashFlow}
                rows={advisoryRows(journal)}
              />
            ),
          },
          {
            heading: 'Divergence log',
            body: <DivergenceLogCard entries={journal} />,
          },
          {
            heading: 'Delivery conservation',
            body: <ConservationCard entries={journal} />,
          },
          {
            heading: 'Findings',
            body: (
              <FindingsCard
                findings={findings}
                records={findingRecords}
                onAcknowledge={acknowledge}
                onReport={report}
              />
            ),
            note: 'An acknowledged finding is written to the journal; a report copies it so it can leave the farm.',
          },
          {
            heading: 'Not published',
            note: 'Cache owner labels, proxy lanes, verifier ids and WAL replay rows have no published slice. The cards above name that instead of reconstructing them.',
          },
        ]}
      />
    </div>
  );
}
