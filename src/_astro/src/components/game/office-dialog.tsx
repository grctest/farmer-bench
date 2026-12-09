import { type ComponentType, useState } from 'react';
import type {
  EntityRecordView,
  MarketPriceView,
  SessionDetail,
  TurnContext,
} from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { summaryOf } from '@/game/format.ts';
import {
  type MentionSource,
  recordMentions,
  relatedRecords,
} from '@/game/office-links';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money, titleCase } from '@/lib/format';
import { AnimalsDesk } from './animals-desk';
import type { DeskProps } from './desk-types';
import { EquipmentDesk } from './equipment-desk';
import { FieldDesk } from './field-desk';
import { FinanceDesk } from './finance-desk';
import { HistoryDesk } from './history-desk';
import { InfoDesk } from './info-desk';
import { MarketDesk } from './market-desk';
import { PeopleDesk } from './people-desk';
import { PestDesk } from './pest-desk';
import { ProcessingDesk } from './processing-desk';
import { ProgramsDesk } from './programs-desk';
import { StorageDesk } from './storage-desk';
import { WaterDesk } from './water-desk';

interface OfficeTab {
  readonly id: string;
  readonly label: string;
  readonly kind?: RegExp;
  readonly tool?: RegExp;
}

const TABS: readonly OfficeTab[] = [
  { id: 'overview', label: 'Overview' },
  {
    id: 'fields',
    label: 'Fields',
    kind: /field|paddock|zone|stand|perennial|soil|parcel/i,
    tool: /field|crop|plant|harvest|spray|fertil|soil|irrigat|till|pasture|zone|seed/i,
  },
  {
    id: 'animals',
    label: 'Animals',
    kind: /herd|animal|housing|colony|apiary|hive|ration|health|episode|poultry|bee|livestock/i,
    tool: /livestock|herd|animal|poultry|dairy|bee|apiary|feed|water|treat|breed|colostrum|veterinar|housing|graze/i,
  },
  {
    id: 'equipment',
    label: 'Equipment',
    kind: /machine|implement|attachment|structure|bin|dryer|auction|trailer|equipment/i,
    tool: /machine|equipment|implement|tractor|combine|planter|sprayer|trailer|storage|bin|dryer|repair|service|fuel/i,
  },
  {
    id: 'people',
    label: 'People',
    kind: /worker|assignment|audit|delegation|duty|labour|labor/i,
    tool: /worker|workforce|hire|train|labor|labour|delegat|task|foreman|payroll|duty/i,
  },
  {
    id: 'money',
    label: 'Money',
    kind: /loan|credit|policy|contract|position|option|lease|application|settlement|receipt|finance|program/i,
    tool: /loan|credit|financ|insurance|policy|tax|ledger|cash|borrow|repay|program|grant|lease|rent/i,
  },
  {
    id: 'market',
    label: 'Market',
    kind: /contract|position|option|ticket|settlement|buyer|listing|market/i,
    tool: /market|sell|buy|price|contract|futures|option|hta|elevator|delivery|auction|settle|ticket/i,
  },
  {
    id: 'processing',
    label: 'Processing',
    kind: /lot|batch|line|processing|product|finished|output|shelf|cheese|butter|canning|freez|curing/i,
    tool: /process|packag|grad|milk|slaughter|value|batch|line|cheese|butter|canning|freez|curing|postharvest/i,
  },
  {
    id: 'water',
    label: 'Water',
    kind: /water|right|well|pond|ditch|culvert|lane|fence|gate|pump|generator|solar|wind|digester|energy|tile|drainage/i,
    tool: /water|irrigat|drain|fence|pump|generator|solar|wind|energy|winteris|tile|conservation|infra/i,
  },
  {
    id: 'pests',
    label: 'Pests',
    kind: /pest|weed|scout|trap|beneficial|wildlife|disease|pressure|forecast|threshold/i,
    tool: /scout|pest|weed|spray|beneficial|wildlife|trap|disease|release|threshold/i,
  },
  {
    id: 'info',
    label: 'Info',
    kind: /sensor|station|probe|subscription|forecast|trial|advice|consult|information|market_data|weather/i,
    tool: /sensor|subscription|forecast|trial|advice|consult|information|weather|data/i,
  },
  {
    id: 'storage',
    label: 'Storage',
    kind: /lot|bin|structure|receipt|dryer|inventory|warehouse/i,
    tool: /storage|store|bin|silo|lot|warehouse|dry|grain|haul|logistics/i,
  },
  {
    id: 'processing',
    label: 'Processing',
    kind: /lot|batch|line|processing|product|finished|output|shelf|cheese|butter|canning|freez|curing/i,
    tool: /process|packag|grad|milk|slaughter|value|batch|line|cheese|butter|canning|freez|curing|postharvest/i,
  },
  {
    id: 'water',
    label: 'Water & Energy',
    kind: /water|right|well|pond|ditch|culvert|lane|fence|gate|pump|generator|solar|wind|digester|energy|tile|drainage/i,
    tool: /water|irrigat|drain|fence|pump|generator|solar|wind|energy|winteris|tile|conservation|infra/i,
  },
  {
    id: 'pests',
    label: 'Pests',
    kind: /pest|weed|scout|trap|beneficial|wildlife|disease|pressure|forecast|threshold/i,
    tool: /scout|pest|weed|spray|beneficial|wildlife|trap|disease|release|threshold/i,
  },
  {
    id: 'info',
    label: 'Info',
    kind: /sensor|station|probe|subscription|forecast|trial|advice|consult|information|market_data|weather/i,
    tool: /sensor|subscription|forecast|trial|advice|consult|information|weather|data/i,
  },
  {
    id: 'history',
    label: 'History',
    kind: /./,
    tool: /./,
  },
  {
    id: 'programs',
    label: 'Programs',
    kind: /program|application|certif|lease|easement|policy|audit|chain/i,
    tool: /program|certif|compliance|application|audit|verif|lease|easement|conservation/i,
  },
  { id: 'history', label: 'History' },
  { id: 'records', label: 'All records' },
];

