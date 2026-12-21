import type { ReactNode } from 'react';
import { ApiClientError } from '@/api/client';
import { explainCode } from '@/game/language';

// @lat: [[web-client#Web client#Components#Shared Page States]]
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description === undefined ? null : (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions}
    </div>
  );
}

const SKELETON_WIDTHS = ['w-3/4', 'w-full', 'w-2/3', 'w-5/6'] as const;

export function LoadingState({
  label = 'Loading',
  rows = 3,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div role="status" aria-label={label} className="space-y-2">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className={`h-4 animate-pulse rounded bg-muted ${
            SKELETON_WIDTHS[index % SKELETON_WIDTHS.length]
          }`}
        />
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint === undefined ? null : (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed p-6 text-center">
      <p className="text-sm font-medium">{title}</p>
      {description === undefined ? null : (
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      )}
      {action === undefined ? null : <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  if (error === undefined) return null;
  const message =
    error instanceof ApiClientError
      ? `${error.message} (${error.code}, ${error.requestId})`
      : error instanceof Error
        ? error.message
        : String(error);
  // The registered code already has a plain sentence; show it rather than
  // making the player parse the code.
  const plain =
    error instanceof ApiClientError ? explainCode(error.code) : undefined;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-2 text-sm text-destructive"
    >
      <span>
        {message}
        {plain === undefined ? null : (
          <span className="block text-xs text-muted-foreground">{plain}</span>
        )}
      </span>
      {onRetry === undefined ? null : (
        <button
          type="button"
          onClick={onRetry}
          className="rounded border border-destructive/40 px-2 py-0.5 text-xs hover:bg-destructive/10"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function KeyValueRows({
  rows,
}: {
  rows: readonly {
    readonly label: string;
    readonly value: ReactNode;
    readonly mono?: boolean;
  }[];
}) {
  return (
    <dl className="space-y-1 text-sm">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-baseline justify-between gap-4"
        >
          <dt className="text-muted-foreground">{row.label}</dt>
          <dd className={row.mono === true ? 'font-mono text-xs' : ''}>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
