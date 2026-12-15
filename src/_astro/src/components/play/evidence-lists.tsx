import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { money, titleCase } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Alert and Deadline Lists]]
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function pickString(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function pickNumber(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function pickStringArray(
  record: Record<string, unknown>,
  keys: readonly string[],
): readonly string[] {
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) {
      return value.filter(
        (entry): entry is string => typeof entry === 'string',
      );
    }
  }
  return [];
}

const SEVERITY_RANK: Record<string, number> = {
  critical: 0,
  high: 1,
  warning: 2,
  medium: 2,
  info: 3,
  low: 4,
};

interface AlertItem {
  readonly id: string;
  readonly message: string;
  readonly severity?: string;
  readonly enablingTool?: string;
  readonly deadlineDay?: number;
}

function toAlert(value: unknown, index: number): AlertItem {
  const record = asRecord(value);
  return {
    id: pickString(record, ['id', 'alertId']) ?? `alert-${index}`,
    message:
      pickString(record, ['message', 'summary', 'title']) ??
      JSON.stringify(record).slice(0, 200),
    ...(pickString(record, ['severity']) === undefined
      ? {}
      : { severity: pickString(record, ['severity']) }),
    ...(pickString(record, ['enablingTool']) === undefined
      ? {}
      : { enablingTool: pickString(record, ['enablingTool']) }),
    ...(pickNumber(record, ['deadlineDay']) === undefined
      ? {}
      : { deadlineDay: pickNumber(record, ['deadlineDay']) }),
  };
}

function alertCategory(alert: AlertItem): string {
  const message = alert.message.toLowerCase();
  if (/condition|service before|maintenance|repair|grounding/.test(message)) {
    return 'Maintenance';
  }
  if (/elevator|slot|market|price|buyer|delivery|booked/.test(message)) {
    return 'Markets';
  }
  if (/feed|herd|livestock|poultry|brooder|hive|colony|waterer/.test(message)) {
    return 'Livestock';
  }
  if (
    /nutrient|runoff|soil|nitrogen|field|crop|pest|weed|plant/.test(message)
  ) {
    return 'Agronomy';
  }
  if (
    /plan|compliance|filing|insurance|lease|rent|lender|tax|labour/.test(
      message,
    )
  ) {
    return 'Finance & compliance';
  }
  return 'Other';
}

function actionRank(alert: AlertItem): number {
  const severity = SEVERITY_RANK[alert.severity ?? ''] ?? 5;
  const actionable = alert.enablingTool === undefined ? 1 : 0;
  return severity * 2 + actionable;
}

function ToolChip({
  tool,
  onUseTool,
}: {
  tool: string | undefined;
  onUseTool?: (tool: string) => void;
}) {
  if (tool === undefined) return null;
  return (
    <button
      type="button"
      onClick={() => onUseTool?.(tool)}
      className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-secondary-foreground hover:bg-secondary/70"
    >
      {tool}
    </button>
  );
}