const DESKS: Readonly<Record<string, ComponentType<DeskProps>>> = {
  fields: FieldDesk,
  animals: AnimalsDesk,
  equipment: EquipmentDesk,
  people: PeopleDesk,
  money: FinanceDesk,
  market: MarketDesk,
  storage: StorageDesk,
  processing: ProcessingDesk,
  water: WaterDesk,
  pests: PestDesk,
  info: InfoDesk,
  programs: ProgramsDesk,
  history: HistoryDesk,
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function formatField(key: string, value: string | number | boolean): string {
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return String(value);
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function RecordDetail({
  record,
  liveMetrics,
}: {
  record: EntityRecordView | undefined;
  liveMetrics: readonly RecordMetric[];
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

function MarketBoard({
  prices,
  inventory,
  onSell,
}: {
  prices: readonly MarketPriceView[];
  inventory: ReadonlyMap<
    string,
    { quantity: number; unit: string; valueCents: number }
  >;
  onSell?: (productId: string) => void;
}) {
  return (
    <div>
      <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Market board
      </h3>
      {prices.length === 0 ? (
        <p className="text-xs text-muted-foreground">No prices reported yet.</p>
      ) : (
        <ul className="space-y-0.5 text-xs">
          {prices.map((price) => {
            const lot = inventory.get(price.productId);
            return (
              <li
                key={price.productId}
                className="flex flex-wrap items-baseline gap-2"
              >
                <span className="font-mono">{price.productId}</span>
                <span className="tabular-nums">{money(price.priceCents)}</span>
                {price.changeCents === undefined ? null : (
                  <span
                    className={
                      price.changeCents >= 0
                        ? 'text-success'
                        : 'text-destructive'
                    }
                  >
                    {price.changeCents >= 0 ? '+' : ''}
                    {money(price.changeCents)}
                  </span>
                )}
                {lot === undefined ? null : (
                  <span className="text-muted-foreground">
                    {lot.quantity} {lot.unit} · {money(lot.valueCents)}
                  </span>
                )}
                {lot === undefined || onSell === undefined ? null : (
                  <button
                    type="button"
                    className="ml-auto rounded border px-1.5 py-0.5 hover:bg-muted"
                    onClick={() => onSell(price.productId)}
                  >
                    Sell
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function RelatedRecords({
  records,
  onSelect,
}: {
  records: readonly EntityRecordView[];
  onSelect: (kind: string, id: string) => void;
}) {
  if (records.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Linked records ({records.length})
      </h3>
      <div className="flex flex-wrap gap-1">
        {records.map((record) => (
          <button
            key={`${record.kind}:${record.id}`}
            type="button"
            onClick={() => onSelect(record.kind, record.id)}
            className="rounded-full border px-2 py-0.5 text-[11px] hover:bg-muted"
          >
            {record.kind}: {record.id}
          </button>
        ))}
      </div>
    </div>
  );
}

function Mentions({ mentions }: { mentions: readonly MentionSource[] }) {
  if (mentions.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        Mentions ({mentions.length})
      </h3>
      <ul className="space-y-0.5 text-xs">
        {mentions.map((mention, index) => (
          <li key={`${mention.source}-${index}`}>
            <span className="text-muted-foreground">{mention.source}:</span>{' '}
            {mention.text.slice(0, 200)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OfficeDialog({
  open,
  context,
  detail,
  actions,
  onOpenAction,
  onOpenToolIndex,
  onClose,
}: {
  open: boolean;
  context: TurnContext | undefined;
  detail: SessionDetail | undefined;
  actions: readonly GameActionView[];
  onOpenAction: (id: string, prefill?: Record<string, unknown>) => void;
  onOpenToolIndex: () => void;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  const [tab, setTab] = useState('overview');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<
    { kind: string; id: string } | undefined
  >();
  if (!open || context === undefined) return null;
  const config = TABS.find((entry) => entry.id === tab) ?? TABS[0];
  const needle = query.trim().toLowerCase();
  const records = (context.records ?? []).filter((record) => {
    if (tab !== 'overview' && tab !== 'records' && config?.kind !== undefined) {
      return config.kind.test(record.kind);
    }
    return true;
  });
  const shown = records
    .filter(
      (record) =>
        needle === '' ||
        record.id.toLowerCase().includes(needle) ||
        (record.label ?? '').toLowerCase().includes(needle),
    )
    .slice(0, 300);
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    const list = grouped.get(record.kind) ?? [];
    list.push(record);
    grouped.set(record.kind, list);
  }
  const selectedRecord =
    selected === undefined
      ? undefined
      : (context.records ?? []).find(
          (record) =>
            record.kind === selected.kind && record.id === selected.id,
        );
  const tabActions = actions
    .filter(
      (action) =>
        tab === 'overview' ||
        tab === 'records' ||
        config?.tool === undefined ||
        config.tool.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
  const quickActions = [...tabActions]
    .sort((left, right) => {
      const leftMatch =
        Object.keys(prefillFor(left, selectedRecord)).length > 0 ? 0 : 1;
      const rightMatch =
        Object.keys(prefillFor(right, selectedRecord)).length > 0 ? 0 : 1;
      return (
        leftMatch - rightMatch ||
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label)
      );
    })
    .slice(0, 18);
  const prices = (context.marketPrices ?? []).slice(0, 10);
  const alerts = context.alerts.slice(0, 6);
  const deadlines = context.deadlines.slice(0, 6);
  const kindCounts = [...grouped.entries()]
    .map(([kind, entries]) => ({ kind, count: entries.length }))
    .sort((left, right) => right.count - left.count)
    .slice(0, 12);
  const inventory = new Map<
    string,
    { quantity: number; unit: string; valueCents: number }
  >();
  for (const raw of context.inventory) {
    const record = asRecord(raw);
    const productId = record['productId'];
    if (typeof productId !== 'string') continue;
    inventory.set(productId, {
      quantity: typeof record['quantity'] === 'number' ? record['quantity'] : 0,
      unit: typeof record['unit'] === 'string' ? record['unit'] : 'unit',
      valueCents:
        typeof record['valueCents'] === 'number' ? record['valueCents'] : 0,
    });
  }
  const allPrices = context.marketPrices ?? [];
  const ActiveDesk =
    tab === 'overview' || tab === 'records' ? undefined : DESKS[tab];
  const sellAction = actions.find((action) => /sell/i.test(action.toolName));
  const sellProductKey = sellAction?.propertyKeys.find((key) =>
    /^(product|product_id|item)$/.test(key),
  );
  const onSell =
    sellAction === undefined || sellProductKey === undefined
      ? undefined
      : (productId: string) =>
          onOpenAction(sellAction.id, { [sellProductKey]: productId });
  const related =
    selectedRecord === undefined
      ? []
      : relatedRecords(context.records, selectedRecord);
  const liveMetrics =
    selectedRecord === undefined ? [] : liveMetricsFor(selectedRecord, context);
  const mentions =
    selectedRecord === undefined
      ? []
      : recordMentions(selectedRecord, [
          ...(detail?.inbox ?? []).map((entry) => ({
            source: 'Inbox',
            text: `${entry.tool} ${entry.text}`,
          })),
          ...context.alerts.map((alert) => ({
            source: 'Alert',
            text: summaryOf(alert),
          })),
          ...context.deadlines.map((deadline) => {
            const record = asRecord(deadline);
            return {
              source: 'Deadline',
              text: `${String(record['kind'] ?? '')} ${String(
                record['id'] ?? '',
              )} ${
                Array.isArray(record['affectedIds'])
                  ? record['affectedIds'].join(' ')
                  : ''
              }`,
            };
          }),
        ]);

  return (
    <div className="fixed inset-0 z-50 bg-black/30 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Farm office"
        className="mx-auto mt-6 flex h-[88vh] w-full max-w-6xl flex-col rounded-xl border bg-background p-4 shadow-xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Farm office</h2>
            <p className="text-sm text-muted-foreground">
              Day {context.session.day} · {context.session.phase} ·{' '}
              {money(context.finance.cashCents)} cash · {context.records.length}{' '}
              records
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                setTab(entry.id);
                setSelected(undefined);
              }}
              className={`rounded border px-2 py-1 text-xs ${
                tab === entry.id
                  ? 'bg-foreground text-background'
                  : 'hover:bg-muted'
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {ActiveDesk === undefined ? (
          <div className="mt-3 grid min-h-0 flex-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <section className="flex min-h-0 flex-col rounded border">
              {tab === 'overview' ? (
                <div className="space-y-3 overflow-auto p-3 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Cash
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {money(context.finance.cashCents)}
                      </p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Debt
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {money(context.finance.debtCents)}
                      </p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Rounds left
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {context.roundBudget.left}
                      </p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-[11px] uppercase text-muted-foreground">
                        Inbox
                      </p>
                      <p className="text-lg font-semibold tabular-nums">
                        {detail?.inbox?.length ?? 0}
                      </p>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Records by kind
                    </h3>
                    <ul className="mt-1 grid grid-cols-2 gap-x-3 text-xs">
                      {kindCounts.map((entry) => (
                        <li key={entry.kind} className="flex justify-between">
                          <span>{entry.kind}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {entry.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <>
                  <div className="border-b p-2">
                    <Input
                      aria-label="Search records"
                      placeholder="Search records"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </div>
                  <div className="min-h-0 flex-1 overflow-auto p-2">
                    {grouped.size === 0 ? (
                      <p className="p-3 text-sm text-muted-foreground">
                        No records in this section yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {[...grouped.entries()].map(([kind, entries]) => (
                          <div key={kind}>
                            <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                              {titleCase(kind)} ({entries.length})
                            </h3>
                            <ul className="space-y-0.5">
                              {entries.map((record) => {
                                const active =
                                  selected?.kind === record.kind &&
                                  selected.id === record.id;
                                return (
                                  <li key={`${record.kind}:${record.id}`}>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelected({
                                          kind: record.kind,
                                          id: record.id,
                                        })
                                      }
                                      className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${
                                        active ? 'bg-muted' : ''
                                      }`}
                                    >
                                      <span className="font-mono">
                                        {record.id}
                                      </span>
                                      {record.label === undefined ? null : (
                                        <span className="text-muted-foreground">
                                          {record.label}
                                        </span>
                                      )}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>

            <section className="min-h-0 space-y-3 overflow-auto rounded border p-3">
              {tab === 'overview' ? (
                <>
                  <MarketBoard
                    prices={prices}
                    inventory={inventory}
                    {...(onSell === undefined ? {} : { onSell })}
                  />

                  <div>
                    <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Needs attention
                    </h3>
                    {alerts.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No alerts.
                      </p>
                    ) : (
                      <ul className="space-y-0.5 text-xs">
                        {alerts.map((alert, index) => (
                          <li key={`${summaryOf(alert)}-${index}`}>
                            {summaryOf(alert)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Deadlines
                    </h3>
                    {deadlines.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No deadlines.
                      </p>
                    ) : (
                      <ul className="space-y-0.5 text-xs">
                        {deadlines.map((deadline, index) => {
                          const record = asRecord(deadline);
                          return (
                            <li key={`${String(record['kind'])}-${index}`}>
                              {titleCase(String(record['kind'] ?? 'deadline'))}
                              {typeof record['daysUntil'] === 'number'
                                ? ` · in ${record['daysUntil']}d`
                                : ''}
                              {typeof record['amountCents'] === 'number'
                                ? ` · ${money(record['amountCents'])}`
                                : ''}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {tab !== 'market' ? null : (
                    <MarketBoard
                      prices={allPrices}
                      inventory={inventory}
                      {...(onSell === undefined ? {} : { onSell })}
                    />
                  )}
                  <RecordDetail
                    record={selectedRecord}
                    liveMetrics={liveMetrics}
                  />
                  {selectedRecord === undefined ? null : (
                    <>
                      <RelatedRecords
                        records={related}
                        onSelect={(kind, id) => setSelected({ kind, id })}
                      />
                      <Mentions mentions={mentions} />
                    </>
                  )}
                </>
              )}

              <div className="border-t pt-3">
                <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Actions for this section
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {quickActions.map((action) => (
                    <Button
                      key={action.id}
                      size="sm"
                      variant="outline"
                      disabled={!action.available}
                      title={action.reason ?? action.description}
                      onClick={() =>
                        onOpenAction(
                          action.id,
                          prefillFor(action, selectedRecord),
                        )
                      }
                    >
                      {action.label}
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onClick={onOpenToolIndex}>
                    More tools…
                  </Button>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className="mt-3 min-h-0 flex-1 overflow-auto">
            <ActiveDesk
              context={context}
              detail={detail}
              actions={actions}
              onOpenAction={onOpenAction}
            />
          </div>
        )}
      </div>
    </div>
  );
}
