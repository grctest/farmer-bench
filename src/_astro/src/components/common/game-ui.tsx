import { useState, type ReactNode } from 'react';
import { isDefined } from 'remeda';
import { useCountUp } from '@/hooks/use-count-up';
import { toolLabel } from '@/game/tool-labels';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Game UI Primitives]]
type Mode = 'guided' | 'manual' | 'ai';

const MODE_CLASSES: Record<Mode, string> = {
  guided: 'border-primary/40 bg-primary/10 text-foreground',
  manual: 'border-border bg-secondary text-secondary-foreground',
  ai: 'border-chart-3/50 bg-chart-3/10 text-foreground',
};

export function ModeBadge({ mode, label }: { mode: Mode; label?: string }) {  const text =
    label ??
    (mode === 'guided' ? 'Guided Farm' : mode === 'manual' ? 'Manual' : 'AI');
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${MODE_CLASSES[mode]}`}
    >
      {text}
    </span>
  );
}

export function CopyButton({
  value,
  label = 'Copy id',
  ariaLabel,
  className,
}: {
  readonly value: string;
  readonly label?: string;
  readonly ariaLabel?: string;
  readonly className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        className={
          className ??
          'rounded border px-1 py-0.5 text-[10px] text-muted-foreground hover:bg-muted'
        }
        onClick={() => {
          void navigator.clipboard?.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        }}
      >
        {copied ? 'Copied' : label}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? `${label} copied` : ''}
      </span>
    </>
  );
}

export type RiskLevel = 'info' | 'low' | 'medium' | 'high' | 'critical';

const RISK_CLASSES: Record<RiskLevel, string> = {
  info: 'bg-chart-3/15 text-foreground',
  low: 'bg-success/15 text-foreground',
  medium: 'bg-warning/20 text-foreground',
  high: 'bg-destructive/15 text-destructive',
  critical: 'bg-destructive text-white',
};

/** Lower rank is more urgent; one order shared by every severity surface. */
export const SEVERITY_RANK: Readonly<Record<RiskLevel, number>> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

/** Player-facing word for a severity, never the raw engine token. */
export const SEVERITY_LABEL: Readonly<Record<RiskLevel, string>> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  info: 'Info',
};

const SEVERITY_ALIASES: Readonly<Record<string, RiskLevel>> = {
  critical: 'critical',
  fatal: 'critical',
  severe: 'critical',
  emergency: 'critical',
  high: 'high',
  error: 'high',
  danger: 'high',
  major: 'high',
  medium: 'medium',
  moderate: 'medium',
  warning: 'medium',
  warn: 'medium',
  low: 'low',
  minor: 'low',
  notice: 'low',
  info: 'info',
  informational: 'info',
  debug: 'info',
};

/**
 * One severity vocabulary for journal, Manual, row badges and alert order.
 * Unknown words stay unknown instead of silently becoming "info", so a
 * surface can say "severity not reported" rather than inventing a level.
 */
export function severityLevel(
  value: string | undefined,
): RiskLevel | undefined {
  if (value === undefined) return undefined;
  return SEVERITY_ALIASES[value.trim().toLowerCase()];
}

/** Sort rank for a raw severity word; unknown sorts after info. */
export function severityRank(value: string | undefined): number {
  const level = severityLevel(value);
  return level === undefined ? SEVERITY_RANK.info + 1 : SEVERITY_RANK[level];
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${RISK_CLASSES[level]}`}
    >
      {level}
    </span>
  );
}

/**
 * A named entity with its id kept as secondary text. The name leads when the
 * engine published one; the id is never dropped, so a row stays traceable.
 */
export function NamedId({
  id,
  name,
  kind,
}: {
  id: string;
  name?: string;
  kind?: string;
}) {
  return (
    <span className="inline-flex min-w-0 flex-wrap items-baseline gap-x-1">
      <span className="min-w-0 truncate">{name ?? id}</span>
      {name === undefined ? null : (
        <span
          className="font-mono text-[10px] text-muted-foreground"
          title={kind === undefined ? id : `${kind}: ${id}`}
        >
          {id}
        </span>
      )}
    </span>
  );
}

/**
 * A long opaque value (catalog or run hash) shown short until the player asks
 * for the whole thing. The full value stays selectable, never truncated away.
 */
export function HashDisclosure({
  value,
  label,
  shortLength = 12,
}: {
  value: string;
  label?: string;
  shortLength?: number;
}) {
  const length = Math.max(4, Math.trunc(shortLength));
  const short =
    value.length <= length ? value : `${value.slice(0, length)}…`;
  return (
    <details className="inline-block align-baseline">
      <summary className="fb-focus cursor-pointer rounded text-[10px] text-muted-foreground">
        {label === undefined ? null : `${label} `}
        <code>{short}</code>
      </summary>
      <code className="mt-0.5 block break-all text-[10px] text-muted-foreground">
        {value}
      </code>
    </details>
  );
}

