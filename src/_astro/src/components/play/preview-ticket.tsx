import type { PreviewResult } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { money, titleCase } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Preview Ticket]]
type PreviewDetailValue = string | number | boolean;

export type PreviewGroupName =
  | 'money'
  | 'effect'
  | 'risk'
  | 'timing'
  | 'reference'
  | 'other';

export interface PreviewDetailRow {
  readonly label: string;
  readonly value: string;
  readonly estimate: boolean;
}

export interface PreviewDetailGroup {
  readonly group: PreviewGroupName;
  readonly rows: readonly PreviewDetailRow[];
}

const GROUP_ORDER: readonly PreviewGroupName[] = [
  'money',
  'effect',
  'risk',
  'timing',
  'reference',
  'other',
];

const GROUP_LABELS: Record<PreviewGroupName, string> = {
  money: 'Money',
  effect: 'Effect',
  risk: 'Risk',
  timing: 'Timing',
  reference: 'Reference',
  other: 'Other',
};

const GROUP_PATTERNS: readonly (readonly [PreviewGroupName, RegExp])[] = [
  ['money', /cents|price|cost|revenue|fee|net|gross|margin|debit|credit/i],
  ['risk', /risk|warn|block|refus|fail|limit|cap|exceed/i],
  ['timing', /day|tick|hours|window|due|date|season|phase/i],
  [
    'effect',
    /yield|quantity|head|acres|pct|percent|units|kg|litres|health|condition|moisture/i,
  ],
  ['reference', /id$|id\./i],
];

const ESTIMATE_KEY = /estimat|project|forecast|advisory|expected|indicative/i;

const CENTS_KEY = /cents/i;

function groupFor(key: string): PreviewGroupName {
  for (const [group, pattern] of GROUP_PATTERNS) {
    if (pattern.test(key)) return group;
  }
  return 'other';
}

function words(value: string): string[] {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[_\s.-]+/)
    .filter((word) => word.length > 0);
}

function humanizeName(value: string): string {
  return titleCase(words(value).join(' '));
}

function humanizeLabel(key: string): string {
  const segments = key.split('.').filter((part) => part.length > 0);
  const last = segments[segments.length - 1] ?? key;
  const kept = words(last).filter((word) => word.toLowerCase() !== 'cents');
  return kept.length === 0 ? 'Amount' : titleCase(kept.join(' '));
}

function formatNumber(key: string, value: number): string {
  if (CENTS_KEY.test(key)) return money(value);
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(value);
  if (/pct|percent/i.test(key)) return `${formatted}%`;
  if (/kg/i.test(key)) return `${formatted} kg`;
  if (/litres|liters/i.test(key)) return `${formatted} L`;
  if (/day/i.test(key)) return `${formatted} ${value === 1 ? 'day' : 'days'}`;
  return formatted;
}

function formatDetailValue(key: string, value: PreviewDetailValue): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return String(value);
  return formatNumber(key, value);
}

export function groupPreviewDetails(
  details: Record<string, PreviewDetailValue> | undefined,
): PreviewDetailGroup[] {
  if (details === undefined) return [];
  const buckets = new Map<PreviewGroupName, PreviewDetailRow[]>();
  for (const [key, value] of Object.entries(details)) {
    const group = groupFor(key);
    const rows = buckets.get(group) ?? [];
    rows.push({
      label: humanizeLabel(key),
      value: formatDetailValue(key, value),
      estimate: ESTIMATE_KEY.test(key),
    });
    buckets.set(group, rows);
  }
  return GROUP_ORDER.flatMap((group) => {
    const rows = buckets.get(group);
    return rows === undefined || rows.length === 0 ? [] : [{ group, rows }];
  });
}

function DetailRow({ row }: { row: PreviewDetailRow }) {
  return (
    <div className="contents">
      <dt className="text-muted-foreground">
        {row.label}
        {row.estimate ? ' (estimate)' : ''}
      </dt>
      <dd className={`text-right tabular-nums${row.estimate ? ' italic' : ''}`}>
        {row.estimate ? '~ ' : ''}
        {row.value}
      </dd>
    </div>
  );
}

export function PreviewTicket({ result }: { result: PreviewResult }) {
  const groups = groupPreviewDetails(result.details);
  return (
    <article
      aria-label={`Preview of ${humanizeName(result.name)}`}
      className="rounded border p-2 text-xs"
    >
      <header className="flex flex-wrap items-center gap-2">
        <Badge variant={result.ok ? 'secondary' : 'destructive'}>
          {result.ok ? 'ok' : 'refused'}
        </Badge>
        <span className="font-medium">{humanizeName(result.name)}</span>
        {result.stateChanged ? (
          <Badge variant="outline">state changes</Badge>
        ) : null}
        <span className="ml-auto font-mono text-[10px] text-muted-foreground">
          {result.code}
        </span>
      </header>
      {result.changedSections.length === 0 ? null : (
        <ul aria-label="Changed sections" className="mt-1 flex flex-wrap gap-1">
          {result.changedSections.map((section) => (
            <li key={section}>
              <Badge variant="outline">{humanizeName(section)}</Badge>
            </li>
          ))}
        </ul>
      )}
      {result.message === undefined ? null : (
        <p className="mt-1">{result.message}</p>
      )}
      {groups.length === 0 ? (
        <p className="mt-1 text-muted-foreground">
          No preview details; the action would change nothing.
        </p>
      ) : (
        <div className="mt-1 space-y-1.5">
          {groups.map(({ group, rows }) => (
            <section key={group} aria-label={GROUP_LABELS[group]}>
              <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {GROUP_LABELS[group]}
              </h4>
              <dl className="grid grid-cols-2 gap-x-3">
                {rows.map((row, index) => (
                  <DetailRow key={`${row.label}-${index}`} row={row} />
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}
    </article>
  );
}
