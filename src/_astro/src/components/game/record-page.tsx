import type { ReactNode } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { RecordMetric } from '@/game/record-context';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Record page]]
export function formatField(
  key: string,
  value: string | number | boolean,
): string {
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  if (typeof value === 'number' && /pct|percent/i.test(key)) {
    return `${Math.round(value * 100) / 100}%`;
  }
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'string' && value.length === 0) return '(not set)';
  return String(value);
}

/** Raw record keys read as words; the engine key never leads a field row. */
export function fieldLabel(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  if (spaced.length === 0) return key;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function RecordPage({
  record,
  liveMetrics = [],
  actions,
}: {
  record: EntityRecordView | undefined;
  liveMetrics?: readonly RecordMetric[];
  actions?: ReactNode;
}) {
  if (record === undefined) {
    return (
      <p className="text-sm text-muted-foreground">
        Select a record on the left to see its details.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {record.label === undefined ? null : (
          <span className="text-sm font-medium">{record.label}</span>
        )}
        <Badge variant="outline">{record.kind}</Badge>
        <span
          className="font-mono text-[11px] text-muted-foreground"
          title={record.id}
        >
          {record.id}
        </span>
        {actions}
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={() => {
            void navigator.clipboard?.writeText(record.id);
          }}
        >
          Copy id
        </Button>
      </div>
      {record.carriers === undefined || record.carriers.length === 0 ? null : (
        <div
          className="flex flex-wrap items-center gap-1"
          aria-label="Record sources"
        >
          <span className="text-[11px] text-muted-foreground">Filed by</span>
          {record.carriers.map((carrier) => (
            <Badge
              key={`${carrier.field}:${carrier.targetId}`}
              variant="secondary"
              title={carrier.targetId}
            >
              {fieldLabel(carrier.field)}
            </Badge>
          ))}
        </div>
      )}
      {record.detail === undefined ? null : (
        <p className="text-xs text-muted-foreground">{record.detail}</p>
      )}
      {record.fields === undefined ? (
        <p className="text-sm text-muted-foreground">
          No scalar details were recorded for this entry.
        </p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          {Object.entries(record.fields).map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-muted-foreground">{fieldLabel(key)}</dt>
              <dd className="text-right tabular-nums">
                {formatField(key, value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {record.nested === undefined || record.nested.length === 0 ? null : (
        <div>
          <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Nested details
          </h4>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            {record.nested.map((entry) => (
              <div key={entry.field} className="contents">
                <dt className="text-muted-foreground" title={entry.recordId}>
                  {fieldLabel(entry.field)}
                </dt>
                <dd className="text-right tabular-nums">
                  {formatField(entry.field, entry.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {liveMetrics.length === 0 ? null : (
        <div>
          <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Live status
          </h4>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            {liveMetrics.map((metric) => (
              <div key={metric.label} className="contents">
                <dt className="text-muted-foreground">
                  {fieldLabel(metric.label)}
                </dt>
                <dd className="text-right tabular-nums">
                  {formatField(metric.label, metric.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