export interface AlertLink {
  readonly kind: string;
  readonly id: string;
}

/**
 * One alert row that keeps what the engine published: severity, the enabling
 * tool and the affected entity links. A plain message string loses the reason
 * and the way out; this row never does.
 */
export function AlertRow({
  id,
  kind,
  message,
  severity,
  enablingTool,
  basis,
  links = [],
  onOpenRecord,
  onOpenTool,
}: {
  /** Stable alert identity, so one event can be traced across surfaces. */
  id?: string;
  kind?: string;
  message: string;
  severity?: string;
  enablingTool?: string;
  basis?: string;
  links?: readonly AlertLink[];
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenTool?: (tool: string) => void;
}) {
  const level = severityLevel(severity);
  return (
    <div
      role="group"
      aria-label={`${kind ?? 'Farm'} alert ${id ?? ''}`.trim()}
      className="rounded border px-2 py-1 text-xs"
    >
      <div className="flex flex-wrap items-baseline gap-1.5">
        {level === undefined ? (
          <span className="rounded border px-1.5 py-0.5 text-[11px] text-muted-foreground">
            severity not reported
          </span>
        ) : (
          <RiskBadge level={level} />
        )}
        {id === undefined ? null : id.length > 24 ? (
          <HashDisclosure value={id} label={kind} />
        ) : (
          <span className="font-mono text-[10px] text-muted-foreground">
            {kind === undefined ? id : `${kind}:${id}`}
          </span>
        )}
        <span className="min-w-0 flex-1">{message}</span>
      </div>
      {enablingTool === undefined &&
      basis === undefined &&
      links.length === 0 ? null : (
        <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
          {enablingTool === undefined ? null : onOpenTool === undefined ? (
            <span className="rounded border px-1.5 py-0.5">
              {toolLabel(enablingTool)}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onOpenTool(enablingTool)}
              className="fb-focus min-h-11 rounded border px-2 hover:bg-muted"
            >
              {toolLabel(enablingTool)}
            </button>
          )}
          {basis === undefined ? null : <span>{basis}</span>}
          {links.map((link) => (
            <button
              key={`${link.kind}:${link.id}`}
              type="button"
              disabled={onOpenRecord === undefined}
              onClick={
                onOpenRecord === undefined
                  ? undefined
                  : () => onOpenRecord(link.kind, link.id)
              }
              className="fb-focus min-h-11 rounded-full border px-2 hover:bg-muted disabled:opacity-60"
            >
              Open <NamedId id={link.id} name={link.kind} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type GaugeTone = 'default' | 'success' | 'warning' | 'danger';

const GAUGE_BAND_WORD: Record<GaugeTone, string> = {
  default: 'Normal',
  success: 'On track',
  warning: 'Watch',
  danger: 'Action needed',
};

/**
 * A progress reading with named anchors. Every colour band also carries a
 * word, and a `threshold` (e.g. a replant floor) is drawn and announced as a
 * named marker - colour alone never carries the meaning.
 */
export function MetricGauge({
  label,
  value,
  max = 100,
  unit = '%',
  tone = 'default',
  min,
  target,
  threshold,
  thresholdLabel = 'threshold',
  estimate = false,
  animate = false,
  trend,
}: {
  label: string;
  value: number;
  max?: number;
  unit?: string;
  tone?: GaugeTone;
  /** Optional lower anchor drawn as a named marker, e.g. wilting point. */
  min?: number;
  /** Optional engine target drawn as a named marker, never a UI guess. */
  target?: number;
  /** Engine floor that changes the decision, drawn as a named tick. */
  threshold?: number;
  /** Names the threshold, e.g. `replant floor`. */
  thresholdLabel?: string;
  /** Tags the reading as an estimate rather than a settled value. */
  estimate?: boolean;
  /** Eases the reading to its final value; snaps under reduced motion. */
  animate?: boolean;
  /** Published history series; drawn as a sparkline beside the gauge. */
  trend?: readonly number[];
}) {
  const settled = useCountUp(value);
  const shown = animate ? settled : value;
  const accent =
    tone === 'danger'
      ? 'accent-destructive'
      : tone === 'warning'
        ? 'accent-warning'
        : tone === 'success'
          ? 'accent-success'
          : 'accent-foreground';
  const safeMax = Math.max(1, max);
  const thresholdText =
    threshold === undefined
      ? undefined
      : `${thresholdLabel} ${threshold.toLocaleString('en-US')}${unit}`;
  const markers = [
    min === undefined ? undefined : `min ${min}${unit}`,
    target === undefined ? undefined : `target ${target}${unit}`,
    thresholdText,
  ].filter(isDefined);
  const thresholdPct =
    threshold === undefined
      ? undefined
      : Math.min(100, Math.max(0, (threshold / safeMax) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="flex items-baseline gap-1">
          <span className="tabular-nums">
            {shown}
            {unit}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {GAUGE_BAND_WORD[tone]}
          </span>
          {estimate ? (
            <span
              className="border-b border-dotted text-[10px] uppercase text-muted-foreground"
              title="Estimate, not a settled reading"
            >
              est.
            </span>
          ) : null}
        </span>
      </div>
      <div className="relative">
        <progress
          aria-label={label}
          aria-valuetext={`${value}${unit} of ${safeMax}${
            markers.length === 0 ? '' : ` (${markers.join(', ')})`
          }${tone === 'default' ? '' : `, ${GAUGE_BAND_WORD[tone]}`}${
            estimate ? ' estimate' : ''
          }`}
          className={`h-1.5 w-full overflow-hidden rounded ${accent}`}
          value={value}
          max={safeMax}
        />
        {thresholdPct === undefined ? null : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 h-1.5 w-px bg-foreground"
            style={{ left: `${thresholdPct}%` }}
          />
        )}
      </div>
      {markers.length === 0 ? null : (
        <div className="mt-0.5 flex flex-wrap justify-between gap-x-2 text-[10px] text-muted-foreground">
          <span>{min === undefined ? '' : `min ${min}${unit}`}</span>
          <span>{target === undefined ? '' : `target ${target}${unit}`}</span>
          <span>{thresholdText ?? ''}</span>
        </div>
      )}
      {trend === undefined || trend.length < 2 ? null : (
        <svg
          aria-hidden="true"
          className="mt-1 h-4 w-full overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 100 16"
        >
          <polyline
            className={accent}
            fill="none"
            points={trend
              .map((point, index) => {
                const x = (index / (trend.length - 1)) * 100;
                const range = safeMax - (min ?? 0);
                const y =
                  16 - Math.max(0, Math.min(1, (point - (min ?? 0)) / range)) * 16;
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ')}
            stroke="currentColor"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </div>
  );
}

/**
 * A value the desk would show but the engine does not publish there. The
 * reason names where the value lives instead of letting the UI guess.
 */
export function NotPublished({
  field,
  reason,
}: {
  field: string;
  reason: string;
}) {
  return (
    <p className="text-xs text-muted-foreground">
      <span className="font-medium uppercase tracking-wide">Not published</span>{' '}
      · {field} - {reason}
    </p>
  );
}

/**
 * Renders a number only when the engine published it. An absent (or
 * non-finite) value becomes an explicit not-published state, while a published
 * zero still renders as zero - the two are never conflated.
 */
export function PublishedValue({
  value,
  unit,
  format,
  field,
  reason,
}: {
  value: number | undefined;
  /** Unit appended after the number, e.g. `ML` or `h`. */
  unit?: string;
  /** Overrides plain number formatting; receives the published value. */
  format?: (value: number) => string;
  /** Names the value when it is absent, so the gap is traceable. */
  field?: string;
  /** Why the value is absent, or where the engine publishes it instead. */
  reason?: string;
}) {
  if (value === undefined || !Number.isFinite(value)) {
    if (field === undefined && reason === undefined) {
      return <span className="text-muted-foreground">Not published</span>;
    }
    return (
      <NotPublished
        field={field ?? 'Value'}
        reason={reason ?? 'The engine did not publish it for this view.'}
      />
    );
  }
  const text = format === undefined ? String(value) : format(value);
  return (
    <span className="tabular-nums">
      {text}
      {unit === undefined ? '' : ` ${unit}`}
    </span>
  );
}

/**
 * A shared source label for numeric readouts: marks whether a number is a
 * live farm read, a baseline reference or an estimate, so two numbers side by
 * side are never read as the same source.
 */
export function SourceLabel({ source }: { source: 'live' | 'baseline' | 'estimate' }) {
  const text =
    source === 'live' ? 'live' : source === 'baseline' ? 'baseline' : 'estimate';
  const title =
    source === 'live'
      ? 'Read from the live farm state'
      : source === 'baseline'
        ? 'Reference baseline, not a live reading'
        : 'Advisory estimate, not settled';
  return (
    <span
      title={title}
      className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide text-muted-foreground"
    >
      {text}
    </span>
  );
}

export type MoneyState = 'estimate' | 'settled' | 'range';
export function MoneyValue({
  cents,
  state = 'settled',
  pending = false,
}: {
  cents: number;
  state?: MoneyState;
  /** Delivered amount still waiting on its settlement ticket. */
  pending?: boolean;
}) {
  return (
    <span className="tabular-nums">
      {state === 'estimate' ? '~' : ''}
      {money(cents)}
      {pending ? (
        <span className="ml-1 text-[10px] uppercase text-muted-foreground">
          pending at ticket
        </span>
      ) : state === 'estimate' ? (
        <span className="ml-1 text-[10px] uppercase text-muted-foreground">
          est.
        </span>
      ) : state === 'range' ? (
        <span className="ml-1 text-[10px] uppercase text-muted-foreground">
          range
        </span>
      ) : null}
    </span>
  );
}

export interface ReceiptRow {
  readonly label: string;
  readonly value: ReactNode;
  readonly kind?: 'credit' | 'debit' | 'total' | 'info';
}

const ROW_CLASSES: Record<NonNullable<ReceiptRow['kind']>, string> = {
  credit: 'text-success',
  debit: 'text-destructive',
  total: 'font-semibold',
  info: 'text-muted-foreground',
};

export function Receipt({
  title,
  subtitle,
  rows,
  footer,
}: {
  title: string;
  subtitle?: string;
  rows: readonly ReceiptRow[];
  footer?: ReactNode;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3 font-mono text-xs">
      <div className="flex items-baseline justify-between gap-2 border-b border-dashed pb-1">
        <span className="font-semibold uppercase tracking-wide">{title}</span>
        {subtitle === undefined ? null : (
          <span className="text-muted-foreground">{subtitle}</span>
        )}
      </div>
      <dl className="mt-1 space-y-0.5">
        {rows.map((row, index) => (
          <div
            key={`${row.label}-${index}`}
            className="flex items-baseline justify-between gap-3"
          >
            <dt className="truncate">{row.label}</dt>
            <dd
              className={`shrink-0 text-right ${
                row.kind === undefined ? '' : ROW_CLASSES[row.kind]
              }`}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
      {footer === undefined ? null : (
        <div className="mt-1 border-t border-dashed pt-1">{footer}</div>
      )}
    </div>
  );
}

/** How a receipt line was obtained: engine-settled or still an estimate. */
export type ReceiptBasis = 'settled' | 'estimate';

/** Where a line sits in a settlement: base, adjustment, premium, fee, memo or net. */
export type ToolReceiptLineKind =
  | 'base'
  | 'adjustment'
  | 'premium'
  | 'fee'
  | 'memo'
  | 'net';

export interface ToolReceiptLine {
  readonly label: string;
  readonly value: string;
  readonly kind?: ToolReceiptLineKind;
  readonly basis?: ReceiptBasis;
  /** Unit the value is already expressed in, e.g. `bu` or `mm`. */
  readonly unit?: string;
}

/** The engine's fate for one call in a submitted batch. */
export type CallFate =
  | 'ok'
  | 'queued'
  | 'partial'
  | 'held'
  | 'rejected'
  | 'error';

export interface ToolReceiptCall {
  readonly name: string;
  /** Omitted when the surface has no per-call fate (a saved record receipt). */
  readonly fate?: CallFate;
  readonly code?: string;
  readonly message?: string;
  /** The batch replayed this call from its dedupe cache. */
  readonly replayed?: boolean;
  /** A later call failed and the batch rolled this row back. */
  readonly rolledBack?: boolean;
  /** True when the call succeeded and its state change was kept. */
  readonly kept?: boolean;
  /** Zero-based call index whose failure stopped the batch. */
  readonly failedIndex?: number;
  readonly lines?: readonly ToolReceiptLine[];
}

const FATE_LABEL: Record<CallFate, string> = {
  ok: 'Done',
  queued: 'Queued',
  partial: 'Partial',
  held: 'Held',
  rejected: 'Rejected',
  error: 'Error',
};

const FATE_CLASS: Record<CallFate, string> = {
  ok: 'bg-success/15 text-foreground',
  queued: 'bg-chart-3/15 text-foreground',
  partial: 'bg-warning/20 text-foreground',
  held: 'bg-warning/20 text-foreground',
  rejected: 'bg-destructive/15 text-destructive',
  error: 'bg-destructive text-white',
};

const LINE_SECTION: Record<ToolReceiptLineKind, string> = {
  base: 'Base',
  adjustment: 'Adjustments',
  premium: 'Premiums',
  fee: 'Fees',
  memo: 'Memo (not cash)',
  net: 'Net',
};

/** Section order matching the engine's ticket order: net settles last. */
const LINE_ORDER: readonly ToolReceiptLineKind[] = [
  'base',
  'adjustment',
  'premium',
  'memo',
  'fee',
  'net',
];

function ReceiptLines({ lines }: { lines: readonly ToolReceiptLine[] }) {
  if (lines.length === 0) return null;
  return (
    <div className="space-y-1">
      {LINE_ORDER.map((kind) => {
        const rows = lines.filter((line) => (line.kind ?? 'base') === kind);
        if (rows.length === 0) return null;
        return (
          <div
            key={kind}
            className={kind === 'net' ? 'border-t border-border pt-0.5' : ''}
          >
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {LINE_SECTION[kind]}
            </p>
            <ul className="space-y-0.5">
              {rows.map((row, index) => (
                <li
                  key={`${row.label}-${index}`}
                  className="flex items-baseline justify-between gap-3"
                >
                  <span className="flex min-w-0 items-baseline gap-1">
                    <span className="truncate">{row.label}</span>
                    {row.basis === undefined ? null : (
                      <span
                        className={`rounded px-1 text-[10px] uppercase tracking-wide ${
                          row.basis === 'estimate'
                            ? 'bg-warning/20 text-foreground'
                            : 'bg-success/15 text-foreground'
                        }`}
                      >
                        {row.basis === 'estimate' ? 'estimate' : 'settled'}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    {row.value}
                    {row.unit === undefined ? '' : ` ${row.unit}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/**
 * One engine tool receipt, shared by every surface that reports a call: the
 * itemised lines grouped base, adjustments, premiums, memos, fees and net,
 * each line's settled-or-estimate basis and unit, the before -> after cash,
 * and each call's fate in a batch (done, queued, held, rejected, error, a
 * cached replay or a rolled-back row). It only renders what the engine
 * published; an absent side stays "not published" rather than zero.
 */
export function ToolReceipt({
  title = 'Tool receipt',
  subtitle,
  calls,
  cashBeforeCents,
  cashAfterCents,
  cashState = 'settled',
  footer,
}: {
  title?: string;
  subtitle?: string;
  calls: readonly ToolReceiptCall[];
  cashBeforeCents?: number;
  cashAfterCents?: number;
  cashState?: MoneyState;
  footer?: ReactNode;
}) {
  const cashBefore =
    cashBeforeCents !== undefined && Number.isFinite(cashBeforeCents)
      ? cashBeforeCents
      : undefined;
  const cashAfter =
    cashAfterCents !== undefined && Number.isFinite(cashAfterCents)
      ? cashAfterCents
      : undefined;
  const showCash = cashBefore !== undefined || cashAfter !== undefined;
  return (
    <div className="rounded-lg border bg-muted/30 p-3 font-mono text-xs">
      <div className="flex items-baseline justify-between gap-2 border-b border-dashed pb-1">
        <span className="font-semibold uppercase tracking-wide">{title}</span>
        {subtitle === undefined ? null : (
          <span className="text-muted-foreground">{subtitle}</span>
        )}
      </div>
      {showCash ? (
        <div className="mt-1 flex flex-wrap items-baseline gap-1.5 border-b border-dashed pb-1">
          <span className="text-muted-foreground">Cash</span>
          {cashBefore === undefined ? (
            <span className="text-muted-foreground">before not published</span>
          ) : (
            <MoneyValue cents={cashBefore} state={cashState} />
          )}
          <span aria-hidden="true">→</span>
          {cashAfter === undefined ? (
            <span className="text-muted-foreground">after not published</span>
          ) : (
            <MoneyValue cents={cashAfter} state={cashState} />
          )}
        </div>
      ) : null}
      {calls.length === 0 ? (
        <p className="mt-1 text-muted-foreground">No calls were recorded.</p>
      ) : (
        <ul className="mt-1 space-y-1.5">
          {calls.map((call, index) => (
            <li key={`${call.name}-${index}`} className="space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-medium" title={toolLabel(call.name)}>
                  {toolLabel(call.name)}
                </span>
                {call.fate === undefined ? null : (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${FATE_CLASS[call.fate]}`}
                  >
                    {FATE_LABEL[call.fate]}
                  </span>
                )}
                {call.replayed === true ? (
                  <span className="rounded border px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                    cached replay
                  </span>
                ) : null}
                {call.rolledBack === true ? (
                  <span className="rounded border border-warning/50 px-1 text-[10px] uppercase tracking-wide text-warning">
                    rolled back
                  </span>
                ) : null}
                {call.kept === true ? (
                  <span className="rounded border border-success/50 px-1 text-[10px] uppercase tracking-wide text-success">
                    kept
                  </span>
                ) : null}
                {call.failedIndex === undefined ? null : (
                  <span className="rounded border border-destructive/50 px-1 text-[10px] uppercase tracking-wide text-destructive">
                    stopped at call {call.failedIndex + 1}
                  </span>
                )}
                {call.code === undefined ? null : (
                  <details className="text-[10px] text-muted-foreground">
                    <summary className="cursor-pointer">Code</summary>
                    <code>{call.code}</code>
                  </details>
                )}
              </div>
              {call.message === undefined ? null : (
                <p className="text-[11px] text-muted-foreground">
                  {call.message}
                </p>
              )}
              <ReceiptLines lines={call.lines ?? []} />
            </li>
          ))}
        </ul>
      )}
      {footer === undefined ? null : (
        <div className="mt-1 border-t border-dashed pt-1">{footer}</div>
      )}
    </div>
  );
}

export function StatStrip({
  items,
}: {
  items: readonly { readonly label: string; readonly value: ReactNode }[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <div key={item.label} className="rounded border px-3 py-1.5">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {item.label}
          </p>
          <p className="text-sm font-semibold tabular-nums">{item.value}</p>
        </div>
      ))}
    </div>
  );
}

export type Tone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

const TONE_CHIP: Record<Tone, string> = {
  info: 'bg-chart-3/15 text-foreground',
  success: 'bg-success/15 text-foreground',
  warning: 'bg-warning/20 text-foreground',
  danger: 'bg-destructive/15 text-destructive',
  muted: 'bg-muted text-muted-foreground',
};

const TONE_DOT: Record<Tone, string> = {
  info: 'bg-chart-3',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
  muted: 'bg-muted-foreground',
};

export function StatusCard({
  title,
  status,
  tone = 'info',
  hint,
  actions,
  children,
}: {
  title: string;
  status?: string;
  tone?: Tone;
  hint?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-card p-3">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {status === undefined ? null : (
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${TONE_CHIP[tone]}`}
          >
            {status}
          </span>
        )}
        {actions === undefined ? null : (
          <div className="ml-auto flex flex-wrap gap-1">{actions}</div>
        )}
      </header>
      {hint === undefined ? null : (
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      )}
      {children === undefined ? null : (
        <div className="mt-2 space-y-2">{children}</div>
      )}
    </section>
  );
}

export function DateWindow({
  label,
  startDay,
  endDay,
  currentDay,
  closedLabel = 'closed',
  hint,
}: {
  label: string;
  startDay: number;
  endDay: number;
  currentDay: number;
  closedLabel?: string;
  hint?: string;
}) {
  const open = currentDay >= startDay && currentDay <= endDay;
  const remaining = endDay - currentDay;
  const span = Math.max(1, endDay - startDay);
  const elapsed = Math.min(
    100,
    Math.max(0, ((currentDay - startDay) / span) * 100),
  );
  const tone: Tone = open ? (remaining <= 3 ? 'warning' : 'success') : 'muted';
  return (
    <div className="rounded border px-2 py-1.5 text-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{label}</span>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${TONE_CHIP[tone]}`}
        >
          {open ? `${remaining} days left` : closedLabel}
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2 text-muted-foreground">
        <span className="font-mono">
          day {startDay}–{endDay}
        </span>
        <span className="tabular-nums">today {currentDay}</span>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} window`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(elapsed)}
        className="mt-1 h-1 overflow-hidden rounded bg-muted"
      >
        <div
          className={`h-full ${open ? 'bg-primary' : 'bg-muted-foreground/40'}`}
          style={{ width: `${elapsed}%` }}
        />
      </div>
      {hint === undefined ? null : (
        <p className="mt-1 text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** Countdown clocks the dashboard renders; each is a published engine window. */
export type ClockKind =
  | 'phi'
  | 'rei'
  | 'plant-back'
  | 'withdrawal'
  | 'margin-call'
  | 'insurance-window';

const CLOCK_KIND_LABEL: Record<ClockKind, string> = {
  phi: 'PHI',
  rei: 'REI',
  'plant-back': 'Plant-back',
  withdrawal: 'Withdrawal',
  'margin-call': 'Margin call',
  'insurance-window': 'Insurance window',
};

function clockUnit(unit: string, count: number): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

/**
 * One countdown clock: PHI, REI, plant-back, withdrawal, margin call or an
 * insurance window. It reads only engine-published values - `remaining` is
 * the countdown left, `interval` the clock's full length when the remaining
 * time is not published - and offers the enabling action beside it. An absent
 * countdown says Not published; it is never rendered as zero.
 */
export function Clock({
  kind,
  remaining,
  unit = 'day',
  interval,
  detail,
  action,
  label,
}: {
  kind: ClockKind;
  /** Countdown left in `unit`; undefined when the engine did not publish it. */
  remaining?: number;
  unit?: 'day' | 'hour' | 'tick';
  /** Full clock length, shown when only the interval is published. */
  interval?: number;
  detail?: string;
  /** The action that clears or resolves the clock. */
  action?: { readonly label: string; readonly onOpen: () => void };
  /** Overrides the kind's badge text, e.g. "Milk hold" for a withdrawal. */
  label?: string;
}) {
  const kindLabel = label ?? CLOCK_KIND_LABEL[kind];
  const left =
    remaining !== undefined && Number.isFinite(remaining)
      ? remaining
      : undefined;
  const full =
    interval !== undefined && Number.isFinite(interval) ? interval : undefined;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-1.5 text-xs">
      <span className="rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide">
        {kindLabel}
      </span>
      {left === undefined ? (
        <span className="text-muted-foreground">
          {full === undefined
            ? 'Not published'
            : `${clockUnit(unit, full)} interval · remaining not published`}
        </span>
      ) : left < 0 ? (
        <span className="tabular-nums text-destructive">
          {clockUnit(unit, -left)} past
        </span>
      ) : left === 0 ? (
        <span className="tabular-nums">Due now</span>
      ) : (
        <span className="tabular-nums">{clockUnit(unit, left)} left</span>
      )}
      {detail === undefined ? null : (
        <span className="text-muted-foreground">{detail}</span>
      )}
      {action === undefined ? null : (
        <button
          type="button"
          onClick={action.onOpen}
          className="fb-focus rounded border px-1.5 py-0.5 text-[11px] hover:bg-muted"
        >
          {action.label}
        </button>
      )}
    </span>
  );
}

export interface TimelineItem {
  readonly id: string;
  readonly at?: string;
  readonly title: string;
  readonly detail?: string;
  readonly tone?: Tone;
}

export function Timeline({
  items,
  emptyLabel = 'Nothing here yet.',
  label = 'Timeline',
}: {
  items: readonly TimelineItem[];
  emptyLabel?: string;
  label?: string;
}) {
  return (
    <section aria-label={label}>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">{emptyLabel}</p>
      ) : (
        <ol className="space-y-2 border-l pl-3">
          {items.map((item) => (
            <li key={item.id} className="relative text-xs">
              <span className="sr-only">{item.tone ?? 'info'}</span>
              <span
                aria-hidden="true"
                className={`absolute -left-[17px] top-1 h-2 w-2 rounded-full ${TONE_DOT[item.tone ?? 'info']}`}
              />
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-medium">{item.title}</span>
                {item.at === undefined ? null : (
                  <span className="text-muted-foreground">{item.at}</span>
                )}
              </div>
              {item.detail === undefined ? null : (
                <p className="text-muted-foreground">{item.detail}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export interface LedgerRow {
  readonly label: string;
  readonly debitCents?: number;
  readonly creditCents?: number;
  readonly balanceCents?: number;
  readonly note?: string;
}

export function LedgerTable({
  rows,
  title,
  emptyLabel = 'No entries.',
}: {
  rows: readonly LedgerRow[];
  title?: string;
  emptyLabel?: string;
}) {
  if (rows.length === 0) {
    return <p className="text-xs text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <div className="overflow-auto">
      <table className="w-full text-xs tabular-nums">
        {title === undefined ? null : (
          <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
            {title}
          </caption>
        )}
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th scope="col" className="py-1 font-medium">
              Item
            </th>
            <th scope="col" className="py-1 text-right font-medium">
              Debit
            </th>
            <th scope="col" className="py-1 text-right font-medium">
              Credit
            </th>
            <th scope="col" className="py-1 text-right font-medium">
              Balance
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={`${row.label}-${index}`}
              className="border-b border-border/50"
            >
              <th scope="row" className="py-1 text-left font-normal">
                {row.label}
                {row.note === undefined ? null : (
                  <span className="block text-[10px] text-muted-foreground">
                    {row.note}
                  </span>
                )}
              </th>
              <td className="py-1 text-right">
                {row.debitCents === undefined ? '' : money(row.debitCents)}
              </td>
              <td className="py-1 text-right">
                {row.creditCents === undefined ? '' : money(row.creditCents)}
              </td>
              <td className="py-1 text-right">
                {row.balanceCents === undefined ? '' : money(row.balanceCents)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface QueueItem {
  readonly id: string;
  readonly title: string;
  readonly status: string;
  readonly detail?: string;
  readonly tone?: Tone;
}

export function QueueBoard({
  items,
  title = 'Queue',
  onSelect,
  emptyLabel = 'Queue is empty.',
}: {
  items: readonly QueueItem[];
  title?: string;
  onSelect?: (id: string) => void;
  emptyLabel?: string;
}) {
  return (
    <div>
      <h4 className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
        {title}
      </h4>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">{emptyLabel}</p>
      ) : (
        <ol className="space-y-1">
          {items.map((item, index) => {
            const body = (
              <>
                <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] uppercase ${TONE_CHIP[item.tone ?? 'info']}`}
                >
                  {item.status}
                </span>
              </>
            );
            return (
              <li key={item.id}>
                {onSelect === undefined ? (
                  <div className="flex items-baseline gap-2 px-1 py-0.5 text-xs">
                    {body}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className="fb-focus flex w-full items-baseline gap-2 rounded px-1 py-0.5 text-left text-xs hover:bg-muted"
                  >
                    {body}
                  </button>
                )}
                {item.detail === undefined ? null : (
                  <p className="pl-7 text-[10px] text-muted-foreground">
                    {item.detail}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export interface CalendarDay {
  readonly day: number;
  readonly label: string;
  readonly marker?: string;
  readonly tone?: Tone;
}

export function CalendarStrip({
  days,
  selectedDay,
  onSelect,
  label = 'Calendar',
}: {
  days: readonly CalendarDay[];
  selectedDay?: number;
  onSelect?: (day: number) => void;
  label?: string;
}) {
  return (
    <section className="overflow-x-auto" aria-label={label}>
      <div className="flex gap-1">
        {days.map((entry) => {
          const selected = entry.day === selectedDay;
          const content = (
            <>
              <span className="text-[10px] text-muted-foreground">
                {entry.label}
              </span>
              <span className="text-xs font-semibold tabular-nums">
                {entry.day}
              </span>
              {entry.marker === undefined ? null : (
                <span
                  className={`mt-0.5 h-1 w-1 rounded-full ${TONE_DOT[entry.tone ?? 'info']}`}
                />
              )}
            </>
          );
          const className = `flex min-w-11 shrink-0 flex-col items-center rounded border px-1.5 py-1 ${
            selected ? 'border-primary bg-primary/10' : ''
          }`;
          return onSelect === undefined ? (
            <div key={entry.day} className={className}>
              {content}
            </div>
          ) : (
            <button
              key={entry.day}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(entry.day)}
              className={`${className} fb-focus hover:bg-muted`}
            >
              {content}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function EntityPicker({
  name,
  entities,
  value,
  onChange,
  disabled = false,
}: {
  name: string;
  entities: readonly { readonly value: string; readonly label: string }[];
  value?: string;
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
}) {
  if (entities.length > 20) {
    const listId = `${name}-entity-options`;
    return (
      <>
        <input
          aria-label={name}
          list={listId}
          className="fb-focus w-full rounded border bg-background px-2 py-1 text-sm"
          placeholder={`Search ${name}…`}
          value={value ?? ''}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0 ? undefined : event.target.value,
            )
          }
        />
        <datalist id={listId}>
          {entities.map((entity) => (
            <option key={entity.value} value={entity.value}>
              {entity.label}
            </option>
          ))}
        </datalist>
      </>
    );
  }
  return (
    <select
      aria-label={name}
      className="fb-focus w-full rounded border bg-background px-2 py-1 text-sm"
      value={value ?? ''}
      disabled={disabled}
      onChange={(event) =>
        onChange(
          event.target.value.length === 0 ? undefined : event.target.value,
        )
      }
    >
      <option value="">(unset)</option>
      {entities.map((entity) => (
        <option key={entity.value} value={entity.value}>
          {entity.label}
        </option>
      ))}
    </select>
  );
}

/** How a desk figure was arrived at: engine-settled, projected, or absent. */
export type KpiBasis = 'settled' | 'estimate' | 'not-published';

export interface KpiItem {
  readonly label: string;
  readonly value: ReactNode;
  readonly basis: KpiBasis;
  /** Why the value is absent, or what the estimate rests on. */
  readonly detail?: string;
}

const BASIS_LABEL: Record<KpiBasis, string> = {
  settled: 'Settled',
  estimate: 'Estimate',
  'not-published': 'Not published',
};

const BASIS_CLASS: Record<KpiBasis, string> = {
  settled: 'border-success/40 text-success',
  estimate: 'border-warning/40 text-warning',
  'not-published': 'border-border text-muted-foreground',
};

/**
 * One-word provenance for a desk figure. A number without a basis is the
 * thing this chip exists to prevent; `not-published` is a first-class state,
 * never a zero.
 */
export function BasisChip({ basis }: { basis: KpiBasis }) {
  return (
    <span
      className={`rounded-full border px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${BASIS_CLASS[basis]}`}
    >
      {BASIS_LABEL[basis]}
    </span>
  );
}

/** Compact KPI header shared by the business desks. */
export function DeskKpiHeader({ items }: { items: readonly KpiItem[] }) {
  if (items.length === 0) return null;
  return (
    <dl aria-label="Desk key figures" className="flex flex-wrap gap-2">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded border px-2.5 py-1.5"
          data-basis={item.basis}
        >
          <dt className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground">
            {item.label}
            <BasisChip basis={item.basis} />
          </dt>
          <dd className="text-sm font-semibold tabular-nums">{item.value}</dd>
          {item.detail === undefined ? null : (
            <dd className="text-[10px] text-muted-foreground">{item.detail}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
