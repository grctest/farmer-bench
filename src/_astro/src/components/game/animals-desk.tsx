import { type KeyboardEvent, useRef, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  type HousingChoice,
  herdChoices,
  housingChoices,
} from '@/game/entity-choices';
import { asRecord } from '@/game/format.ts';
import {
  cullQuote,
  type HerdAlert,
  type HerdConditionBand,
  type HerdLine,
  type HerdSectionId,
  type HerdSnapshot,
  herdAlerts,
  herdConditionBand,
  herdLifecycle,
  herdReserveMeters,
  herdSections,
  isSaleAction,
  type LifecycleStage,
  type LinkedRow,
  productionCard,
  type ReproEntry,
  type ReserveMeter,
  rationSummary,
  reproTimeline,
  type SaleBlock,
  saleBlock,
  withdrawalClocks,
} from '@/game/herd-plan';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import { AnimalCareWizard } from './animal-care-wizard';
import type { DeskProps } from './desk-types';

const KIND =
  /herd|animal|housing|colony|apiary|hive|ration|health|episode|poultry|bee|livestock/i;
const TOOL =
  /livestock|herd|animal|poultry|dairy|bee|apiary|feed|water|treat|breed|colostrum|veterinar|housing|graze|quarantine|diagnostic|sell/i;
const CARE = /withdraw|severity|quarantin|disease|diagnos|mastitis|due/i;
const H =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const M = 'text-muted-foreground';
const ROW =
  'flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted';
const TONE: Record<string, string> = {
  warning: 'text-warning',
  danger: 'text-destructive',
  success: 'text-success',
  info: '',
  muted: 'text-muted-foreground',
};

type S = string | number | boolean;
interface E {
  readonly label: string;
  readonly value: S;
}
type Ctx = DeskProps['context'];

const scalar = (v: unknown): v is S =>
  typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';

function pick(
  r: Record<string, unknown>,
  keys: readonly string[],
): S | undefined {
  for (const k of keys) {
    const v = r[k];
    if (scalar(v) && v !== '') return v;
  }
  return undefined;
}

function num(r: Record<string, unknown>, keys: readonly string[]): number {
  const v = pick(r, keys);
  return typeof v === 'number' ? v : Number.NaN;
}

function fmt(k: string, v: S): string {
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v !== 'number') return v;
  if (/cents$/i.test(k)) return money(v);
  if (/pct|percent/i.test(k)) return `${v}%`;
  if (/temp/i.test(k)) return `${v} °C`;
  if (/kg$/i.test(k)) return `${v} kg`;
  if (/l$/i.test(k)) return `${v} L`;
  return String(v);
}

function entries(record: EntityRecordView, ctx: Ctx): E[] {
  const out: E[] = Object.entries(record.fields ?? {}).map(
    ([label, value]) => ({
      label,
      value,
    }),
  );
  for (const m of liveMetricsFor(record, ctx)) {
    if (!out.some((e) => e.label === m.label)) out.push(m);
  }
  return out;
}

function hints(list: readonly E[]): string[] {
  const out: string[] = [];
  const find = (re: RegExp) => list.find((e) => re.test(e.label));
  const v = (e: E) => fmt(e.label, e.value);
  const note = (re: RegExp, text: (e: E) => string) => {
    const e = find(re);
    if (e !== undefined) out.push(text(e));
  };
  const reserve = (name: string, empty: string) => (e: E) =>
    `${name}: ${v(e)}${typeof e.value === 'number' && e.value <= 0 ? ` - ${empty}` : ''}`;
  note(/feed(?!.*cents)/i, reserve('Feed', 'ration or restock'));
  note(/water(?!.*cents)/i, reserve('Water', 'refill troughs'));
  note(/health/i, (e) =>
    typeof e.value === 'number' && e.value < 70
      ? `Health ${e.value}% - low, consider a vet check`
      : `Health: ${v(e)}`,
  );
  note(/withdraw/i, (e) =>
    typeof e.value === 'number' && e.value > 0
      ? `Withdrawal: ${e.value} ticks left - milk and meat are held`
      : 'Withdrawal: clear',
  );
  note(/housing|shelter/i, (e) => `Housing: ${titleCase(String(e.value))}`);
  const prod = list
    .filter((e) =>
      /product|milk|egg|wool|lactation|weight|yield/i.test(e.label),
    )
    .slice(0, 3);
  if (prod.length > 0) {
    out.push(
      `Production: ${prod.map((e) => `${titleCase(e.label)} ${v(e)}`).join(' · ')}`,
    );
  }
  return out;
}