export function AlertList({
  alerts,
  onUseTool,
}: {
  alerts: readonly unknown[];
  onUseTool?: (tool: string) => void;
}) {
  const items = alerts.map(toAlert);
  const actionable = items.filter(
    (item) =>
      item.enablingTool !== undefined ||
      (SEVERITY_RANK[item.severity ?? ''] ?? 5) <= 1,
  );
  const [filter, setFilter] = useState<'actionable' | 'all'>(
    actionable.length > 0 ? 'actionable' : 'all',
  );
  const [expanded, setExpanded] = useState(false);
  const source = filter === 'actionable' ? actionable : items;
  const sorted = [...source].sort(
    (left, right) =>
      actionRank(left) - actionRank(right) ||
      left.message.localeCompare(right.message),
  );
  const visible = expanded ? sorted : sorted.slice(0, 6);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alerts</CardTitle>
        <CardDescription>
          {items.length} total · {actionable.length} actionable. Routine
          maintenance and market notices sit behind All.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setFilter('actionable')}
            className={`rounded border px-2 py-1 text-xs ${
              filter === 'actionable' ? 'bg-foreground text-background' : ''
            }`}
          >
            Actionable ({actionable.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded border px-2 py-1 text-xs ${
              filter === 'all' ? 'bg-foreground text-background' : ''
            }`}
          >
            All ({items.length})
          </button>
        </div>
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">No alerts.</p>
        ) : (
          <ul className="space-y-1">
            {visible.map((item) => (
              <li key={item.id} className="rounded border px-2 py-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.severity === undefined ? null : (
                    <Badge
                      variant={
                        (SEVERITY_RANK[item.severity] ?? 5) <= 1
                          ? 'destructive'
                          : 'outline'
                      }
                    >
                      {item.severity}
                    </Badge>
                  )}
                  <Badge variant="outline">{alertCategory(item)}</Badge>
                  {item.deadlineDay === undefined ? null : (
                    <Badge variant="outline">due day {item.deadlineDay}</Badge>
                  )}
                  <ToolChip tool={item.enablingTool} onUseTool={onUseTool} />
                </div>
                <p className="mt-1">{item.message}</p>
              </li>
            ))}
          </ul>
        )}
        {sorted.length > 6 ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'Show fewer' : `Show all ${sorted.length}`}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

interface DeadlineItem {
  readonly id: string;
  readonly kind: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntil: number;
  readonly amountCents: number | null;
  readonly enablingTool?: string;
  readonly severity?: string;
  readonly affectedIds: readonly string[];
}

function toDeadline(value: unknown, index: number): DeadlineItem {
  const record = asRecord(value);
  return {
    id: pickString(record, ['id']) ?? `deadline-${index}`,
    kind: pickString(record, ['kind']) ?? 'deadline',
    dueYearIndex: pickNumber(record, ['dueYearIndex']) ?? 0,
    dueDay: pickNumber(record, ['dueDay']) ?? 0,
    daysUntil: pickNumber(record, ['daysUntil']) ?? 0,
    amountCents: pickNumber(record, ['amountCents']) ?? null,
    ...(pickString(record, ['enablingTool']) === undefined
      ? {}
      : { enablingTool: pickString(record, ['enablingTool']) }),
    ...(pickString(record, ['severity']) === undefined
      ? {}
      : { severity: pickString(record, ['severity']) }),
    affectedIds: pickStringArray(record, ['affectedIds']),
  };
}

export function DeadlineList({
  deadlines,
  onUseTool,
}: {
  deadlines: readonly unknown[];
  onUseTool?: (tool: string) => void;
}) {
  const items = deadlines
    .map(toDeadline)
    .sort((left, right) => left.daysUntil - right.daysUntil);
  const groups = [
    { label: 'Overdue', items: items.filter((item) => item.daysUntil < 0) },
    {
      label: 'Next 7 days',
      items: items.filter((item) => item.daysUntil >= 0 && item.daysUntil <= 7),
    },
    {
      label: 'Next 30 days',
      items: items.filter((item) => item.daysUntil > 7 && item.daysUntil <= 30),
    },
    { label: 'Later', items: items.filter((item) => item.daysUntil > 30) },
  ].filter((group) => group.items.length > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Deadlines</CardTitle>
        <CardDescription>
          Opening obligations carried by the farm state: leases, filings,
          insurance, and labour. They exist before your first action.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No deadlines.</p>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="space-y-1">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {group.label}
              </h3>
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded border px-2 py-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{titleCase(item.kind)}</Badge>
                      {item.severity === undefined ? null : (
                        <Badge variant="destructive">{item.severity}</Badge>
                      )}
                      <span className="text-muted-foreground">
                        {item.daysUntil < 0
                          ? `overdue by ${Math.abs(item.daysUntil)} day(s)`
                          : `in ${item.daysUntil} day(s)`}
                      </span>
                      <span className="text-muted-foreground">
                        Y{item.dueYearIndex + 1} · day {item.dueDay}
                      </span>
                      {item.amountCents === null ? null : (
                        <span className="font-medium tabular-nums">
                          {money(item.amountCents)}
                        </span>
                      )}
                      <ToolChip
                        tool={item.enablingTool}
                        onUseTool={onUseTool}
                      />
                    </div>
                    {item.affectedIds.length === 0 ? null : (
                      <p className="mt-0.5 text-muted-foreground">
                        Affects: {item.affectedIds.join(', ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
