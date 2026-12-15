import type { ReactNode } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { RecordMetric } from '@/game/record-context';
import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Record page]]
export function formatField(
  key: string,
  value: string | number | boolean,
): string {
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return String(value);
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
        <Badge variant="outline">{record.kind}</Badge>
        <span className="font-mono text-sm">{record.id}</span>
        {record.label === undefined ? null : (
          <span className="text-sm text-muted-foreground">{record.label}</span>
        )}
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
              <dt className="text-muted-foreground">{key}</dt>
              <dd className="text-right tabular-nums">
                {formatField(key, value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {liveMetrics.length === 0 ? null : (
        <div>
          <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Live status
          </h4>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            {liveMetrics.map((metric) => (
              <div key={metric.label} className="contents">
                <dt className="text-muted-foreground">{metric.label}</dt>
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
