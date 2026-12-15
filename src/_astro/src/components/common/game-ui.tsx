import type { ReactNode } from 'react';
import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Game UI Primitives]]
type Mode = 'guided' | 'manual' | 'ai';

const MODE_CLASSES: Record<Mode, string> = {
  guided: 'border-primary/40 bg-primary/10 text-foreground',
  manual: 'border-border bg-secondary text-secondary-foreground',
  ai: 'border-chart-3/50 bg-chart-3/10 text-foreground',
};

export function ModeBadge({ mode, label }: { mode: Mode; label?: string }) {
  const text =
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

type RiskLevel = 'info' | 'low' | 'medium' | 'high' | 'critical';

const RISK_CLASSES: Record<RiskLevel, string> = {
  info: 'bg-chart-3/15 text-foreground',
  low: 'bg-success/15 text-foreground',
  medium: 'bg-warning/20 text-foreground',
  high: 'bg-destructive/15 text-destructive',
  critical: 'bg-destructive text-white',
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${RISK_CLASSES[level]}`}
    >
      {level}
    </span>
  );
}

const SEVERITY_LEVEL: Record<string, RiskLevel> = {
  low: 'low',
  medium: 'medium',
  high: 'high',
  critical: 'critical',
};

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
  const level =
    severity === undefined ? undefined : (SEVERITY_LEVEL[severity] ?? 'info');
  return (
    <div className="rounded border px-2 py-1 text-xs">
      <div className="flex flex-wrap items-baseline gap-1.5">
        {level === undefined ? null : <RiskBadge level={level} />}
        {id === undefined ? null : (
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
            <span className="rounded border px-1.5 py-0.5 font-mono">
              {enablingTool}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onOpenTool(enablingTool)}
              className="fb-focus rounded border px-1.5 py-0.5 font-mono hover:bg-muted"
            >
              Open {enablingTool}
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
              className="fb-focus rounded-full border px-1.5 py-0.5 hover:bg-muted disabled:opacity-60"
            >
              Open {link.kind}: {link.id}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function MetricGauge({
  label,
  value,
  max = 100,
  unit = '%',
  tone = 'default',
  min,
  target,
  estimate = false,
}: {
  label: string;
  value: number;
  max?: number;
  unit?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  /** Optional lower anchor drawn as a named marker, e.g. wilting point. */
  min?: number;
  /** Optional engine target drawn as a named marker, never a UI guess. */
  target?: number;
  /** Tags the reading as an estimate rather than a settled value. */
  estimate?: boolean;
}) {
  const accent =
    tone === 'danger'
      ? 'accent-destructive'
      : tone === 'warning'
        ? 'accent-warning'
        : tone === 'success'
          ? 'accent-success'
          : 'accent-foreground';
  const safeMax = Math.max(1, max);
  const markers = [
    min === undefined ? undefined : `min ${min}${unit}`,
    target === undefined ? undefined : `target ${target}${unit}`,
  ].filter((marker): marker is string => marker !== undefined);
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          {value}
          {unit}
          {estimate ? (
            <span
              className="ml-1 border-b border-dotted text-[10px] uppercase text-muted-foreground"
              title="Estimate, not a settled reading"
            >
              est.
            </span>
          ) : null}
        </span>
      </div>
      <progress
        aria-label={label}
        aria-valuetext={`${value}${unit} of ${safeMax}${
          markers.length === 0 ? '' : ` (${markers.join(', ')})`
        }${estimate ? ' estimate' : ''}`}
        className={`h-1.5 w-full overflow-hidden rounded ${accent}`}
        value={value}
        max={safeMax}
      />
      {markers.length === 0 ? null : (
        <div className="mt-0.5 flex justify-between text-[10px] text-muted-foreground">
          <span>{min === undefined ? '' : `min ${min}${unit}`}</span>
          <span>{target === undefined ? '' : `target ${target}${unit}`}</span>
        </div>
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

export type MoneyState = 'estimate' | 'settled' | 'range';

export function MoneyValue({
  cents,
  state = 'settled',
}: {
  cents: number;
  state?: MoneyState;
}) {
  return (
    <span className="tabular-nums">
      {state === 'estimate' ? '~' : ''}
      {money(cents)}
      {state === 'estimate' ? (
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
