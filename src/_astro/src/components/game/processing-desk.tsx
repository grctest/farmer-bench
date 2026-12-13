import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { liveMetricsFor } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { ProcessingBatchWizard } from './processing-batch-wizard';

const PROCESSING_KIND =
  /lot|batch|line|processing|product|finished|output|shelf|cheese|butter|canning|freez|curing/i;
const PROCESSING_TOOL =
  /process|packag|grad|milk|slaughter|value|batch|line|cheese|butter|canning|freez|curing|postharvest/i;
const DONE = /finished|output|product|cheese|butter|canning|freez|curing/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const INACTIVE = /^(no|none|false|clear|released|0)$/i;

type Fact = string | number | boolean;
type FactMap = Readonly<Record<string, Fact>>;
type Entry = { readonly label: string; readonly value: Fact };

const copyId = (id: string) => void navigator.clipboard?.writeText(id);

function formatValue(key: string, value: Fact): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent|moisture/i.test(key)) return `${value}%`;
  if (/temp/i.test(key)) return `${value} °C`;
  if (/shelf|day/i.test(key)) return `${value} days`;
  if (/kg$/i.test(key)) return `${value} kg`;
  return String(value);
}

function factValue(facts: FactMap, keys: readonly string[]) {
  return keys.map((key) => facts[key]).find((value) => value !== undefined);
}

const activeFlag = (value: Fact | undefined): boolean =>
  value === true ||
  (typeof value === 'number' && value > 0) ||
  (typeof value === 'string' && value.length > 0 && !INACTIVE.test(value));

const isHeld = (facts: FactMap) =>
  Object.entries(facts).some(
    ([key, value]) => /hold|withdraw|quarantin/i.test(key) && activeFlag(value),
  );

function factsFor(
  record: EntityRecordView | undefined,
  context: DeskProps['context'],
): FactMap {
  if (record === undefined) return {};
  const facts: Record<string, Fact> = {};
  for (const m of liveMetricsFor(record, context)) facts[m.label] = m.value;
  for (const [k, v] of Object.entries(record.fields ?? {})) facts[k] ??= v;
  return facts;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = action.propertyKeys.find((entry) =>
    [`${base}_id`, `${base}Id`, 'lot_id', 'batch_id', 'line_id'].includes(
      entry,
    ),
  );
  return key === undefined ? {} : { [key]: record.id };
}

function FieldList({ entries }: { entries: readonly Entry[] }) {
  if (entries.length === 0) return null;
  return (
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
  );
}

function ProcessingHints({ facts }: { facts: FactMap }) {
  const rows: readonly (readonly [string, Fact | undefined])[] = [
    ['Grade', factValue(facts, ['grade', 'qualityGrade'])],
    ['Shelf life', factValue(facts, ['shelfLifeDays', 'shelfLife'])],
    ['Moisture', factValue(facts, ['moisturePct', 'moisture'])],
    ['Temperature', factValue(facts, ['temperatureC', 'temperature'])],
    ['Output product', factValue(facts, ['outputProductId', 'outputProduct'])],
    ['Line', factValue(facts, ['lineId', 'line'])],
    ['Batch', factValue(facts, ['batchId', 'batch'])],
  ];
  const hints = rows.flatMap(([label, value]) =>
    value === undefined ? [] : [`${label}: ${formatValue(label, value)}.`],
  );
  const flagHint = (label: string, keys: readonly string[]) => {
    const value = factValue(facts, keys);
    if (value === undefined || !activeFlag(value)) return;
    const text =
      value === true
        ? 'release before sale'
        : formatValue(keys[0] ?? '', value);
    hints.push(`${label}: ${text}.`);
  };
  flagHint('On hold', ['holdReason', 'hold', 'onHold', 'held']);
  flagHint('Withdrawal', ['withdrawalDays', 'withdrawalRemainingDays']);
  if (hints.length === 0) {
    hints.push('No processing details recorded for this record.');
  }
  return (
    <div>
      <h4 className={HEADING}>Processing hints</h4>
      <ul className="space-y-0.5 text-xs">
        {hints.map((hint) => (
          <li key={hint}>{hint}</li>
        ))}
      </ul>
    </div>
  );
}

export function ProcessingDesk(props: DeskProps) {
  const { context, actions, onOpenAction: open } = props;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView>();
  const [wizardOpen, setWizardOpen] = useState(false);
  const records = context.records.filter((r) => PROCESSING_KIND.test(r.kind));
  const inventoryValueCents = context.inventory.reduce<number>((total, raw) => {
    const value = asRecord(raw)['valueCents'];
    return total + (typeof value === 'number' ? value : 0);
  }, 0);
  const finishedLots = records.filter((r) => DONE.test(r.kind)).length;
  const heldLots = records.filter((r) => isHeld(factsFor(r, context))).length;
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of records) {
    const hay = `${record.kind} ${record.id} ${record.label ?? ''}`;
    if (needle !== '' && !hay.toLowerCase().includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const fieldEntries = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const liveMetrics = selected ? liveMetricsFor(selected, context) : [];
  const facts = factsFor(selected, context);
  const quickActions = actions
    .filter((action) =>
      PROCESSING_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      {wizardOpen ? (
        <ProcessingBatchWizard
          context={context}
          actions={actions}
          onOpenAction={open}
          onClose={() => setWizardOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            Guided batch
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">Processing records: {records.length}</Badge>
        <Badge variant="secondary">Finished lots: {finishedLots}</Badge>
        <Badge variant="secondary">
          Inventory value: {money(inventoryValueCents)}
        </Badge>
        <Badge variant={heldLots > 0 ? 'destructive' : 'secondary'}>
          Held / withdrawal: {heldLots}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Processing records</CardTitle>
            <Input
              aria-label="Search processing records"
              placeholder="Search lots, batches, lines, products…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No processing records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <div key={kind}>
                    <h3 className={HEADING}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={record === selected}
                            onClick={() => setSelected(record)}
                            className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                          >
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Record details</CardTitle>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a record on the left to see its details.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy id ${selected.id}`}
                    onClick={() => copyId(selected.id)}
                  >
                    Copy id
                  </Button>
                </div>
                <FieldList entries={fieldEntries} />
                {liveMetrics.length === 0 ? null : (
                  <div>
                    <h4 className={HEADING}>Live status</h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                <ProcessingHints facts={facts} />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Quick actions</CardTitle>
          <div className="flex flex-wrap gap-1.5">
            {quickActions.map((action) => (
              <Button
                key={action.id}
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                onClick={() => open(action.id, prefillFor(action, selected))}
              >
                {action.label}
              </Button>
            ))}
            {quickActions.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No processing actions are available right now.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