function prefill(
  action: GameActionView,
  kind: string,
  id: string,
): Record<string, unknown> {
  const base = kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = [`${base}_id`, `${base}Id`, 'herd_id', 'herdId'].find((k) =>
    action.propertyKeys.includes(k),
  );
  return key === undefined ? {} : { [key]: id };
}

const toolsOf = (actions: readonly GameActionView[]): GameActionView[] =>
  actions
    .filter((a) => TOOL.test(`${a.toolName} ${a.description}`))
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        a.label.localeCompare(b.label),
    );

function Facts({ title, rows }: { title?: string; rows: readonly E[] }) {
  if (rows.length === 0) return null;
  return (
    <div>
      {title === undefined ? null : <h4 className={H}>{title}</h4>}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        {rows.map((e, i) => (
          <div key={`${e.label}-${i}`} className="contents">
            <dt className={M}>{titleCase(e.label)}</dt>
            <dd className="text-right tabular-nums">{fmt(e.label, e.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Notes({ title, items }: { title?: string; items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      {title === undefined ? null : <h4 className={H}>{title}</h4>}
      <ul className="space-y-0.5 text-xs">
        {items.map((s, i) => (
          <li key={`${s}-${i}`}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

function LineTable({
  label,
  rows,
}: {
  label: string;
  rows: readonly HerdLine[];
}) {
  return (
    <table className="w-full text-xs">
      <caption className="sr-only">{label}</caption>
      <thead>
        <tr className="border-b text-left text-muted-foreground">
          <th scope="col" className="py-1 font-medium">
            Item
          </th>
          <th scope="col" className="py-1 text-right font-medium">
            Value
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
            </th>
            <td
              className={`py-1 text-right tabular-nums ${
                row.tone === undefined ? '' : (TONE[row.tone] ?? '')
              }`}
            >
              {row.value}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SectionBlock({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: readonly HerdLine[];
}) {
  return (
    <section aria-label={title} className="space-y-1">
      <h4 className={H}>{title}</h4>
      {rows.length === 0 ? (
        <p className={`text-xs ${M}`}>{empty}</p>
      ) : (
        <LineTable label={title} rows={rows} />
      )}
    </section>
  );
}

function LinkedBlock({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: readonly LinkedRow[];
}) {
  return (
    <section aria-label={title} className="space-y-1">
      <h4 className={H}>{title}</h4>
      {rows.length === 0 ? (
        <p className={`text-xs ${M}`}>{empty}</p>
      ) : (
        <div className="space-y-1.5">
          {rows.map((row) => (
            <div key={`${row.kind}:${row.id}`} className="rounded border p-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Badge variant="outline">{titleCase(row.kind)}</Badge>
                <span className="font-mono">{row.id}</span>
                <span className={M}>{row.label}</span>
              </div>
              {row.rows.length === 0 ? null : (
                <LineTable label={`${row.kind} ${row.id}`} rows={row.rows} />
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function SaleBlockBanner({ block }: { block: SaleBlock | undefined }) {
  if (block === undefined) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 rounded border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs">
      <Badge variant="destructive">Sale blocked</Badge>
      {block.reason}
      {block.daysRemaining === undefined
        ? null
        : `${block.daysRemaining} day(s) remaining.`}
      <span className="text-muted-foreground">
        Withdrawal clears automatically; the Health tab shows each clock.
      </span>
    </p>
  );
}

function ReserveMeters({ meters }: { meters: readonly ReserveMeter[] }) {
  return (
    <section aria-label="Reserve meters" className="space-y-1">
      <h4 className={H}>Reserve meters</h4>
      {meters.length === 0 ? (
        <p className={`text-xs ${M}`}>No feed or water reserves reported.</p>
      ) : (
        <div className="space-y-2">
          {meters.map((meter) => (
            <div key={meter.id} className="space-y-1">
              <MetricGauge
                label={`${meter.label} days remaining`}
                value={meter.days}
                max={Math.max(14, Math.ceil(meter.days))}
                unit=" d"
                tone={
                  meter.days < 1
                    ? 'danger'
                    : meter.days < 3
                      ? 'warning'
                      : 'success'
                }
              />
              <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <Badge variant={meter.estimated ? 'outline' : 'secondary'}>
                  {meter.estimated ? 'Estimate' : 'Reported'}
                </Badge>
                {meter.reserve === undefined
                  ? null
                  : `${meter.reserve} ${meter.unit} on hand ·`}
                <span>{meter.note}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ConditionGauge({ band }: { band: HerdConditionBand }) {
  const tone =
    band.tone === 'success'
      ? 'success'
      : band.tone === 'warning'
        ? 'warning'
        : band.tone === 'danger'
          ? 'danger'
          : 'default';
  return (
    <section aria-label="Condition gauge" className="space-y-1">
      <h4 className={H}>Condition</h4>
      {band.value === undefined ? (
        <p className={`text-xs ${M}`}>{band.detail}</p>
      ) : (
        <>
          <MetricGauge
            label={`Condition · ${band.label}`}
            value={band.value}
            max={100}
            tone={tone}
          />
          <p className="text-[11px] text-muted-foreground">{band.detail}</p>
        </>
      )}
    </section>
  );
}

function ReproTimeline({ items }: { items: readonly ReproEntry[] }) {
  return (
    <section aria-label="Reproduction timeline" className="space-y-1">
      <h4 className={H}>Reproduction timeline</h4>
      {items.length === 0 ? (
        <p className={`text-xs ${M}`}>
          No breeding, calving or lactation dates reported.
        </p>
      ) : (
        <ol className="space-y-1 text-xs">
          {items.map((entry, index) => (
            <li
              key={`${entry.label}-${index}`}
              className="flex flex-wrap items-baseline gap-2"
            >
              <span className="font-medium">{entry.label}</span>
              {entry.day === undefined ? null : (
                <span className="tabular-nums">day {entry.day}</span>
              )}
              {entry.daysLeft === undefined ? null : (
                <Badge
                  variant={entry.daysLeft <= 7 ? 'destructive' : 'secondary'}
                >
                  {entry.daysLeft} day(s) left
                </Badge>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function LifecycleRows({ stages }: { stages: readonly LifecycleStage[] }) {
  return (
    <section aria-label="Lifecycle" className="space-y-1">
      <h4 className={H}>Lifecycle</h4>
      {stages.length === 0 ? (
        <p className={`text-xs ${M}`}>
          No breeding, calving or lactation stage reported.
        </p>
      ) : (
        <ul className="space-y-1 text-xs">
          {stages.map((stage) => (
            <li
              key={`${stage.id}-${stage.day ?? 'current'}`}
              className="flex flex-wrap items-baseline gap-2"
            >
              <Badge
                variant={
                  stage.daysLeft !== undefined && stage.daysLeft <= 7
                    ? 'destructive'
                    : 'secondary'
                }
              >
                {stage.label}
              </Badge>
              {stage.day === undefined ? null : (
                <span className="tabular-nums">day {stage.day}</span>
              )}
              {stage.daysLeft === undefined ? null : (
                <span className="text-muted-foreground">
                  {stage.daysLeft <= 0
                    ? 'due now'
                    : `${stage.daysLeft} day(s) left`}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AlertBlock({ alerts }: { alerts: readonly HerdAlert[] }) {
  return (
    <section aria-label="Herd alerts" className="space-y-1">
      <h4 className={H}>Herd alerts</h4>
      {alerts.length === 0 ? (
        <p className={`text-xs ${M}`}>No alerts mention this herd.</p>
      ) : (
        <ul className="space-y-0.5 text-xs">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className={`flex flex-wrap items-baseline gap-2 ${TONE[alert.tone] ?? ''}`}
            >
              <span>{alert.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function fieldLabel(key: string): string {
  return titleCase(
    key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' '),
  );
}

function herdHistory(
  records: Ctx['records'],
  herdId: string,
): readonly LinkedRow[] {
  return records.flatMap((record) => {
    const linked =
      record.id === herdId ||
      record.links?.includes(herdId) === true ||
      Object.entries(record.fields ?? {}).some(
        ([key, value]) => /id/i.test(key) && String(value) === herdId,
      );
    if (!linked) return [];
    const rows: HerdLine[] = Object.entries(record.fields ?? {})
      .filter(([key, value]) => !(/id/i.test(key) && String(value) === herdId))
      .map(([key, value]) => ({
        label: fieldLabel(key),
        value: fmt(key, value),
      }));
    return [
      {
        id: record.id,
        kind: record.kind,
        label: record.label ?? record.kind,
        rows,
      },
    ];
  });
}

const HERD_TABS = [
  {
    id: 'home',
    label: 'Home',
    hint: 'Housing, condition gauge and feed/water reserve meters.',
  },
  {
    id: 'feed',
    label: 'Feed',
    hint: 'Ration records plus feed and water days remaining.',
  },
  {
    id: 'health',
    label: 'Health',
    hint: 'Withdrawal clocks, sale blocks and herd alerts.',
  },
  {
    id: 'breeding',
    label: 'Breeding',
    hint: 'Reproduction timeline and the current lifecycle stage.',
  },
  {
    id: 'sell',
    label: 'Sell',
    hint: 'Cull quote and whether a sale is blocked right now.',
  },
  {
    id: 'history',
    label: 'History',
    hint: 'Every linked record that references this herd.',
  },
] as const;

type HerdTabId = (typeof HERD_TABS)[number]['id'];

function HerdPage({
  herd,
  housings,
  records,
  alerts,
  currentDay,
  onClose,
}: {
  herd: HerdSnapshot;
  housings: readonly HousingChoice[];
  records: Ctx['records'];
  alerts: Ctx['alerts'];
  currentDay: number;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<HerdTabId>('home');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sections = herdSections(herd, housings, records);
  const timeline = reproTimeline(herd, currentDay);
  const production = productionCard(herd);
  const quotes = cullQuote(records, herd.id);
  const rations = rationSummary(records, herd.id);
  const clocks = withdrawalClocks(herd, records);
  const block = saleBlock(herd, records);
  const alertLines = herdAlerts(alerts, herd.id);
  const condition = herdConditionBand(herd);
  const reserves = herdReserveMeters(herd);
  const lifecycle = herdLifecycle(herd, currentDay);
  const history = herdHistory(records, herd.id);
  const activeTab = HERD_TABS.find((entry) => entry.id === tab);
  const productionRows: HerdLine[] = [
    ...(production.productUnits === undefined
      ? []
      : [{ label: 'Product units', value: production.productUnits }]),
    ...(production.avgWeightKg === undefined
      ? []
      : [{ label: 'Avg weight', value: production.avgWeightKg }]),
    ...(production.lactationDay === undefined
      ? []
      : [{ label: 'Lactation day', value: production.lactationDay }]),
  ];
  const clockRows: HerdLine[] = clocks.map((clock) => ({
    label: clock.label,
    value: `${clock.days} ${/tick/i.test(clock.label) ? 'tick(s)' : 'day(s)'}`,
    tone: clock.days > 0 ? 'warning' : 'success',
  }));
  const section = (id: HerdSectionId) => {
    const found = sections.find((entry) => entry.id === id);
    return found === undefined ? null : (
      <SectionBlock
        title={found.title}
        empty={`No ${found.title.toLowerCase()} values reported.`}
        rows={found.rows}
      />
    );
  };
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = HERD_TABS.findIndex((entry) => entry.id === tab);
    let next: number | undefined;
    if (event.key === 'ArrowRight') {
      next = (index + 1) % HERD_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + HERD_TABS.length) % HERD_TABS.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = HERD_TABS.length - 1;
    }
    if (next === undefined) return;
    const target = HERD_TABS[next];
    if (target === undefined) return;
    event.preventDefault();
    setTab(target.id);
    tabRefs.current[next]?.focus();
  };
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Herd page</CardTitle>
          <span className="font-mono text-sm">{herd.id}</span>
          {herd.species === undefined ? null : (
            <Badge variant="outline">{titleCase(herd.species)}</Badge>
          )}
          <Button
            size="sm"
            variant="outline"
            className="ml-auto"
            onClick={onClose}
          >
            Close herd page
          </Button>
        </div>
        <div
          role="tablist"
          aria-label="Herd page sections"
          className="flex flex-wrap gap-1"
        >
          {HERD_TABS.map((entry, index) => {
            const selected = entry.id === tab;
            return (
              <button
                key={entry.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                id={`herd-tab-${entry.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`herd-panel-${entry.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(entry.id)}
                onKeyDown={onTabKeyDown}
                className={`fb-focus rounded border px-2 py-1 text-xs ${
                  selected ? 'bg-foreground text-background' : 'hover:bg-muted'
                }`}
              >
                {entry.label}
              </button>
            );
          })}
        </div>
        {activeTab === undefined ? null : (
          <p id={`herd-hint-${herd.id}`} className={`text-xs ${M}`}>
            {activeTab.hint}
          </p>
        )}
        <div
          id={`herd-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`herd-tab-${tab}`}
          aria-describedby={`herd-hint-${herd.id}`}
          className="space-y-3"
        >
          {tab === 'home' ? (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <ConditionGauge band={condition} />
                <ReserveMeters meters={reserves} />
              </div>
              {section('housing')}
              {section('production')}
              <SectionBlock
                title="Production card"
                empty="No product units, weight or lactation day reported."
                rows={productionRows}
              />
            </>
          ) : tab === 'feed' ? (
            <>
              {section('feed')}
              <ReserveMeters meters={reserves} />
              <LinkedBlock
                title="Ration summary"
                empty="No ration or feed records reference this herd."
                rows={rations}
              />
            </>
          ) : tab === 'health' ? (
            <>
              <SaleBlockBanner block={block} />
              {section('health')}
              <SectionBlock
                title="Withdrawal clocks"
                empty="No withdrawal clocks reported."
                rows={clockRows}
              />
              <AlertBlock alerts={alertLines} />
            </>
          ) : tab === 'breeding' ? (
            <>
              {section('reproduction')}
              <div className="grid gap-3 md:grid-cols-2">
                <ReproTimeline items={timeline} />
                <LifecycleRows stages={lifecycle} />
              </div>
            </>
          ) : tab === 'sell' ? (
            <>
              {block === undefined ? (
                <p className="text-xs text-success">
                  No sale block: sale actions are open for this herd.
                </p>
              ) : (
                <SaleBlockBanner block={block} />
              )}
              <LinkedBlock
                title="Cull quote"
                empty="No sale quote references this herd."
                rows={quotes}
              />
            </>
          ) : (
            <LinkedBlock
              title="Linked records"
              empty="No records reference this herd."
              rows={history}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function herdsOf(ctx: Ctx, tools: readonly GameActionView[]) {
  const names = new Map<string, string>();
  for (const row of ctx.housings.map(asRecord)) {
    const id = pick(row, ['housingId', 'id']);
    if (typeof id === 'string') {
      names.set(id, String(pick(row, ['name', 'kind']) ?? id));
    }
  }
  return ctx.herds.map(asRecord).flatMap((row) => {
    const id = String(pick(row, ['id', 'herdId']) ?? '');
    if (id === '') return [];
    const facts: E[] = Object.entries(row)
      .filter(([, v]) => scalar(v))
      .map(([label, value]) => ({ label, value: value as S }));
    for (const r of ctx.records) {
      if (r.id === id || Object.values(r.fields ?? {}).some((v) => v === id)) {
        facts.push(...entries(r, ctx));
      }
    }
    const list = [...new Set(hints(facts))].slice(0, 4);
    const health = num(row, ['healthPct']);
    const head = num(row, ['head', 'headCount', 'animals']);
    const housingId = String(pick(row, ['housingId']) ?? '');
    const shelter = pick(row, ['housing', 'shelterKind']);
    const snapshot = { ...(row as unknown as HerdSnapshot), id };
    const block = saleBlock(snapshot, ctx.records);
    return [
      {
        id,
        species: String(
          pick(row, ['speciesId', 'species', 'kind', 'type']) ?? 'unknown',
        ),
        head: Number.isFinite(head) ? head : 0,
        housingId,
        housing:
          names.get(housingId) ??
          (typeof shelter === 'string' ? titleCase(shelter) : 'Unassigned'),
        care:
          (Number.isFinite(health) && health < 70) ||
          num(row, ['feedReserveKg']) <= 0 ||
          num(row, ['waterReserveL']) <= 0 ||
          list.some((h) => CARE.test(h)),
        hints: list,
        ...(block === undefined ? {} : { saleBlock: block }),
        actions: tools
          .filter((a) => Object.keys(prefill(a, 'herd', id)).length > 0)
          .filter((a) => block === undefined || !isSaleAction(a.id))
          .slice(0, 3),
      },
    ];
  });
}

function Detail({ selected, ctx }: { selected?: EntityRecordView; ctx: Ctx }) {
  if (selected === undefined) {
    return (
      <p className={`text-sm ${M}`}>
        Select a herd, housing, or health record to see its details.
      </p>
    );
  }
  const fields: E[] = Object.entries(selected.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const live = liveMetricsFor(selected, ctx);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{selected.kind}</Badge>
        <span className="font-mono text-sm">{selected.id}</span>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          aria-label={`Copy id ${selected.id}`}
          onClick={() => void navigator.clipboard?.writeText(selected.id)}
        >
          Copy id
        </Button>
      </div>
      {selected.detail === undefined ? null : (
        <p className={`text-xs ${M}`}>{selected.detail}</p>
      )}
      <Facts rows={fields} />
      <Facts title="Live status" rows={live} />
      <Notes title="Animal notes" items={hints([...fields, ...live])} />
    </div>
  );
}

export function AnimalsDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [careOpen, setCareOpen] = useState(false);
  const [herdPageId, setHerdPageId] = useState<string | undefined>();
  const tools = toolsOf(actions);
  const herds = herdsOf(context, tools);
  const herdList = herdChoices(context);
  const housingList = housingChoices(context);
  const herdProfiles: HerdSnapshot[] = context.herds.map((raw, index) => {
    const row = asRecord(raw);
    const base = herdList[index];
    const id = String(
      pick(row, ['id', 'herdId']) ?? base?.id ?? `herd-${index + 1}`,
    );
    return { ...(base ?? { id, flags: [] }), ...row, id };
  });
  const openHerd = herdProfiles.find((herd) => herd.id === herdPageId);
  const head = herds.reduce((sum, h) => sum + h.head, 0);
  const species = new Set(herds.map((h) => h.species)).size;
  const capacity = context.housings.map(asRecord).reduce((sum, row) => {
    const v = pick(row, ['capacityHead']);
    return sum + (typeof v === 'number' ? v : 0);
  }, 0);
  const care = herds.filter((h) => h.care).length;
  const chips = [
    ['Herds', herds.length],
    ['Total head', head],
    ['Species', species],
    ['Housing capacity', capacity],
  ] as const;
  const gauges = context.housings.map(asRecord).flatMap((row) => {
    const id = String(pick(row, ['housingId', 'id']) ?? '');
    const cap = num(row, ['capacityHead']);
    if (id === '' || !Number.isFinite(cap) || cap <= 0) return [];
    const assigned = herds
      .filter((h) => h.housingId === id)
      .reduce((sum, h) => sum + h.head, 0);
    return [
      { id, name: String(pick(row, ['name', 'kind']) ?? id), cap, assigned },
    ];
  });
  const animals = context.records.filter((r) => KIND.test(r.kind));
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const r of animals) {
    const hay =
      `${r.kind} ${r.id} ${r.label ?? ''} ${r.detail ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(r.kind, [...(grouped.get(r.kind) ?? []), r]);
  }
  const quick = tools.slice(0, 16);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <h2 className="mr-auto text-lg font-semibold">Animals</h2>
        {chips.map(([label, value]) => (
          <Badge key={label} variant="secondary">
            {label} {value}
          </Badge>
        ))}
        <Badge variant={care > 0 ? 'destructive' : 'secondary'}>
          Needs care {care}
        </Badge>
      </div>

      {careOpen ? (
        <AnimalCareWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setCareOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setCareOpen(true)}>
            Guided care
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Herd board</CardTitle>
            {herds.length === 0 ? (
              <p className={`text-sm ${M}`}>No herds on the farm yet.</p>
            ) : (
              herds.map((herd) => (
                <Card
                  key={herd.id}
                  size="sm"
                  role="group"
                  aria-label={`Herd ${herd.id}`}
                >
                  <CardContent className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm">
                      <span className="font-mono">{herd.id}</span>
                      <Badge variant="outline">{titleCase(herd.species)}</Badge>
                      <Badge variant="secondary">{herd.head} head</Badge>
                      {herd.care ? (
                        <Badge variant="destructive">Care</Badge>
                      ) : null}
                    </div>
                    <p className={`text-xs ${M}`}>Housing: {herd.housing}</p>
                    {herd.saleBlock === undefined ? null : (
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-destructive">
                        <Badge variant="destructive">Sale blocked</Badge>
                        {herd.saleBlock.reason}
                        {herd.saleBlock.daysRemaining === undefined
                          ? ''
                          : ` ${herd.saleBlock.daysRemaining} day(s) remaining.`}
                      </p>
                    )}
                    <Notes items={herd.hints} />
                    <div className="flex flex-wrap gap-1">
                      <Button
                        size="sm"
                        variant={
                          herdPageId === herd.id ? 'secondary' : 'outline'
                        }
                        aria-pressed={herdPageId === herd.id}
                        aria-label={`Open herd page for ${herd.id}`}
                        onClick={() => setHerdPageId(herd.id)}
                      >
                        Herd page
                      </Button>
                      {herd.actions.map((a) => (
                        <Button
                          key={`${herd.id}-${a.id}`}
                          size="sm"
                          variant="outline"
                          disabled={!a.available}
                          title={a.reason ?? a.description}
                          aria-label={`${a.label} for herd ${herd.id}`}
                          onClick={() =>
                            onOpenAction(a.id, prefill(a, 'herd', herd.id))
                          }
                        >
                          {a.label}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Housing capacity</CardTitle>
            {gauges.length === 0 ? (
              <p className={`text-sm ${M}`}>No housing capacity reported.</p>
            ) : (
              gauges.map((g) => {
                const pct = Math.round((g.assigned / g.cap) * 100);
                const variant =
                  pct > 100
                    ? 'destructive'
                    : pct >= 90
                      ? 'secondary'
                      : 'outline';
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium">{g.name}</span>
                      <span className={`ml-auto tabular-nums ${M}`}>
                        {g.assigned}/{g.cap} head
                      </span>
                      <Badge variant={variant}>
                        {pct > 100 ? 'Over capacity' : `${pct}%`}
                      </Badge>
                    </div>
                    <Progress
                      value={g.assigned}
                      max={g.cap}
                      aria-label={`${g.name} head occupancy`}
                    />
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {openHerd === undefined ? null : (
        <HerdPage
          key={openHerd.id}
          herd={openHerd}
          housings={housingList}
          records={context.records}
          alerts={context.alerts}
          currentDay={context.session.day}
          onClose={() => setHerdPageId(undefined)}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Livestock records</CardTitle>
            <Input
              aria-label="Search livestock records"
              placeholder="Search herds, housing, health…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${M}`}>
                No livestock records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, records]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={H}>
                      {titleCase(kind)} ({records.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {records.map((r) => (
                        <li key={`${r.kind}:${r.id}`}>
                          <button
                            type="button"
                            aria-pressed={
                              selected?.kind === r.kind && selected.id === r.id
                            }
                            onClick={() => setSelected(r)}
                            className={ROW}
                          >
                            <span className="font-mono">{r.id}</span>
                            {r.label === undefined ? null : (
                              <span className={M}>{r.label}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Record page</CardTitle>
            <Detail selected={selected} ctx={context} />
            <div className="space-y-1.5 border-t pt-3">
              <h4 className={H}>Quick actions</h4>
              <div className="flex flex-wrap gap-1.5">
                {quick.map((a) => (
                  <Button
                    key={a.id}
                    size="sm"
                    variant="outline"
                    disabled={!a.available}
                    title={a.reason ?? a.description}
                    onClick={() =>
                      onOpenAction(
                        a.id,
                        selected === undefined
                          ? {}
                          : prefill(a, selected.kind, selected.id),
                      )
                    }
                  >
                    {a.label}
                  </Button>
                ))}
                {quick.length === 0 ? (
                  <p className={`text-sm ${M}`}>
                    No livestock actions are available right now.
                  </p>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
