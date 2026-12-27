import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useRef,
  useState,
} from 'react';
import {
  List,
  type ListImperativeAPI,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { isDefined } from 'remeda';
import { match } from 'ts-pattern';
import type { EntityRecordView, PondView, TurnContext } from '@/api/types.ts';
import { Clock, MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import type {
  NegotiationDeskView,
  PastureDeskView,
  PastureLeaseView,
  PasturePaddockView,
  PastureStockingView,
  SpeciesChoresDeskView,
} from '@/game/desk-views';
import {
  type HousingChoice,
  herdChoices,
  housingChoices,
} from '@/game/entity-choices';
import {
  batchEntityLabel,
  fieldEntityLabel,
  herdEntityLabel,
  toolCapabilityLabel,
} from '@/game/entity-label';
import { asRecord } from '@/game/format.ts';
import { GLOSSARY } from '@/game/glossary';
import {
  cullQuote,
  eggLayReadout,
  flockReadout,
  flyRiskBandWord,
  type HerdAlert,
  type HerdCareRow,
  type HerdConditionBand,
  type HerdLine,
  type HerdSectionId,
  type HerdSnapshot,
  type HerdTabId,
  herdAlerts,
  herdCareRows,
  herdConditionBand,
  herdLifecycle,
  herdReserveMeters,
  herdSections,
  herdTabsFor,
  isSaleAction,
  type LifecycleStage,
  type LinkedRow,
  milkHoldReadout,
  milkReadout,
  mineralReadout,
  nutritionReadout,
  poultryBatchTimeline,
  productionCard,
  type ReproEntry,
  type ReserveMeter,
  rationLines,
  rationReadout,
  rationSummary,
  reproTimeline,
  saleBlock,
  saleGate,
  speciesHeaderFacts,
  speciesModule,
  speciesSellable,
  standstillReadout,
  treatmentClocks,
  welfareReadout,
  withdrawalClocks,
  woolReadout,
} from '@/game/herd-plan';
import { explainCode } from '@/game/language';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import { AnimalCareWizard } from './animal-care-wizard';
import type { DeskProps } from './desk-types';
import { SaleGateBanner } from './sale-gate-banner';

// @lat: [[web-client#Web client#Components#Animals desk]]
const KIND =
  /herd|animal|housing|colony|apiary|hive|ration|health|episode|poultry|bee|livestock/i;

type HerdWorkView = NonNullable<NonNullable<TurnContext['desks']>['herdWork']>;

const FRIDGE_TARGET_C = 4;
const FRIDGE_EXCURSION_C = 9;

/**
 * Mustered herd work as the wire publishes it: booked sessions with their day
 * and cost, the vaccine cold chain and drench resistance. The enabling action
 * stays the specialist `manage_herd_work` tool, opened from here.
 */
function HerdWorkCard({
  work,
  actions,
  onOpenAction,
}: {
  work: HerdWorkView;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const open = work.sessions.filter((session) => !session.complete);
  const workActions = actions.filter(
    (action) =>
      action.toolName === 'manage_herd_work' ||
      action.id.startsWith('herd-work'),
  );
  const fridgeTone =
    work.fridgeTempC >= FRIDGE_EXCURSION_C
      ? 'destructive'
      : work.fridgeTempC > FRIDGE_TARGET_C
        ? 'outline'
        : 'secondary';
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <CardTitle className="mr-auto">Herd work</CardTitle>
          <Badge variant={fridgeTone}>Fridge {work.fridgeTempC} °C</Badge>
          <Badge
            variant={work.fridgeExcursions > 0 ? 'destructive' : 'secondary'}
          >
            Excursions {work.fridgeExcursions}
          </Badge>
          <Badge variant="outline">
            Vaccine efficacy {Math.round(work.vaccineEfficacy * 100)}%
          </Badge>
        </div>
        {open.length === 0 ? (
          <p className={`text-xs ${M}`}>No open herd-work sessions.</p>
        ) : (
          <ul className="space-y-1 text-xs">
            {open.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1"
              >
                <span className="font-medium">{titleCase(session.kind)}</span>
                <span>{herdEntityLabel({ herdId: session.herdId })}</span>
                <span className={M}>
                  day {session.scheduledDay} · year {session.scheduledYearIndex}
                </span>
                <span className="ml-auto tabular-nums">
                  {money(session.costCents)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {work.drenchResistance.length === 0 ? null : (
          <p className={`text-xs ${M}`}>
            Drench resistance:{' '}
            {work.drenchResistance
              .map(
                (row) =>
                  `${herdEntityLabel({ herdId: row.herdId })} ${Math.round(row.resistance * 100)}%`,
              )
              .join(' · ')}
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          {workActions.length === 0 ? (
            <p className={`text-xs ${M}`}>
              Next step: {toolCapabilityLabel(work.enablingTool)}
            </p>
          ) : (
            workActions.map((action) => (
              <Button
                key={action.id}
                size="sm"
                className="min-h-11"
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                aria-label={
                  action.available
                    ? undefined
                    : `${action.label} — unavailable: ${action.reason ?? action.description}`
                }
                onClick={() => onOpenAction(action.id, {})}
              >
                {action.label}
              </Button>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
const TOOL =
  /livestock|herd|animal|poultry|dairy|bee|apiary|feed|water|treat|breed|colostrum|veterinar|housing|graze|quarantine|diagnostic|copper|mineral|sell/i;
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

/**
 * Keeps a keyboard-focused row visible in a virtualized list: the focused
 * element carries the row's aria-posinset, so the list can scroll to it.
 */
function keepRowVisible(
  listRef: RefObject<ListImperativeAPI | null>,
  event: FocusEvent<HTMLElement>,
): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const position = target
    .closest('[aria-posinset]')
    ?.getAttribute('aria-posinset');
  if (position === null || position === undefined) return;
  const index = Number(position) - 1;
  if (Number.isInteger(index) && index >= 0) {
    listRef.current?.scrollToRow({ index });
  }
}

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
      : typeof e.value === 'number'
        ? 'Withdrawal: clear'
        : 'Withdrawal: not reported',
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

/**
 * A catalog verb placed on a read-only surface. Unavailable verbs stay visible
 * with their engine reason instead of being dead numbers with no next step.
 */
function ActionVerbButton({
  action,
  id,
  label,
  onOpenAction,
}: {
  action: GameActionView;
  id: string;
  label?: string;
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const reason = action.available
    ? undefined
    : (action.reason ?? 'Not available yet.');
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Button
        size="sm"
        className="min-h-11"
        variant="outline"
        aria-label={action.label}
        disabled={reason !== undefined}
        onClick={() => onOpenAction(action.id, prefill(action, 'herd', id), id)}
      >
        {label ?? action.label}
      </Button>
      {reason === undefined ? null : (
        <span className={`text-[10px] ${M}`}>{reason}</span>
      )}
    </span>
  );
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

/** Linked rows switch to a windowed list past this many entries. */
const LINKED_VIRTUAL_THRESHOLD = 50;
const LINKED_ROW_HEIGHT = 96;

function LinkedRowCard({ row }: { row: LinkedRow }) {
  return (
    <div className="rounded border p-2" title={row.id}>
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <Badge variant="outline">{titleCase(row.kind)}</Badge>
        <span>{row.label ?? 'Name not published'}</span>
      </div>
      {row.rows.length === 0 ? null : (
        <LineTable label={`${titleCase(row.kind)} details`} rows={row.rows} />
      )}
    </div>
  );
}

type LinkedRowsProps = { rows: readonly LinkedRow[] };

function VirtualLinkedRow({
  index,
  rows,
  style,
  ariaAttributes,
}: RowComponentProps<LinkedRowsProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  return (
    <li {...ariaAttributes} style={style} className="pb-1.5">
      <LinkedRowCard row={row} />
    </li>
  );
}

function linkedRowKey(index: number, data: LinkedRowsProps): string {
  const row = data.rows[index];
  return row === undefined ? String(index) : `${row.kind}:${row.id}`;
}

function VirtualLinkedRows({
  label,
  rows,
}: {
  label: string;
  rows: readonly LinkedRow[];
}) {
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: LINKED_ROW_HEIGHT,
    key: rows.length,
  });
  return (
    <List
      tagName="ul"
      aria-label={label}
      className="rounded"
      style={{ height: 384 }}
      rowCount={rows.length}
      rowHeight={rowHeight}
      rowComponent={VirtualLinkedRow}
      rowProps={{ rows }}
      rowKey={linkedRowKey}
      defaultHeight={384}
      overscanCount={4}
      listRef={listRef}
      onFocus={(event) => keepRowVisible(listRef, event)}
    />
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
      ) : rows.length > LINKED_VIRTUAL_THRESHOLD ? (
        <VirtualLinkedRows label={title} rows={rows} />
      ) : (
        <div className="space-y-1.5">
          {rows.map((row) => (
            <LinkedRowCard key={`${row.kind}:${row.id}`} row={row} />
          ))}
        </div>
      )}
    </section>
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

function RationCard({
  herd,
  actions,
  onOpenAction,
  currentYearIndex,
}: {
  herd: HerdSnapshot;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
  currentYearIndex?: number;
}) {
  const ration = rationReadout(herd);
  const feedAction = actions.find(
    (entry) => entry.id === 'feed' && entry.available,
  );
  const feedButton =
    feedAction === undefined ? null : (
      <Button
        size="sm"
        className="min-h-11"
        variant="outline"
        onClick={() =>
          onOpenAction(
            feedAction.id,
            prefill(feedAction, 'herd', herd.id),
            herd.id,
          )
        }
      >
        Feed herd
      </Button>
    );
  // The ration card is the natural launch point for the curated mix-tmr verb;
  // the action dialog carries the machine and component inputs.
  const mixAction = actions.find(
    (entry) =>
      entry.available &&
      /mix/i.test(entry.toolName) &&
      /tmr/i.test(`${entry.toolName} ${entry.description} ${entry.label}`),
  );
  const mixButton =
    mixAction === undefined ? null : (
      <Button
        size="sm"
        className="min-h-11"
        variant="outline"
        onClick={() =>
          onOpenAction(
            mixAction.id,
            prefill(mixAction, 'herd', herd.id),
            herd.id,
          )
        }
      >
        {mixAction.label}
      </Button>
    );
  if (ration === undefined) {
    return (
      <section aria-label="Ration" className="space-y-2">
        <h4 className={H}>Ration</h4>
        <p className={`text-xs ${M}`}>
          No ration recorded yet. Feed this herd or mix a TMR to record one.
        </p>
        <div className="flex flex-wrap gap-1">
          {feedButton}
          {mixButton}
        </div>
      </section>
    );
  }
  const pct = Math.round(ration.completeness * 100);
  const clock = ration.switch;
  const endLabel =
    clock === undefined
      ? ''
      : currentYearIndex === undefined ||
          clock.endsYearIndex === currentYearIndex
        ? `Day ${clock.endsDay}`
        : `Day ${clock.endsDay} of year ${clock.endsYearIndex + 1}`;
  return (
    <section aria-label="Ration" className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className={`${H} mb-0`}>Ration</h4>
        {ration.rationId === undefined ? null : (
          <span className="text-xs">Current ration</span>
        )}
        {ration.phase === undefined ? null : (
          <Badge variant="outline">{titleCase(ration.phase)}</Badge>
        )}
        <Badge variant={ration.complete ? 'secondary' : 'destructive'}>
          {ration.complete ? 'Complete' : 'Ration incomplete'}
        </Badge>
        {ration.substituteOnly ? (
          <Badge variant="outline">Substitute only</Badge>
        ) : null}
        <span className="ml-auto text-xs tabular-nums">{pct}%</span>
      </div>
      <Progress
        value={pct}
        max={100}
        aria-label={`Ration completeness ${pct}%`}
      />
      <p
        className={`text-xs ${
          ration.missing.length === 0 ? M : 'text-destructive'
        }`}
      >
        {ration.missing.length === 0
          ? 'Every required component is present.'
          : `Missing: ${ration.missing.join(', ')}`}
      </p>
      {clock?.active === true ? (
        <div
          role="status"
          className="space-y-0.5 rounded border border-warning/60 bg-warning/10 px-2 py-1 text-xs"
        >
          <p className="font-medium">
            Changing ration - production dips for {clock.daysLeft} more day(s)
          </p>
          <p className={M}>
            Settles on {endLabel}. The herd pays a health penalty until then.
          </p>
        </div>
      ) : null}
      <LineTable label="Ration" rows={rationLines(ration)} />
      {feedButton === null && mixButton === null ? null : (
        <div className="flex flex-wrap gap-1">
          {feedButton}
          {mixButton}
        </div>
      )}
    </section>
  );
}

function ConditionGauge({ band }: { band: HerdConditionBand }) {
  const tone = match(band.tone)
    .with('success', () => 'success' as const)
    .with('warning', () => 'warning' as const)
    .with('danger', () => 'danger' as const)
    .with('info', 'muted', () => 'default' as const)
    .exhaustive();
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

function CalvingRiskPanel({ herd }: { herd: HerdSnapshot }) {
  const risk = asRecord(herd.dystociaRisk);
  const colostrum = asRecord(herd.colostrum);
  const severity =
    typeof risk['severity'] === 'string' ? risk['severity'] : undefined;
  const reasons = Array.isArray(risk['reasons'])
    ? risk['reasons'].filter(
        (entry): entry is string => typeof entry === 'string',
      )
    : [];
  const newborns = asNumberLike(colostrum['newborns']);
  const calvesFed = asNumberLike(colostrum['calvesFed']);
  const calvesMissed = asNumberLike(colostrum['calvesMissed']);
  const reserveL = asNumberLike(colostrum['reserveL']);
  const windowOpen = colostrum['windowOpen'] === true;
  const ageDays = asNumberLike(colostrum['ageDays']);
  const rows: HerdLine[] = [];
  if (severity !== undefined) {
    rows.push({
      label: 'Dam-side calving risk',
      value:
        risk['sireWeightKnown'] === true
          ? 'steady - sire birth weight recorded'
          : `${severity}${reasons.length > 0 ? ` (${reasons.join(', ')})` : ''}`,
      tone:
        severity === 'severe'
          ? 'danger'
          : severity === 'watch'
            ? 'warning'
            : 'success',
    });
  }
  if (newborns !== undefined) {
    rows.push({
      label: 'Colostrum window',
      value: windowOpen
        ? `open${ageDays === undefined ? '' : ` - day ${ageDays}`}`
        : 'closed',
      tone: windowOpen ? 'warning' : 'success',
    });
    rows.push({
      label: 'Newborns fed',
      value: `${calvesFed ?? 0} of ${newborns} fed${
        calvesMissed !== undefined && calvesMissed > 0
          ? ` · ${calvesMissed} missed`
          : ''
      }`,
      tone: (calvesMissed ?? 0) > 0 ? 'warning' : 'success',
    });
  }
  if (reserveL !== undefined) {
    rows.push({
      label: 'Colostrum reserve',
      value: `${reserveL} L`,
    });
  }
  return (
    <section aria-label="Calving and colostrum" className="space-y-1">
      <h4 className={H}>Calving and colostrum</h4>
      {rows.length === 0 ? (
        <p className={`text-xs ${M}`}>
          Calving risk and colostrum status: not published for this herd.
        </p>
      ) : (
        <LineTable label="Calving and colostrum" rows={rows} />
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

function NotPublished({ label, reason }: { label: string; reason: string }) {
  return (
    <p className={`text-xs ${M}`}>
      <span className="font-medium">{label}:</span> Not published - {reason}
    </p>
  );
}

function SpeciesHeader({ herd }: { herd: HerdSnapshot }) {
  const facts = speciesHeaderFacts(herd);
  const module = speciesModule(herd.species);
  return (
    <section aria-label="Species header" className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <Badge variant="outline">{module.label}</Badge>
        {facts.map((fact) => (
          <Badge
            key={fact.label}
            variant={fact.tone === 'danger' ? 'destructive' : 'secondary'}
          >
            {fact.label} {fact.value}
          </Badge>
        ))}
      </div>
      {module.redirect === undefined ? null : (
        <p className={`text-xs ${M}`}>{module.redirect}</p>
      )}
      {module.sellable || module.sellNote === undefined ? null : (
        <p className={`text-xs ${M}`}>{module.sellNote}</p>
      )}
    </section>
  );
}

function MineralsPanel({ herd }: { herd: HerdSnapshot }) {
  const mineral = mineralReadout(herd);
  const copper = mineral?.copper;
  const rows: HerdLine[] = [];
  if (mineral?.copperBand !== undefined) {
    rows.push({
      label: 'Copper band',
      value: mineral.copperBand,
      tone: /toxic|high|severe|excess/i.test(mineral.copperBand)
        ? 'danger'
        : /moderate/i.test(mineral.copperBand)
          ? 'warning'
          : 'info',
    });
  }
  if (copper?.doseMgPerHead !== undefined) {
    rows.push({
      label: 'Copper dose',
      value: `${copper.doseMgPerHead} mg/head`,
    });
  }
  if (copper?.doseStamps !== undefined && copper.doseStampCap !== undefined) {
    rows.push({
      label: 'Dose stamps',
      value: `${copper.doseStamps} of ${copper.doseStampCap}`,
      tone: copper.doseStamps >= copper.doseStampCap ? 'warning' : 'info',
    });
  }
  if (copper?.toxicMgPerHead !== undefined) {
    rows.push({
      label: 'Toxic threshold',
      value:
        copper.toxicMgPerHead === null
          ? 'not measured'
          : `${copper.toxicMgPerHead} mg/head`,
    });
  }
  if (
    copper?.marginMgPerHead !== undefined &&
    copper.marginMgPerHead !== null
  ) {
    rows.push({
      label: 'Margin',
      value: `${copper.marginMgPerHead} mg/head`,
      tone: copper.marginMgPerHead <= 0 ? 'danger' : 'success',
    });
  }
  if (copper?.mineralInventoryKg !== undefined) {
    rows.push({
      label: 'Mineral on hand',
      value: `${copper.mineralInventoryKg} kg`,
    });
  }
  if (copper?.dailyNeedKg !== undefined) {
    rows.push({ label: 'Daily need', value: `${copper.dailyNeedKg} kg` });
  }
  if (copper?.copperMgPerKg !== undefined) {
    rows.push({
      label: 'Cattle mineral copper',
      value: `${copper.copperMgPerKg} mg/kg`,
    });
  }
  if (
    copper?.recommendedProductId !== undefined &&
    copper.recommendedProductId !== null &&
    mineral?.copperBand !== 'none'
  ) {
    rows.push({
      label: 'Use instead',
      value: titleCase(copper.recommendedProductId.replaceAll('_', ' ')),
      tone: 'warning',
    });
  }
  if (mineral !== undefined) {
    rows.push({
      label: 'Deficiency flags',
      value:
        mineral.deficiencyFlags.length === 0
          ? 'none'
          : mineral.deficiencyFlags.join(', '),
      tone: mineral.deficiencyFlags.length === 0 ? 'success' : 'warning',
    });
  }
  const withdrawal = copper?.withdrawal;
  const gate = copper?.saleGate;
  const species = copper?.speciesId ?? herd.species;
  return (
    <section
      aria-label="Mineral safety"
      className="space-y-2 rounded border p-2"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <h4 className={H}>Mineral safety</h4>
        {species === undefined ? null : (
          <Badge variant="outline">{titleCase(String(species))}</Badge>
        )}
        {copper?.sensitive === undefined ? null : (
          <Badge variant={copper.sensitive ? 'destructive' : 'secondary'}>
            {copper.sensitive
              ? 'Copper-sensitive'
              : 'Copper tolerance not modelled'}
          </Badge>
        )}
      </div>
      {rows.length === 0 ? (
        <NotPublished
          label="Minerals"
          reason="this herd publishes no deficiency flags or copper projection."
        />
      ) : (
        <LineTable label="Mineral safety" rows={rows} />
      )}
      {copper === undefined ? null : copper.mineralInventoryKg === undefined ? (
        <NotPublished
          label="Mineral on hand"
          reason="the herd readout omits the mineral inventory; an empty lot is not assumed."
        />
      ) : null}
      {copper === undefined ? null : copper.dailyNeedKg === undefined ? (
        <NotPublished
          label="Daily need"
          reason="the herd readout omits the daily mineral need."
        />
      ) : null}
      {withdrawal === undefined ? null : (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {withdrawal.active ? (
            <>
              <Clock
                kind="withdrawal"
                remaining={withdrawal.daysRemaining}
                {...(withdrawal.untilDay === undefined
                  ? {}
                  : { detail: `until Day ${withdrawal.untilDay}` })}
              />
              {withdrawal.copperCause ? (
                <Badge variant="outline">copper</Badge>
              ) : null}
            </>
          ) : (
            <Badge variant="secondary">No withdrawal</Badge>
          )}
        </div>
      )}
      {gate === undefined ? null : (
        <p className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge variant={gate.allowed === false ? 'destructive' : 'secondary'}>
            {gate.allowed === false ? 'Sale blocked' : 'Sale gate open'}
          </Badge>
          {gate.code === undefined ? null : (
            <span className={M}>{explainCode(gate.code)}</span>
          )}
          {gate.attributionCapped === true ? (
            <Badge variant="outline">
              Per-head attribution capped
              {gate.attributionCapHead === undefined
                ? ''
                : ` at ${gate.attributionCapHead}`}
            </Badge>
          ) : null}
        </p>
      )}
      {copper?.note === undefined ? null : (
        <p className={`text-[11px] ${M}`}>{copper.note}</p>
      )}
      <NotPublished
        label="Flag source and age"
        reason="the engine publishes flags without per-flag provenance; a dose clears at most the oldest flag at Night."
      />
      <p className={`text-[11px] ${M}`}>
        Read-only engine projection: the copper limit, withdrawal and sale gate
        are settled by the engine; no mineral lot is consumed here.
      </p>
    </section>
  );
}

function TreatmentClockList({ herd }: { herd: HerdSnapshot }) {
  const clocks = treatmentClocks(herd);
  if (clocks.length === 0) return null;
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-xs">
      <Badge variant="destructive">Withdrawal</Badge>
      {clocks.map((clock, index) => (
        <span key={`${clock.label}-${index}`} className="tabular-nums">
          {clock.label}: {clock.days} day(s) left
          {clock.animalIds === undefined
            ? null
            : ` · ${clock.animalIds.join(', ')}`}
        </span>
      ))}
    </p>
  );
}

function EggPanel({
  herd,
  actions,
  onOpenAction,
}: {
  herd: HerdSnapshot;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const eggs = eggLayReadout(herd);
  const flock = flockReadout(herd);
  const collect = actions.find((action) => action.id === 'collect');
  const register = actions.find((action) => action.id === 'poultry-register');
  const light = actions.find((action) => action.id === 'poultry-light');
  const rows: HerdLine[] = [];
  if (eggs !== undefined) {
    rows.push(
      { label: 'Eggs ready', value: String(eggs.uncollectedEggs) },
      { label: 'Laying head', value: String(eggs.layingHead) },
    );
    if (eggs.layMultiplier !== undefined) {
      rows.push({ label: 'Lay multiplier', value: `×${eggs.layMultiplier}` });
    }
    if (eggs.eggsPerHenPerDay !== undefined) {
      rows.push({
        label: 'Eggs per hen per day',
        value: `${eggs.eggsPerHenPerDay}`,
      });
    }
    if (eggs.eggPremiumMultiplier !== undefined) {
      rows.push({
        label: 'Egg price premium',
        value: `×${eggs.eggPremiumMultiplier}${
          eggs.housingGradeLabel === undefined
            ? ''
            : ` (${eggs.housingGradeLabel})`
        }`,
        tone: eggs.eggPremiumMultiplier > 1 ? 'success' : 'info',
      });
    }
    if (eggs.enablingTool !== undefined) {
      rows.push({
        label: 'Next step',
        value: toolCapabilityLabel(eggs.enablingTool),
      });
    }
  }
  const feedConversion = asNumberLike(herd.feedConversionRatio);
  if (feedConversion !== undefined) {
    rows.push({
      label: 'Feed conversion',
      value: `${feedConversion} kg feed / kg gain`,
    });
  }
  const brooder = asRecord(herd.brooder);
  const brooderTemp = asNumberLike(brooder['tempC']);
  if (brooderTemp !== undefined) {
    rows.push({
      label: 'Brooder',
      value: `${brooderTemp} °C · target ${asNumberLike(brooder['targetC']) ?? '?'} °C${
        typeof brooder['note'] === 'string' ? ` · ${brooder['note']}` : ''
      }`,
      tone:
        brooder['code'] === 'BROODER_OK'
          ? 'success'
          : brooder['code'] === 'BROODER_COLD'
            ? 'danger'
            : 'warning',
    });
  }
  const litterCondition = asNumberLike(herd.litterConditionPct);
  if (litterCondition !== undefined) {
    rows.push({
      label: 'Litter condition',
      value: `${litterCondition}%`,
      tone: litterCondition < 40 ? 'danger' : 'success',
    });
  }
  const litterBlock = asRecord(herd.litter);
  const litterAge = asNumberLike(litterBlock['ageDays']);
  if (litterAge !== undefined) {
    rows.push({ label: 'Litter age', value: `${litterAge} d` });
  }
  const litterPenalty = asNumberLike(litterBlock['healthPenaltyPerDay']);
  if (litterPenalty !== undefined) {
    rows.push({
      label: 'Nightly health debit',
      value: litterPenalty > 0 ? `-${litterPenalty}/day` : 'none',
      tone: litterPenalty > 0 ? 'danger' : 'success',
    });
  }
  if (flock !== undefined) {
    rows.push(
      {
        label: 'Flock registered',
        value: flock.registered ? 'yes' : 'no',
        tone: flock.registered ? 'success' : 'warning',
      },
      ...(flock.photoperiodHours === undefined
        ? []
        : [
            {
              label: 'Photoperiod',
              value:
                flock.stimulatoryHours === undefined
                  ? `${flock.photoperiodHours} h`
                  : `${flock.photoperiodHours} h · ${flock.photoperiodHours >= flock.stimulatoryHours ? 'at or above' : 'below'} the ${flock.stimulatoryHours} h stimulatory point`,
            },
          ]),
      ...(flock.daysToMolt === undefined || flock.daysToMolt === null
        ? []
        : [{ label: 'Days to molt', value: String(flock.daysToMolt) }]),
      ...(flock.moltRecoveryRemaining === undefined
        ? []
        : [
            {
              label: 'Molt recovery',
              value: `${flock.moltRecoveryRemaining} day(s)`,
            },
          ]),
      ...(flock.enablingTool === undefined
        ? []
        : [
            {
              label: 'Next step',
              value: toolCapabilityLabel(flock.enablingTool),
            },
          ]),
    );
  }
  return (
    <section aria-label="Eggs" className="space-y-2">
      <h4 className={H}>Eggs and flock program</h4>
      {rows.length === 0 ? (
        <NotPublished
          label="Egg lay"
          reason="only a layer or broiler flock publishes an egg-lay and flock readout."
        />
      ) : (
        <LineTable label="Egg lay" rows={rows} />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {collect === undefined ? null : (
          <ActionVerbButton
            action={collect}
            id={herd.id}
            label="Collect eggs"
            onOpenAction={onOpenAction}
          />
        )}
        {register === undefined ? null : (
          <ActionVerbButton
            action={register}
            id={herd.id}
            onOpenAction={onOpenAction}
          />
        )}
        {light === undefined ? null : (
          <ActionVerbButton
            action={light}
            id={herd.id}
            label={
              flock?.photoperiodHours === undefined
                ? 'Set layer lighting'
                : `Set layer lighting (now ${flock.photoperiodHours} h)`
            }
            onOpenAction={onOpenAction}
          />
        )}
      </div>
      {eggs?.eggsPerHenPerDay === undefined ||
      eggs.eggPremiumMultiplier === undefined ? (
        <p className={`text-[11px] ${M}`}>
          {eggs?.eggsPerHenPerDay === undefined
            ? 'Eggs per hen per day is not published for this flock.'
            : ''}
          {eggs?.eggsPerHenPerDay === undefined &&
          eggs.eggPremiumMultiplier === undefined
            ? ' '
            : null}
          {eggs?.eggPremiumMultiplier === undefined
            ? 'The housing egg premium is not published.'
            : ''}
        </p>
      ) : null}
    </section>
  );
}

function LifecyclePanel({
  herd,
  currentDay,
  currentYearIndex,
  actions,
  onOpenAction,
  poultryNextActions,
}: {
  herd: HerdSnapshot;
  currentDay: number;
  currentYearIndex?: number;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
  poultryNextActions?: readonly {
    readonly id: string;
    readonly kind: string;
    readonly message: string;
    readonly severity: string;
    readonly enablingTool: string;
  }[];
}) {
  const stages = poultryBatchTimeline(herd, currentDay, currentYearIndex);
  const lifecycleVerbs = [
    actions.find((action) => action.id === 'poultry-register'),
    actions.find((action) => action.id === 'poultry-incubate'),
    actions.find((action) => action.id === 'poultry-place'),
    actions.find((action) => action.id === 'poultry-light'),
  ].filter(isDefined);
  return (
    <section aria-label="Poultry lifecycle" className="space-y-2">
      <h4 className={H}>Poultry batches</h4>
      <div className="flex flex-wrap items-center gap-2">
        {lifecycleVerbs.map((action) => (
          <ActionVerbButton
            key={action.id}
            action={action}
            id={herd.id}
            onOpenAction={onOpenAction}
          />
        ))}
      </div>
      {poultryNextActions === undefined ||
      poultryNextActions.length === 0 ? null : (
        <ul aria-label="Poultry next actions" className="space-y-1 text-xs">
          {poultryNextActions.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline gap-2">
              <Badge
                variant={
                  row.severity === 'high' || row.severity === 'critical'
                    ? 'destructive'
                    : row.severity === 'medium'
                      ? 'secondary'
                      : 'outline'
                }
              >
                {titleCase(row.kind.replaceAll('_', ' '))}
              </Badge>
              <span>{row.message}</span>
              <span className={M}>
                next step: {toolCapabilityLabel(row.enablingTool)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {stages.length === 0 ? (
        <p className={`text-xs ${M}`}>
          No poultry batches reported. Register the flock to start a lifecycle.
        </p>
      ) : (
        <ol className="space-y-1 text-xs">
          {stages.map((stage) => (
            <li key={stage.id} className="flex flex-wrap items-baseline gap-2">
              <span className="font-medium">
                {batchEntityLabel(stage.id, stage.phase)}
              </span>
              <span>{stage.birdCount} bird(s)</span>
              <span className={M}>
                set {stage.eggsSet} · hatched {stage.hatched}
                {stage.shellQualityPct === undefined
                  ? ''
                  : ` · shell quality ${stage.shellQualityPct}%`}
              </span>
              {stage.daysLeft === undefined ? null : (
                <Badge
                  variant={stage.daysLeft <= 3 ? 'destructive' : 'outline'}
                >
                  {stage.daysLeft} day(s) {stage.note ?? 'left'}
                </Badge>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TankThermometer({
  tempC,
  targetC,
  safeMaxC,
  dumpC,
}: {
  tempC: number;
  targetC?: number;
  safeMaxC?: number;
  dumpC?: number;
}) {
  const ceiling = Math.max(10, (dumpC ?? 9) + 1);
  const pct = (value: number) =>
    Math.min(100, Math.max(0, (value / ceiling) * 100));
  const tone =
    dumpC !== undefined && tempC > dumpC
      ? 'bg-destructive'
      : safeMaxC !== undefined && tempC > safeMaxC
        ? 'bg-warning'
        : 'bg-success';
  const marks = [
    ...(targetC === undefined ? [] : [{ value: targetC, label: 'target' }]),
    ...(safeMaxC === undefined ? [] : [{ value: safeMaxC, label: 'safe max' }]),
    ...(dumpC === undefined ? [] : [{ value: dumpC, label: 'full dump' }]),
  ];
  return (
    <div className="space-y-1">
      <div
        className="relative h-3 w-full overflow-hidden rounded bg-muted"
        role="img"
        aria-label={`Bulk tank ${tempC} °C${marks.length === 0 ? '' : `; marks ${marks.map((mark) => `${mark.label} ${mark.value} °C`).join(', ')}`}`}
      >
        <div
          className={`absolute inset-y-0 left-0 ${tone}`}
          style={{ width: `${pct(tempC)}%` }}
        />
        {marks.map((mark) => (
          <span
            key={mark.label}
            className="absolute inset-y-0 border-l border-foreground/60"
            style={{ left: `${pct(mark.value)}%` }}
          />
        ))}
      </div>
      <p className={`text-[11px] ${M}`}>
        Tank {tempC} °C
        {targetC === undefined ? '' : ` · target ${targetC} °C`}
        {safeMaxC === undefined ? '' : ` · safe max ${safeMaxC} °C`}
        {dumpC === undefined ? '' : ` · full dump at ${dumpC} °C`}
      </p>
    </div>
  );
}

function MilkingPanel({
  herd,
  parlour,
  milkQuality,
  actions,
  onOpenAction,
}: {
  herd: HerdSnapshot;
  parlour?: {
    readonly milkingsDue: number;
    readonly milkingsDone: number;
    readonly milkingsMissed: number;
    readonly scc: number | null;
    readonly mastitisCases: number;
    readonly qualifiedCrew: number;
    readonly enablingTool: string;
  };
  milkQuality?: {
    readonly milkGrade?: {
      readonly grade: string;
      readonly multiplier: number;
      readonly reasons: readonly string[];
    } | null;
    /** Engine SCC settlement factor (1 = no discount). */
    readonly sccDiscountFactor?: number;
    /** Yield share kept after missed milkings (each miss cuts 15%). */
    readonly missedMilkingFactor?: number | null;
  };
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const collect = actions.find((action) => action.id === 'collect');
  const rows: HerdLine[] = [];
  const weights = asRecord(herd.speciesWeights);
  const peakDailyGainKg = asNumberLike(weights['peakDailyGainKg']);
  const feedConversionRatio = asNumberLike(weights['feedConversionRatio']);
  if (peakDailyGainKg !== undefined) {
    rows.push({
      label: 'Peak daily gain',
      value: `${peakDailyGainKg} kg/day`,
    });
  }
  if (feedConversionRatio !== undefined) {
    rows.push({
      label: 'Feed conversion',
      value: `${feedConversionRatio}:1`,
    });
  }
  const lactation = asNumberLike(herd.lactationDay);
  if (lactation !== undefined) {
    rows.push({ label: 'Lactation day', value: String(lactation) });
  }
  const tank = asNumberLike(herd.tankTempC);
  if (tank !== undefined) {
    rows.push({
      label: 'Bulk tank',
      value: `${tank} °C`,
      tone: tank > 4 ? 'warning' : 'success',
    });
  }
  if (herd.coolerWorking !== undefined) {
    rows.push({
      label: 'Cooler',
      value: herd.coolerWorking === true ? 'working' : 'down',
      tone: herd.coolerWorking === true ? 'success' : 'danger',
    });
  }
  const coolerCapacity = asNumberLike(herd.coolerCapacityCPerTick);
  if (coolerCapacity !== undefined) {
    rows.push({
      label: 'Cooler capacity',
      value: `${coolerCapacity} °C/tick`,
    });
  }
  const dumpShare = asNumberLike(herd.dumpShare);
  if (dumpShare !== undefined) {
    rows.push({
      label: 'Dump share',
      value: `${Math.round(dumpShare * 100)}%`,
      tone: dumpShare > 0 ? 'warning' : 'success',
    });
  }
  const milk = milkReadout(herd);
  const components = [
    ...(milk?.fatPct === undefined ? [] : [`${milk.fatPct}% fat`]),
    ...(milk?.proteinPct === undefined ? [] : [`${milk.proteinPct}% protein`]),
  ];
  if (components.length > 0) {
    rows.push({ label: 'Milk components', value: components.join(' · ') });
  }
  if (milk?.testedDay !== undefined) {
    rows.push({
      label: 'Last milk test',
      value: `day ${milk.testedDay}${
        milk.testedYearIndex === undefined
          ? ''
          : ` · year ${milk.testedYearIndex}`
      }`,
    });
  }
  const grade = milkQuality?.milkGrade;
  if (grade !== undefined) {
    rows.push(
      grade === null
        ? { label: 'Milk grade', value: 'Not gradable yet' }
        : {
            label: 'Milk grade',
            value: `${titleCase(grade.grade)} · ×${grade.multiplier}${
              grade.reasons.length === 0 ? '' : ` (${grade.reasons.join(', ')})`
            }`,
            tone:
              grade.grade === 'premium'
                ? 'success'
                : grade.grade === 'utility'
                  ? 'warning'
                  : 'info',
          },
    );
  }
  const sccDiscount = milkQuality?.sccDiscountFactor;
  if (sccDiscount !== undefined) {
    rows.push({
      label: 'SCC discount',
      value: `×${sccDiscount}`,
      tone: sccDiscount >= 0.99 ? 'success' : 'warning',
    });
  }
  const missedFactor = milkQuality?.missedMilkingFactor;
  if (missedFactor !== undefined && missedFactor !== null) {
    rows.push({
      label: 'Milking yield factor',
      value: `×${missedFactor}`,
      tone: missedFactor >= 0.999 ? 'success' : 'warning',
    });
  }
  const hold = milkHoldReadout(herd);
  if (hold !== undefined) {
    rows.push({
      label: 'Milk hold',
      value: hold.active ? `${hold.daysRemaining} day(s) left` : 'clear',
      tone: hold.active ? 'warning' : 'success',
    });
  }
  if (parlour !== undefined) {
    rows.push(
      {
        label: 'Milkings',
        value: `${parlour.milkingsDone}/${parlour.milkingsDue} done · ${parlour.milkingsMissed} missed`,
        tone: parlour.milkingsMissed > 0 ? 'warning' : 'success',
      },
      {
        label: 'Qualified crew',
        value: String(parlour.qualifiedCrew),
        tone: parlour.qualifiedCrew === 0 ? 'danger' : 'success',
      },
      {
        label: 'SCC',
        value: parlour.scc === null ? 'Not reported' : String(parlour.scc),
      },
      {
        label: 'Mastitis cases',
        value: String(parlour.mastitisCases),
        tone: parlour.mastitisCases > 0 ? 'warning' : 'success',
      },
      {
        label: 'Next step',
        value: toolCapabilityLabel(parlour.enablingTool),
      },
    );
  }
  return (
    <section aria-label="Milking" className="space-y-2">
      <h4 className={H}>Milk room</h4>
      {rows.length === 0 ? (
        <NotPublished
          label="Milk room"
          reason="this herd publishes no lactation or bulk-tank reading."
        />
      ) : (
        <LineTable label="Milk room" rows={rows} />
      )}
      <p className={`text-[11px] ${M}`}>
        The bulk tank is farm-wide; per-herd attribution is unavailable until
        the tank is split.
      </p>
      {parlour === undefined ? null : (
        <p className={`text-[11px] ${M}`}>
          Each missed milking lowers today's milk yield; the engine caps that
          loss at three missed sessions.
        </p>
      )}
      {tank === undefined ? null : (
        <TankThermometer
          tempC={tank}
          targetC={asNumberLike(herd.tankTargetC)}
          safeMaxC={asNumberLike(herd.tankSafeMaxC)}
          dumpC={asNumberLike(herd.tankFullDumpC)}
        />
      )}
      {collect === undefined ? null : (
        <div className="flex flex-wrap gap-1.5">
          <ActionVerbButton
            action={collect}
            id={herd.id}
            label="Collect milk"
            onOpenAction={onOpenAction}
          />
        </div>
      )}
      <p className={`text-[11px] ${M}`}>
        Fat and protein come from the last milk test; the milk grade is the
        engine's component grade and the SCC discount is the engine's
        settlement factor. The component price is settled at the outlet and is
        not published here.
      </p>
    </section>
  );
}

function WoolPanel({
  herd,
  actions,
  onOpenAction,
  parasiteLoad,
}: {
  herd: HerdSnapshot;
  actions?: readonly GameActionView[];
  onOpenAction?: DeskProps['onOpenAction'];
  parasiteLoad?: PasturePaddockView;
}) {
  const mineral = mineralReadout(herd);
  const nutrition = nutritionReadout(herd);
  const wool = woolReadout(herd);
  const shearAction = actions?.find(
    (action) =>
      action.toolName === 'shear_wool' || action.toolName === 'husbandry_task',
  );
  const rows: HerdLine[] = [];
  if (wool !== undefined) {
    rows.push({
      label: 'Clip grade',
      value: wool.grade,
      tone:
        wool.grade === 'A'
          ? 'success'
          : wool.grade === 'B'
            ? 'info'
            : 'warning',
    });
    rows.push({
      label: 'Fleece age',
      value:
        wool.daysSinceShear === null
          ? 'not recorded'
          : `${wool.daysSinceShear} day(s) since shear`,
    });
    rows.push({
      label: 'Annual clip',
      value: wool.clipTakenThisYear ? 'taken this year' : 'available',
      tone: wool.clipTakenThisYear ? 'muted' : 'success',
    });
    if (wool.clipLb !== undefined) {
      rows.push({
        label: 'Clip yield',
        value: `${wool.clipLb} lb${
          wool.priceCentsPerLb === undefined
            ? ''
            : ` · ${money(wool.priceCentsPerLb)}/lb`
        }`,
      });
    }
    if (wool.clipValueCents !== undefined) {
      rows.push({
        label: 'Clip value',
        value: money(wool.clipValueCents),
        tone: 'info',
      });
    }
  }
  if (mineral?.copperBand !== undefined) {
    rows.push({
      label: 'Copper band',
      value: mineral.copperBand,
      tone: /toxic|high|excess/i.test(mineral.copperBand) ? 'danger' : 'info',
    });
  }
  if (mineral !== undefined && mineral.deficiencyFlags.length > 0) {
    rows.push({
      label: 'Deficiencies',
      value: mineral.deficiencyFlags.join(', '),
      tone: 'warning',
    });
  }
  if (nutrition?.conditionScore !== undefined) {
    rows.push({
      label: 'Condition score',
      value: String(nutrition.conditionScore),
    });
  }
  if (herd.flyRiskBand !== undefined) {
    const word = flyRiskBandWord(String(herd.flyRiskBand));
    if (word !== undefined) {
      rows.push({ label: 'Fly risk', value: word.label, tone: word.tone });
    }
  }
  if (typeof herd.lamenessScore === 'number') {
    rows.push({
      label: 'Lameness',
      value: `${herd.lamenessScore}/3${
        typeof herd.lamenessBand === 'string' ? ` (${herd.lamenessBand})` : ''
      }`,
      tone:
        herd.lamenessBand === 'cull'
          ? 'danger'
          : herd.lamenessBand === 'watch'
            ? 'warning'
            : 'success',
    });
  }
  const movementCertificate = asRecord(herd.movementCertificate);
  if (typeof movementCertificate['movementId'] === 'string') {
    const certificateId =
      typeof movementCertificate['certificateId'] === 'string'
        ? movementCertificate['certificateId']
        : null;
    rows.push({
      label: 'Movement certificate',
      value:
        certificateId === null
          ? `${movementCertificate['movementId']} — no certificate id`
          : `${certificateId} (${movementCertificate['movementId']})`,
      tone: certificateId === null ? 'warning' : 'success',
    });
  }
  if (herd.avgWeightKg !== undefined) {
    rows.push({ label: 'Avg weight', value: `${herd.avgWeightKg} kg` });
  }
  if (parasiteLoad !== undefined) {
    rows.push({
      label: 'Parasite load',
      value: `${parasiteLoad.parasiteLoad} · ${parasiteLoad.parasiteBand} (${parasiteLoad.daysToClean} d to clean)`,
      tone:
        parasiteLoad.parasiteBand === 'high'
          ? 'danger'
          : parasiteLoad.parasiteBand === 'moderate'
            ? 'warning'
            : 'success',
    });
  }
  return (
    <section aria-label="Wool and small ruminant" className="space-y-2">
      <h4 className={H}>Fleece and condition</h4>
      {rows.length === 0 ? (
        <NotPublished
          label="Fleece"
          reason="this herd publishes no copper band, condition score or fly risk."
        />
      ) : (
        <LineTable label="Fleece and condition" rows={rows} />
      )}
      {wool === undefined ? (
        <NotPublished
          label="Wool clip grade and fleece age"
          reason="this herd publishes no wool projection; only sheep carry a fleece grade."
        />
      ) : null}
      {shearAction === undefined || onOpenAction === undefined ? null : (
        <div className="flex flex-wrap items-center gap-2">
          {wool?.clipTakenThisYear === true ? (
            <>
              <Button size="sm" variant="outline" className="min-h-11" disabled>
                {shearAction.label}
              </Button>
              <span className={`text-[10px] ${M}`}>
                clip already taken this year
              </span>
            </>
          ) : (
            <ActionVerbButton
              action={shearAction}
              id={herd.id}
              label={shearAction.label}
              onOpenAction={onOpenAction}
            />
          )}
        </div>
      )}
      {wool === undefined ? null : (
        <p className={`text-[11px] ${M}`}>
          Clip receipt: {wool.grade} grade ·{' '}
          {wool.daysSinceShear === null
            ? 'no shear recorded'
            : `last sheared ${wool.daysSinceShear} day(s) ago`}{' '}
          · {wool.clipTakenThisYear ? 'clip taken this year' : 'clip available'}
          .
        </p>
      )}
      <NotPublished
        label="FAMACHA score"
        reason="no herd projection carries an eye-score reading; use a vet or diagnostic action."
      />
    </section>
  );
}

function BatchPanel({ herd }: { herd: HerdSnapshot }) {
  const nutrition = nutritionReadout(herd);
  const rows: HerdLine[] = [];
  if (herd.avgWeightKg !== undefined) {
    rows.push({ label: 'Avg weight', value: `${herd.avgWeightKg} kg` });
  }
  if (nutrition?.readyForMarket !== undefined) {
    rows.push({
      label: 'Ready for market',
      value: nutrition.readyForMarket ? 'yes' : 'no',
      tone: nutrition.readyForMarket ? 'success' : 'info',
    });
  }
  if (herd.productUnits !== undefined) {
    rows.push({ label: 'Product units', value: String(herd.productUnits) });
  }
  if (nutrition?.feedDaysRemaining !== undefined) {
    rows.push({
      label: 'Feed days',
      value: String(nutrition.feedDaysRemaining),
    });
  }
  if (nutrition?.waterDaysRemaining !== undefined) {
    rows.push({
      label: 'Water days',
      value: String(nutrition.waterDaysRemaining),
    });
  }
  if (typeof herd.penConditionBand === 'string') {
    rows.push({
      label: 'Pen condition',
      value: herd.penConditionBand,
      tone:
        herd.penConditionBand === 'clean'
          ? 'success'
          : herd.penConditionBand === 'wet'
            ? 'warning'
            : 'danger',
    });
  }
  const ammonia = asNumberLike(herd.ammoniaPpm);
  if (ammonia !== undefined) {
    rows.push({
      label: 'Barn ammonia',
      value: `${ammonia} ppm`,
      tone: ammonia >= 25 ? 'danger' : 'success',
    });
  }
  return (
    <section aria-label="Batch" className="space-y-2">
      <h4 className={H}>Batch finish</h4>
      {rows.length === 0 ? (
        <NotPublished
          label="Batch finish"
          reason="this herd publishes no weight, market-readiness or reserve reading."
        />
      ) : (
        <LineTable label="Batch finish" rows={rows} />
      )}
      <NotPublished
        label="Grade forecast and finish curve"
        reason="the herd observation publishes no grade schedule; the sale quote on the Sell tab is the priced read."
      />
    </section>
  );
}

function LitterPanel({ herd }: { herd: HerdSnapshot }) {
  const nutrition = nutritionReadout(herd);
  const rows: HerdLine[] = [];
  const litter = asRecord(herd.litter);
  const litterCondition = asNumberLike(litter['conditionPct']);
  const litterLow = asNumberLike(litter['lowThresholdPct']);
  const litterDecay = asNumberLike(litter['decayPerNight']);
  const litterPenalty = asNumberLike(litter['healthPenaltyPerDay']);
  const litterAge = asNumberLike(litter['ageDays']);
  if (litterCondition !== undefined) {
    rows.push({
      label: 'Litter condition',
      value: `${litterCondition}%${litterLow === undefined ? '' : ` · low below ${litterLow}%`}`,
      tone:
        litterLow !== undefined && litterCondition < litterLow
          ? 'danger'
          : 'success',
    });
  }
  if (litterAge !== undefined) {
    rows.push({ label: 'Litter age', value: `${litterAge} d` });
  }
  if (litterDecay !== undefined) {
    rows.push({ label: 'Decay per night', value: `${litterDecay}%` });
  }
  if (litterPenalty !== undefined) {
    rows.push({
      label: 'Nightly health debit',
      value: litterPenalty > 0 ? `-${litterPenalty}/day` : 'none',
      tone: litterPenalty > 0 ? 'danger' : 'success',
    });
  }
  if (herd.newbornHead !== undefined) {
    rows.push({ label: 'Newborns', value: String(herd.newbornHead) });
  }
  const speciesWeights = asRecord(herd.speciesWeights);
  const weanWeightKg = asNumberLike(speciesWeights['weanWeightKg']);
  const marketWeightKg = asNumberLike(speciesWeights['marketWeightKg']);
  const daysToMarket = asNumberLike(speciesWeights['daysToMarket']);
  if (weanWeightKg !== undefined) {
    rows.push({ label: 'Wean weight', value: `${weanWeightKg} kg` });
  }
  if (marketWeightKg !== undefined) {
    rows.push({ label: 'Market weight', value: `${marketWeightKg} kg` });
  }
  if (daysToMarket !== undefined) {
    rows.push({ label: 'Days to market', value: `${daysToMarket} d` });
  }
  if (herd.beddingDry !== undefined) {
    rows.push({
      label: 'Bedding',
      value: herd.beddingDry === true ? 'dry' : 'stale',
      tone: herd.beddingDry === true ? 'success' : 'warning',
    });
  }
  const newbornCare = asRecord(herd.newbornCare);
  const newbornBeddingAge = asNumberLike(newbornCare['beddingAgeDays']);
  if (newbornBeddingAge !== undefined) {
    rows.push({
      label: 'Newborn bedding age',
      value: `${newbornBeddingAge} d`,
      tone: newbornBeddingAge > 2 ? 'warning' : 'success',
    });
  }
  if (newbornCare['conditionTrendFalling'] === true) {
    rows.push({
      label: 'Newborn condition trend',
      value: 'falling',
      tone: 'warning',
    });
  }
  if (typeof newbornCare['shelterKind'] === 'string') {
    rows.push({
      label: 'Newborn shelter',
      value: titleCase(newbornCare['shelterKind'].replace(/[_-]+/g, ' ')),
    });
  }
  if (herd.coldWetRisk === true) {
    rows.push({ label: 'Cold-wet risk', value: 'yes', tone: 'danger' });
  }
  if (herd.heatDanger === true) {
    rows.push({ label: 'Heat danger', value: 'yes', tone: 'danger' });
  }
  if (nutrition?.conditionScore !== undefined) {
    rows.push({
      label: 'Condition score',
      value: String(nutrition.conditionScore),
    });
  }
  return (
    <section aria-label="Litter" className="space-y-2">
      <h4 className={H}>Maternity and litter</h4>
      {rows.length === 0 ? (
        <NotPublished
          label="Litter"
          reason="this herd publishes no newborn, bedding or condition reading."
        />
      ) : (
        <LineTable label="Litter" rows={rows} />
      )}
      <NotPublished
        label="Four-slot ration and sow calendar"
        reason="the herd observation carries no sow calendar; use the breeding timeline and the Feed tab."
      />
    </section>
  );
}

function ProtectionPanel({
  herd,
  paddock,
}: {
  herd: HerdSnapshot;
  paddock?: PasturePaddockView;
}) {
  const steps = Array.isArray(herd.predationRecoverySteps)
    ? herd.predationRecoverySteps.flatMap((step) =>
        typeof step === 'string' ? [step] : [],
      )
    : [];
  const rows: HerdLine[] = [];
  if (herd.predationRiskBand !== undefined) {
    const band = String(herd.predationRiskBand);
    const meaning =
      band === 'high'
        ? 'high - 2% or more chance of a kill tonight'
        : band === 'medium'
          ? 'medium - 1-2% chance of a kill tonight'
          : band === 'low'
            ? 'low - under 1% chance of a kill tonight'
            : band;
    rows.push({
      label: 'Predation risk',
      value: meaning,
      tone:
        band === 'high' ? 'danger' : band === 'medium' ? 'warning' : 'success',
    });
  }
  if (herd.predationProtectionPct !== undefined) {
    rows.push({
      label: 'Protection',
      value: `${herd.predationProtectionPct}% avoided`,
      tone: 'success',
    });
  }
  if (herd.daysToPeak !== undefined) {
    rows.push({ label: 'Days to peak', value: String(herd.daysToPeak) });
  }
  const guardianWalk = asRecord(herd.guardianWalk);
  if (guardianWalk['recorded'] === true) {
    const days = asNumberLike(guardianWalk['daysSince']);
    rows.push({
      label: 'Last dog walk',
      value: days === undefined ? 'recorded' : `${days} day(s) ago`,
      tone: days !== undefined && days > 3 ? 'warning' : 'success',
    });
  } else if (guardianWalk['recorded'] === false) {
    rows.push({
      label: 'Last dog walk',
      value: 'no walk recorded',
      tone: 'warning',
    });
  }
  if (paddock !== undefined) {
    rows.push({
      label: 'Yard secured',
      value: paddock.fenceOk ? 'fence ok' : 'fence open',
      tone: paddock.fenceOk ? 'success' : 'danger',
    });
    rows.push({
      label: 'Yard watered',
      value: paddock.waterHeated ? 'heated trough' : 'trough available',
      tone: 'success',
    });
  }
  if (typeof herd.shelterKind === 'string') {
    rows.push({
      label: 'Yard sheltered',
      value: titleCase(herd.shelterKind.replace(/[_-]+/g, ' ')),
    });
  }
  return (
    <section aria-label="Protection" className="space-y-2">
      <h4 className={H}>Protection</h4>
      {rows.length === 0 ? (
        <NotPublished
          label="Predation"
          reason="the herd row carries no predation projection."
        />
      ) : (
        <LineTable label="Protection" rows={rows} />
      )}
      {steps.length === 0 ? null : (
        <p className={`text-xs ${M}`}>Recovery steps: {steps.join(' → ')}</p>
      )}
      <p className={`text-[11px] ${M}`}>
        A guardian dog is a working animal: the herd page never offers it a
        sale. Retiring it is a separate flow and the engine has no sale path.
      </p>
    </section>
  );
}

function pondPrefill(
  action: GameActionView,
  pondId: string,
): Record<string, unknown> {
  for (const key of ['pondId', 'pond_id']) {
    if (action.propertyKeys.includes(key)) return { [key]: pondId };
  }
  return {};
}

function PondCard({
  ponds,
  actions,
  onOpenAction,
}: {
  ponds: readonly PondView[];
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const harvest = actions.find((a) => a.toolName === 'harvest_fish_pond');
  const stock = actions.find((a) => a.toolName === 'stock_fish_pond');
  const manage = actions.find((a) => a.toolName === 'manage_fish_pond');
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <CardTitle>Fish ponds</CardTitle>
          <Badge variant="secondary">
            {ponds.length} pond{ponds.length === 1 ? '' : 's'}
          </Badge>
        </div>
        {ponds.length === 0 ? (
          <div className="space-y-1.5 text-xs">
            <p className="text-sm">
              No fish ponds yet. A pond is sited on a field and stocked with
              fingerlings; it is the field's water source that fills it.
            </p>
            <p className="text-muted-foreground">
              Capital cost is shown in the action preview before you commit.
              Delivered water is not published, so the manage action is what
              tops a pond up.
            </p>
            <div className="flex flex-wrap gap-1">
              {stock === undefined ? null : (
                <>
                  <Button
                    size="sm"
                    className="min-h-11"
                    variant="outline"
                    disabled={!stock.available}
                    title={stock.reason ?? stock.description}
                    aria-label={
                      stock.available
                        ? undefined
                        : `${stock.label} — unavailable: ${stock.reason ?? stock.description}`
                    }
                    onClick={() => onOpenAction(stock.id)}
                  >
                    {stock.label}
                  </Button>
                  {stock.available ? null : (
                    <span className="self-center text-[11px] text-warning">
                      {stock.reason ?? stock.description}
                    </span>
                  )}
                </>
              )}
              {manage === undefined ? null : (
                <Button
                  size="sm"
                  className="min-h-11"
                  variant="outline"
                  disabled={!manage.available}
                  title={manage.reason ?? manage.description}
                  aria-label={
                    manage.available
                      ? undefined
                      : `${manage.label} — unavailable: ${manage.reason ?? manage.description}`
                  }
                  onClick={() => onOpenAction(manage.id)}
                >
                  {manage.label}
                </Button>
              )}
              {harvest === undefined ? null : (
                <Button
                  size="sm"
                  className="min-h-11"
                  variant="outline"
                  disabled={!harvest.available}
                  title={harvest.reason ?? harvest.description}
                  aria-label={
                    harvest.available
                      ? undefined
                      : `${harvest.label} — unavailable: ${harvest.reason ?? harvest.description}`
                  }
                  onClick={() => onOpenAction(harvest.id)}
                >
                  {harvest.label}
                </Button>
              )}
            </div>
          </div>
        ) : null}
        {ponds.map((pond, pondIndex) => {
          const rows: HerdLine[] = [
            { label: 'Field', value: pond.fieldId },
            { label: 'Acres', value: String(pond.acres) },
            { label: 'Fingerlings', value: String(pond.fingerlings) },
            { label: 'Health', value: `${pond.healthPct}%` },
            ...(pond.survivalPct === undefined
              ? []
              : [{ label: 'Survival', value: `${pond.survivalPct}%` }]),
            ...(pond.oxygenPct === undefined
              ? []
              : [
                  {
                    label: 'Oxygen',
                    value: `${pond.oxygenPct}%`,
                    tone: (pond.oxygenPct < 60
                      ? 'danger'
                      : pond.oxygenPct < 80
                        ? 'warning'
                        : 'success') as HerdLine['tone'],
                  },
                ]),
            ...(pond.diseasePressurePct === undefined
              ? []
              : [
                  {
                    label: 'Disease pressure',
                    value: `${pond.diseasePressurePct}%`,
                    tone: (pond.diseasePressurePct > 30
                      ? 'warning'
                      : 'info') as HerdLine['tone'],
                  },
                ]),
            ...(pond.conditionPct === undefined
              ? []
              : [{ label: 'Structure', value: `${pond.conditionPct}%` }]),
            ...(pond.ration === undefined
              ? []
              : [{ label: 'Ration', value: pond.ration }]),
            ...(pond.grade === undefined
              ? []
              : [
                  {
                    label: 'Grade',
                    value: `${pond.grade} (persisted)`,
                  },
                ]),
            ...(pond.inSeason === undefined
              ? []
              : [
                  {
                    label: 'In season',
                    value: pond.inSeason ? 'yes' : 'no',
                    tone: (pond.inSeason
                      ? 'success'
                      : 'warning') as HerdLine['tone'],
                  },
                ]),
            ...(pond.seasonStartDay === undefined ||
            pond.seasonEndDay === undefined
              ? []
              : [
                  {
                    label: 'Season window',
                    value: `day ${pond.seasonStartDay}-${pond.seasonEndDay}`,
                  },
                ]),
            ...(pond.daysPastMaturity === undefined ||
            pond.daysPastMaturity <= 0
              ? []
              : [
                  {
                    label: 'Days past maturity',
                    value: String(pond.daysPastMaturity),
                    tone: 'warning' as const,
                  },
                ]),
            ...(pond.estimatedHarvestLb === undefined
              ? []
              : [
                  {
                    label: 'Est. harvest weight',
                    value: `${pond.estimatedHarvestLb} lb est.${
                      pond.harvestEstimateBasis === undefined
                        ? ''
                        : ` · ${pond.harvestEstimateBasis}`
                    }`,
                  },
                ]),
            ...(pond.lateHarvestMortalityEstimatePct === undefined
              ? []
              : [
                  {
                    label: 'Late-harvest mortality',
                    value: `${pond.lateHarvestMortalityEstimatePct}% est.`,
                    tone: 'warning' as const,
                  },
                ]),
          ];
          const harvestArgs =
            harvest === undefined ? {} : pondPrefill(harvest, pond.id);
          const stockArgs =
            stock === undefined ? {} : pondPrefill(stock, pond.id);
          const careArgs =
            manage === undefined ? {} : pondPrefill(manage, pond.id);
          return (
            <div key={pond.id} className="space-y-1.5 rounded border p-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span title={pond.id}>Pond {pondIndex + 1}</span>
                {pond.harvestReady ? (
                  <Badge variant="secondary">Harvest ready</Badge>
                ) : (
                  <Badge variant="outline">
                    {pond.daysRemaining} day(s) to grow-out
                  </Badge>
                )}
                {pond.gradeSettlementInput === true ? (
                  <Badge variant="outline">Grade settles</Badge>
                ) : null}
              </div>
              <Progress
                value={pond.growthDays ?? pond.daysGrowing}
                max={
                  pond.growthTargetDays ??
                  Math.max(
                    1,
                    (pond.growthDays ?? pond.daysGrowing) + pond.daysRemaining,
                  )
                }
                aria-label={`${pond.id} grow-out progress`}
              />
              <LineTable label={`Pond ${pondIndex + 1}`} rows={rows} />
              {manage === undefined ? null : (
                <div className="flex flex-wrap items-center gap-1 text-[11px]">
                  <span className={M}>Ration:</span>
                  {(['plan', 'under', 'over'] as const).map((choice) => (
                    <Button
                      key={choice}
                      size="xs"
                      variant={pond.ration === choice ? 'default' : 'outline'}
                      disabled={!manage.available}
                      title={
                        manage.available
                          ? `Feed the pond on the ${choice} ration`
                          : (manage.reason ?? manage.description)
                      }
                      onClick={() =>
                        onOpenAction(manage.id, {
                          ...careArgs,
                          ration: choice,
                        })
                      }
                    >
                      {titleCase(choice)}
                    </Button>
                  ))}
                </div>
              )}
              <p className={`text-[11px] ${M}`}>
                {pond.waterLToday === undefined
                  ? 'Water required today not reported'
                  : `Water required today ${pond.waterLToday} L`}
                {pond.waterLPerAcreToday === undefined
                  ? ''
                  : ` (${pond.waterLPerAcreToday} L/acre)`}
                {' · '}delivered water is not published; the care action is what
                tops the pond up.
              </p>
              <div className="flex flex-wrap gap-1">
                {harvest === undefined ||
                Object.keys(harvestArgs).length === 0 ? null : (
                  <Button
                    size="sm"
                    className="min-h-11"
                    variant="outline"
                    disabled={!harvest.available}
                    title={harvest.reason ?? harvest.description}
                    aria-label={
                      harvest.available
                        ? undefined
                        : `${harvest.label} — unavailable: ${harvest.reason ?? harvest.description}`
                    }
                    onClick={() => onOpenAction(harvest.id, harvestArgs)}
                  >
                    {harvest.label}
                  </Button>
                )}
                {stock === undefined ||
                Object.keys(stockArgs).length === 0 ? null : (
                  <>
                    <Button
                      size="sm"
                      className="min-h-11"
                      variant="outline"
                      disabled={!stock.available}
                      title={stock.reason ?? stock.description}
                      aria-label={
                        stock.available
                          ? undefined
                          : `${stock.label} — unavailable: ${stock.reason ?? stock.description}`
                      }
                      onClick={() => onOpenAction(stock.id, stockArgs)}
                    >
                      {stock.label}
                    </Button>
                    {stock.available ? null : (
                      <span className="self-center text-[11px] text-warning">
                        {stock.reason ?? stock.description}
                      </span>
                    )}
                  </>
                )}
                {manage === undefined ||
                Object.keys(careArgs).length === 0 ? null : (
                  <Button
                    size="sm"
                    className="min-h-11"
                    variant="outline"
                    disabled={!manage.available}
                    title={manage.reason ?? manage.description}
                    aria-label={
                      manage.available
                        ? undefined
                        : `${manage.label} — unavailable: ${manage.reason ?? manage.description}`
                    }
                    onClick={() => onOpenAction(manage.id, careArgs)}
                  >
                    {manage.label}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function SpeciesChores({
  chores,
  actions,
  onOpenAction,
}: {
  chores: SpeciesChoresDeskView;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const choreAction = actions.find(
    (entry) => entry.toolName === 'perform_species_chore',
  );
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <CardTitle>Species chores</CardTitle>
          <Badge variant={chores.due > 0 ? 'destructive' : 'secondary'}>
            {chores.due} due
          </Badge>
        </div>
        {chores.chores.length === 0 ? (
          <p className={`text-sm ${M}`}>
            No species chores are due. Register a species detail to start the
            chore calendar.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {chores.chores.map((chore) => (
              <li
                key={chore.id}
                className="flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1"
              >
                <Badge
                  variant={
                    chore.severity === 'high'
                      ? 'destructive'
                      : chore.severity === 'medium'
                        ? 'secondary'
                        : 'outline'
                  }
                >
                  {titleCase(chore.severity)}
                </Badge>
                <span>{chore.message}</span>
                <span className={`tabular-nums ${M}`}>
                  due day {chore.dueDay}
                </span>
                {choreAction === undefined ? (
                  <span className={M}>
                    Next step: {toolCapabilityLabel(chore.enablingTool)}
                  </span>
                ) : (
                  <Button
                    size="sm"
                    className="min-h-11"
                    variant="outline"
                    disabled={!choreAction.available}
                    title={choreAction.reason ?? choreAction.description}
                    aria-label={
                      choreAction.available
                        ? undefined
                        : `${choreAction.label} — unavailable: ${choreAction.reason ?? choreAction.description}`
                    }
                    onClick={() => {
                      const prefill: Record<string, unknown> = {
                        choreId: chore.choreId,
                      };
                      if (
                        chore.herdId !== undefined &&
                        choreAction.propertyKeys.includes('herd_id')
                      ) {
                        prefill['herd_id'] = chore.herdId;
                      }
                      onOpenAction(choreAction.id, prefill);
                    }}
                  >
                    {choreAction.label}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {chores.chores.length >= chores.due ? null : (
          <p className={`text-[11px] ${M}`}>
            Showing {chores.chores.length} of {chores.due}; the projection is
            capped and repeats on the next turn.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function GrazingPanel({
  herd,
  weather,
}: {
  herd: HerdSnapshot;
  weather?: {
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly relativeHumidityPct: number;
  };
}) {
  const rows: HerdLine[] = [];
  const thi = asNumberLike(herd.thi);
  if (thi !== undefined) {
    rows.push({
      label: 'Heat index (THI)',
      value: `${thi} · ${thi >= 80 ? 'danger band' : thi >= 72 ? 'heat-stress band' : 'comfort band'} (unitless index)`,
      tone: thi >= 80 ? 'danger' : thi >= 72 ? 'warning' : 'success',
    });
  }
  const chill = asNumberLike(herd.windChillC);
  if (chill !== undefined) {
    rows.push({ label: 'Wind chill', value: `${chill} °C` });
  }
  const threshold = asNumberLike(herd.thermalThreshold);
  if (threshold !== undefined) {
    rows.push({
      label: 'Heat threshold',
      value: `${threshold} · heat stress begins above this index`,
    });
  }
  const heatCeiling = asNumberLike(herd.heatCeilingC);
  if (heatCeiling !== undefined) {
    rows.push({
      label: 'Heat ceiling',
      value: `${heatCeiling} °C · intake penalties max out here`,
    });
  }
  const fertilityCeiling = asNumberLike(herd.heatFertilityCeilingC);
  if (fertilityCeiling !== undefined) {
    rows.push({
      label: 'Fertility ceiling',
      value: `${fertilityCeiling} °C · fertility penalty maxes out`,
    });
  }
  if (herd.heatDanger === true) {
    rows.push({ label: 'Heat danger', value: 'yes', tone: 'danger' });
  }
  if (herd.coldDanger === true) {
    rows.push({ label: 'Cold danger', value: 'yes', tone: 'danger' });
  }
  const drought = asNumberLike(herd.droughtForageFactor);
  if (drought !== undefined) {
    rows.push({
      label: 'Drought forage factor',
      value: String(drought),
      tone: drought < 1 ? 'warning' : 'success',
    });
  }
  const cover = asNumberLike(herd.coverDaysRemaining);
  if (cover !== undefined) {
    rows.push({
      label: 'Forage cover',
      value: `${cover} day(s)`,
      tone: cover < 7 ? 'danger' : cover < 21 ? 'warning' : 'success',
    });
  }
  if (typeof herd.shelterKind === 'string') {
    rows.push({
      label: 'Shelter',
      value: titleCase(herd.shelterKind.replace(/[_-]+/g, ' ')),
    });
  }
  if (herd.heaterEffective === true) {
    rows.push({ label: 'Heated water', value: 'yes', tone: 'success' });
  } else if (herd.heaterEffective === false) {
    rows.push({
      label: 'Heated water',
      value: 'no - trough can freeze',
      tone: 'warning',
    });
  }
  const ventilation = asNumberLike(herd.ventilationAirflowHours);
  if (ventilation !== undefined) {
    rows.push({
      label: 'Ventilation delivered',
      value: `${ventilation} h`,
    });
  }
  const frozen =
    asNumberLike(herd.frozenFraction) ??
    nutritionReadout(herd)?.frozenWaterFraction;
  if (frozen !== undefined) {
    rows.push({
      label: 'Frozen water share',
      value: `${Math.round(frozen * 100)}%`,
      tone: frozen > 0 ? 'warning' : 'success',
    });
  }
  if (weather !== undefined) {
    rows.push({
      label: 'Outside today',
      value: `high ${weather.tMaxC} °C · low ${weather.tMinC} °C · humidity ${weather.relativeHumidityPct}%`,
    });
    if (weather.tMinC <= 0) {
      rows.push({
        label: 'Frost tonight',
        value: 'yes - protect water lines and newborns',
        tone: 'danger',
      });
    }
    if (thi !== undefined && thi >= 72 && weather.tMaxC >= 25) {
      rows.push({
        label: 'Weather join',
        value: `today's ${weather.tMaxC} °C at ${weather.relativeHumidityPct}% humidity is why the herd heat index reads ${thi}: intake drops and water demand rises`,
        tone: thi >= 80 ? 'danger' : 'warning',
      });
    }
  }
  return (
    <section aria-label="Grazing" className="space-y-2">
      <h4 className={H}>Grazing and heat</h4>
      {rows.length === 0 ? (
        <NotPublished
          label="Grazing"
          reason="this herd row publishes no weather index or forage cover reading."
        />
      ) : (
        <LineTable label="Grazing and heat" rows={rows} />
      )}
      <NotPublished
        label="Paddock rest"
        reason="the herd row carries no paddock id; the Pasture board below lists each paddock's rest, fence, water and rotation verdict."
      />
    </section>
  );
}

function asNumberLike(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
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

function HerdPage({
  herd,
  housings,
  records,
  alerts,
  currentDay,
  currentYearIndex,
  parlour,
  milkQuality,
  weather,
  poultryNextActions,
  pasture,
  actions,
  onOpenAction,
  onClose,
  onOpenDesk,
}: {
  herd: HerdSnapshot;
  housings: readonly HousingChoice[];
  records: Ctx['records'];
  alerts: Ctx['alerts'];
  currentDay: number;
  currentYearIndex?: number;
  weather?: {
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly relativeHumidityPct: number;
  };
  parlour?: {
    readonly milkingsDue: number;
    readonly milkingsDone: number;
    readonly milkingsMissed: number;
    readonly scc: number | null;
    readonly mastitisCases: number;
    readonly qualifiedCrew: number;
    readonly enablingTool: string;
  };
  milkQuality?: {
    readonly milkGrade?: {
      readonly grade: string;
      readonly multiplier: number;
      readonly reasons: readonly string[];
    } | null;
    /** Engine SCC settlement factor (1 = no discount). */
    readonly sccDiscountFactor?: number;
    /** Yield share kept after missed milkings (each miss cuts 15%). */
    readonly missedMilkingFactor?: number | null;
  };
  poultryNextActions?: readonly {
    readonly id: string;
    readonly kind: string;
    readonly message: string;
    readonly severity: string;
    readonly enablingTool: string;
  }[];
  pasture?: PastureDeskView;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
  onClose: () => void;
  onOpenDesk?: DeskProps['onOpenDesk'];
}) {
  const [tab, setTab] = useState<HerdTabId>('home');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sections = herdSections(herd, housings, records);
  const timeline = reproTimeline(herd, currentDay, currentYearIndex);
  const production = productionCard(herd);
  const quotes = cullQuote(records, herd.id);
  const rations = rationSummary(records, herd.id);
  const clocks = withdrawalClocks(herd, records);
  const gate = saleGate(herd, records);
  const alertLines = herdAlerts(alerts, herd.id);
  const condition = herdConditionBand(herd);
  const reserves = herdReserveMeters(herd);
  const lifecycle = herdLifecycle(herd, currentDay, currentYearIndex);
  const history = herdHistory(records, herd.id);
  const tabs = herdTabsFor(herd.species);
  const activeTab = tabs.find((entry) => entry.id === tab);
  const saleBlockReason = saleBlock(herd, records);
  const saleActions = actions.filter(
    (a) =>
      isSaleAction(a.id) && Object.keys(prefill(a, 'herd', herd.id)).length > 0,
  );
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
    value: `${clock.days} ${/tick/i.test(clock.label) ? 'tick(s)' : 'day(s)'}${
      /tick/i.test(clock.label) || clock.days <= 0
        ? ''
        : ` · earliest legal sale day ${currentDay + clock.days}`
    }`,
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
    const index = tabs.findIndex((entry) => entry.id === tab);
    let next: number | undefined;
    if (event.key === 'ArrowRight') {
      next = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = tabs.length - 1;
    }
    if (next === undefined) return;
    const target = tabs[next];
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
          <span className="text-sm font-medium">
            {herdEntityLabel({
              herdId: herd.id,
              head: herd.head,
              species: herd.species,
            })}
          </span>
          {onOpenDesk === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="ml-auto min-h-11"
              onClick={() => onOpenDesk('manure')}
            >
              Manure desk
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className={
              onOpenDesk === undefined ? 'ml-auto min-h-11' : 'min-h-11'
            }
            onClick={onClose}
          >
            Close herd page
          </Button>
        </div>
        <SaleGateBanner
          gate={gate}
          actions={actions}
          onOpenAction={onOpenAction}
        />
        {(() => {
          const standstill = standstillReadout(herd);
          if (standstill === undefined) return null;
          const parts = [
            standstill.quarantined ? 'Quarantine' : 'Movement standstill',
            standstill.daysRemaining > 0
              ? `${standstill.daysRemaining} day(s) left`
              : undefined,
          ].filter((part): part is string => part !== undefined);
          return (
            <div
              role="status"
              className="rounded border border-destructive/50 bg-destructive/10 px-2 py-1 text-xs text-destructive"
            >
              {parts.join(' · ')} — sales and movements are blocked until the
              hold clears.
            </div>
          );
        })()}
        <SpeciesHeader herd={herd} />
        {(() => {
          const drought = asNumberLike(herd.droughtForageFactor);
          if (drought === undefined || drought >= 1) return null;
          return (
            <div
              role="status"
              className="rounded border border-warning/50 bg-warning/10 px-2 py-1 text-xs text-warning"
            >
              Drought is cutting forage growth to {Math.round(drought * 100)}%
              of normal (×{drought} forage factor). Grazing cover is falling
              faster than usual.
            </div>
          );
        })()}
        <div
          role="tablist"
          aria-label="Herd page sections"
          className="flex flex-wrap gap-1"
        >
          {tabs.map((entry, index) => {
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
                className={`fb-focus min-h-11 rounded border px-3 py-2 text-sm ${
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
              <RationCard
                herd={herd}
                actions={actions}
                onOpenAction={onOpenAction}
                currentYearIndex={currentYearIndex}
              />
              {herd.capacityHead !== undefined && herd.capacityHead > 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  Pen density: {herd.head} / {herd.capacityHead} head (
                  {Math.round((herd.head / herd.capacityHead) * 100)}% of
                  capacity)
                </p>
              ) : null}
              {nutritionReadout(herd)?.waterDaysRemaining ===
              undefined ? null : (
                <p className="text-[11px] text-muted-foreground">
                  Water delivery: {nutritionReadout(herd)?.waterDaysRemaining}{' '}
                  day(s) of reserve
                </p>
              )}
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
              <TreatmentClockList herd={herd} />
              {section('health')}
              <SectionBlock
                title="Withdrawal clocks"
                empty="No withdrawal clocks reported."
                rows={clockRows}
              />
              <MineralsPanel herd={herd} />
              <AlertBlock alerts={alertLines} />
              <NotPublished
                label="Infection level"
                reason="the engine keeps a herd's hidden infection level out of the observation until an animal shows disease; the care card and alerts above are the published signal."
              />
            </>
          ) : tab === 'breeding' ? (
            <>
              {section('reproduction')}
              <div className="grid gap-3 md:grid-cols-2">
                <ReproTimeline items={timeline} />
                <LifecycleRows stages={lifecycle} />
              </div>
              <CalvingRiskPanel herd={herd} />
              {Array.isArray(herd.syncProtocols) &&
              herd.syncProtocols.length > 0 ? (
                <section
                  aria-label="Timed AI protocols"
                  className="space-y-1 text-xs"
                >
                  <h4 className={H}>Timed AI</h4>
                  <ul className="space-y-1">
                    {herd.syncProtocols.map((raw) => {
                      const row = asRecord(raw);
                      const id = typeof row['id'] === 'string' ? row['id'] : '';
                      const days = asNumberLike(row['daysUntilAi']);
                      const overdue = row['overdue'] === true;
                      return (
                        <li
                          key={id}
                          className="flex flex-wrap items-baseline gap-2"
                        >
                          <span className="font-medium">{id}</span>
                          {days === undefined ? null : (
                            <Badge
                              variant={overdue ? 'destructive' : 'outline'}
                            >
                              {overdue
                                ? `AI overdue by ${Math.abs(days)} day(s)`
                                : days === 0
                                  ? 'AI due today'
                                  : `AI in ${days} day(s)`}
                            </Badge>
                          )}
                          <span className={M}>
                            a booked AI is not a pregnancy; it resolves at Night
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}
            </>
          ) : tab === 'eggs' ? (
            <EggPanel
              herd={herd}
              actions={actions}
              onOpenAction={onOpenAction}
            />
          ) : tab === 'lifecycle' ? (
            <LifecyclePanel
              herd={herd}
              currentDay={currentDay}
              currentYearIndex={currentYearIndex}
              actions={actions}
              onOpenAction={onOpenAction}
              {...(poultryNextActions === undefined
                ? {}
                : { poultryNextActions })}
            />
          ) : tab === 'milking' ? (
            <MilkingPanel
              herd={herd}
              parlour={parlour}
              milkQuality={milkQuality}
              actions={actions}
              onOpenAction={onOpenAction}
            />
          ) : tab === 'wool' ? (
            <WoolPanel
              herd={herd}
              actions={actions}
              onOpenAction={onOpenAction}
              parasiteLoad={pasture?.paddocks.find(
                (row) => row.herdId === herd.id,
              )}
            />
          ) : tab === 'batch' ? (
            <BatchPanel herd={herd} />
          ) : tab === 'litter' ? (
            <LitterPanel herd={herd} />
          ) : tab === 'protection' ? (
            <ProtectionPanel
              herd={herd}
              paddock={pasture?.paddocks.find((row) => row.herdId === herd.id)}
            />
          ) : tab === 'grazing' ? (
            <GrazingPanel herd={herd} weather={weather} />
          ) : tab === 'sell' ? (
            <>
              {saleActions.length === 0 ? null : (
                <div className="flex flex-wrap gap-1">
                  {saleActions.map((action) => {
                    const blocked = saleBlockReason !== undefined;
                    const available = action.available && !blocked;
                    const reason =
                      action.reason ??
                      saleBlockReason?.reason ??
                      action.description;
                    return (
                      <Button
                        key={action.id}
                        size="sm"
                        className="min-h-11"
                        variant="outline"
                        disabled={!available}
                        title={reason}
                        aria-label={
                          available
                            ? action.label
                            : `${action.label} — unavailable: ${reason}`
                        }
                        onClick={() =>
                          onOpenAction(
                            action.id,
                            prefill(action, 'herd', herd.id),
                          )
                        }
                      >
                        {action.label}
                      </Button>
                    );
                  })}
                </div>
              )}
              <MineralsPanel herd={herd} />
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
    const ration = rationReadout(snapshot);
    const species = String(
      pick(row, ['speciesId', 'species', 'kind', 'type']) ?? 'unknown',
    );
    return [
      {
        id,
        species,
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
        ...(ration === undefined ? {} : { ration }),
        ...(block === undefined ? {} : { saleBlock: block }),
        actions: tools
          .filter((a) => Object.keys(prefill(a, 'herd', id)).length > 0)
          // A guardian dog is a working animal: no sale-class verb is offered
          // until the engine publishes a guardian-specific refusal code.
          .filter((a) => speciesSellable(species) || !isSaleAction(a.id))
          .map((a) =>
            block !== undefined && isSaleAction(a.id)
              ? {
                  ...a,
                  available: false,
                  reason: a.reason ?? block.reason,
                }
              : a,
          ),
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
        <Badge variant="outline">{titleCase(selected.kind)}</Badge>
        <span className="text-sm" title={selected.id}>
          {selected.label ?? 'Name not published'}
        </span>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto min-h-11"
          aria-label="Copy record id"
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

/**
 * Care due for one herd, read from `readiness.herdCare`. Every chip is an
 * engine value; a missing figure is simply absent rather than guessed.
 */
const CARE_DUE_LABELS: Readonly<Record<string, string>> = {
  feed: 'Feed',
  water: 'Water',
  bedding: 'Bedding',
  pen_cleaning_due: 'Pen cleaning',
  vet: 'Vet visit',
  inspection: 'Inspection',
  feed_reserve_empty: 'Feed reserve empty',
  water_reserve_empty: 'Water reserve empty',
};

function careDueLabel(code: string): string {
  return CARE_DUE_LABELS[code] ?? titleCase(code.replace(/[_-]+/g, ' '));
}

function CareDueCard({ row }: { row: HerdCareRow }) {
  const disease = row.disease;
  return (
    <div className="flex flex-wrap items-center gap-1 text-[10px]">
      {row.due.length === 0 ? null : (
        <Badge variant="destructive">
          Care due: {row.due.map(careDueLabel).join(', ')}
          {row.dueDay === undefined
            ? ' · due day not reported'
            : ` · ${row.dueYearIndex === undefined ? '' : `year ${row.dueYearIndex + 1} `}day ${row.dueDay}${
                row.daysUntilDue === undefined
                  ? ''
                  : row.daysUntilDue < 0
                    ? ` (${-row.daysUntilDue}d overdue)`
                    : row.daysUntilDue === 0
                      ? ' (due today)'
                      : ` (in ${row.daysUntilDue}d)`
              }`}
        </Badge>
      )}
      {row.healthPenaltyPerDay !== undefined && row.healthPenaltyPerDay > 0 ? (
        <Badge variant="destructive">
          Health -{row.healthPenaltyPerDay}/day
        </Badge>
      ) : null}
      {row.neglected ? <Badge variant="destructive">Neglected</Badge> : null}
      {row.blockedCapabilities.length === 0 ? null : (
        <Badge
          variant="outline"
          title="Capabilities the engine currently blocks for this herd"
        >
          Blocked: {row.blockedCapabilities.map(toolCapabilityLabel).join(', ')}
        </Badge>
      )}
      {row.alternatives.length === 0 ? null : (
        <Badge variant="outline">
          Alternatives: {row.alternatives.join(', ')}
        </Badge>
      )}
      {row.withdrawalTicks > 0 ? (
        <Badge variant="outline">
          Withdrawal {Math.round((row.withdrawalTicks / 4) * 10) / 10} day(s)
        </Badge>
      ) : null}
      {disease === undefined ? null : (
        <Badge variant={disease.quarantined ? 'destructive' : 'outline'}>
          {titleCase(disease.pathogen)} · severity {disease.severity}
          {disease.contactFactor === undefined
            ? ''
            : ` · contact ×${disease.contactFactor}`}
          {disease.neighbourPressure === undefined
            ? ''
            : ` · neighbour ×${disease.neighbourPressure}`}
          {disease.quarantined ? ' · quarantine' : ''}
        </Badge>
      )}
      {row.beddingAgeDays === undefined ? null : (
        <Badge variant={row.beddingAgeDays > 7 ? 'destructive' : 'outline'}>
          Bedding {row.beddingAgeDays}d
        </Badge>
      )}
      {row.housingHeadroom === undefined ? null : (
        <Badge variant={row.housingHeadroom < 0 ? 'destructive' : 'outline'}>
          Headroom {row.housingHeadroom}
        </Badge>
      )}
      {row.diagnostics.map((diagnostic, index) => (
        <Badge
          key={`${diagnostic.kind}-${index}`}
          variant="outline"
          title={diagnostic.basis}
        >
          {titleCase(diagnostic.kind)} {diagnostic.value}
          {diagnostic.day === undefined ? '' : ` · day ${diagnostic.day}`}
        </Badge>
      ))}
      {row.enablingTool === undefined ? null : (
        <span className="rounded border px-1.5 py-0.5">
          {toolCapabilityLabel(row.enablingTool)}
        </span>
      )}
      {row.alternatives.length === 0 ? null : (
        <span className="text-muted-foreground">
          or {row.alternatives.join(', ')}
        </span>
      )}
    </div>
  );
}

const PASTURE_ACTION_LABELS: Readonly<Record<string, string>> = {
  check_rotation: 'Check rotation',
  rotate_pasture: 'Rotate on',
  graze_paddock: 'Graze',
  fence_check: 'Check fence',
  heat_paddock_water: 'Heat water',
};

function paddockPrefill(
  action: GameActionView,
  paddockId: string,
): Record<string, unknown> {
  for (const key of ['paddockId', 'paddock_id']) {
    if (action.propertyKeys.includes(key)) return { [key]: paddockId };
  }
  return {};
}

function PastureActionButtons({
  actions,
  paddockId,
  names,
  onOpenAction,
}: {
  actions: readonly GameActionView[];
  paddockId: string;
  names: readonly string[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {names.map((name) => {
        const action = actions.find((entry) => entry.toolName === name);
        if (action === undefined) return null;
        return (
          <Button
            key={name}
            size="sm"
            className="min-h-11"
            variant="outline"
            disabled={!action.available}
            title={action.reason ?? action.description}
            aria-label={
              action.available
                ? undefined
                : `${action.label} — unavailable: ${action.reason ?? action.description}`
            }
            onClick={() =>
              onOpenAction(action.id, paddockPrefill(action, paddockId))
            }
          >
            {PASTURE_ACTION_LABELS[name] ?? action.label}
          </Button>
        );
      })}
    </div>
  );
}

function rotationLabel(rotation: PasturePaddockView['rotation']): string {
  if (rotation.code === 'READY') return 'Ready';
  if (rotation.code === 'FENCE_DOWN') return 'Fence down';
  if (rotation.code === 'WATER_FROZEN') return 'Water frozen';
  return rotation.restDaysShort > 0
    ? `Rest ${rotation.restDaysShort}d more`
    : 'Rest required';
}

function RotationBoard({
  paddocks,
  actions,
  onOpenAction,
}: {
  paddocks: readonly PasturePaddockView[];
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const sorted = [...paddocks].sort((a, b) => b.restDays - a.restDays);
  // The pasture projection publishes paddock ids only; number them for
  // display and keep the id in a title for technical detail.
  const paddockLabels = new Map(
    paddocks.map((paddock, index) => [
      paddock.paddockId,
      `Paddock ${index + 1}`,
    ]),
  );
  const labelFor = (paddockId: string): string =>
    paddockLabels.get(paddockId) ?? 'Paddock';
  const next = sorted.find((paddock) => paddock.rotation.ok);
  const mostRested = next ?? sorted[0];
  const blocked = sorted.filter((paddock) => !paddock.rotation.ok);
  const establishAction = actions.find(
    (entry) => entry.toolName === 'establish_paddock',
  );
  return (
    <section aria-label="Rotation board" className="space-y-2">
      <h4 className={H}>Rotation board</h4>
      {mostRested === undefined ? (
        <>
          <p className={`text-xs ${M}`}>
            No paddocks yet. Establish one from a pasture field to start a
            rotation.
          </p>
          {establishAction === undefined ? null : (
            <Button
              size="sm"
              className="min-h-11"
              variant="outline"
              disabled={!establishAction.available}
              title={establishAction.reason ?? establishAction.description}
              aria-label={
                establishAction.available
                  ? undefined
                  : `${establishAction.label} — unavailable: ${establishAction.reason ?? establishAction.description}`
              }
              onClick={() => onOpenAction(establishAction.id, {})}
            >
              {establishAction.label}
            </Button>
          )}
        </>
      ) : next === undefined ? (
        <p className={`text-xs ${M}`}>
          No paddock is ready to enter.{' '}
          <span title={mostRested.paddockId}>
            {labelFor(mostRested.paddockId)}
          </span>{' '}
          has the most rest at {mostRested.restDays} days.
        </p>
      ) : (
        <p className={`text-xs ${M}`}>
          Next: <span title={next.paddockId}>{labelFor(next.paddockId)}</span>{' '}
          because {next.restDays} rest days
          {next.residualCm === null
            ? ''
            : ` and ${next.residualCm} cm residual`}
          .
        </p>
      )}
      {mostRested === undefined ? null : blocked.length === 0 ? (
        <p className="text-xs text-success">
          Every paddock is fenced, watered and rested.
        </p>
      ) : (
        <p className="flex flex-wrap gap-x-2 text-xs">
          <span className="font-medium">Needs you:</span>
          {blocked.map((paddock) => (
            <span
              key={paddock.paddockId}
              className={
                paddock.fenceOk && paddock.waterHeated ? M : 'text-destructive'
              }
            >
              <span title={paddock.paddockId}>
                {labelFor(paddock.paddockId)}
              </span>{' '}
              {rotationLabel(paddock.rotation)}
            </span>
          ))}
        </p>
      )}
      {sorted.map((paddock) => (
        <div
          key={paddock.paddockId}
          className="space-y-1 rounded border p-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span title={paddock.paddockId}>{labelFor(paddock.paddockId)}</span>
            {paddock.acres === undefined ? null : (
              <span className={M}>{paddock.acres} acres</span>
            )}
            {paddock.forageKgHa === undefined ? null : (
              <span className={M}>{paddock.forageKgHa} kg/ha</span>
            )}
            <Badge variant={paddock.rotation.ok ? 'secondary' : 'outline'}>
              {rotationLabel(paddock.rotation)}
            </Badge>
            {paddock.herdId === null ? (
              <Badge variant="outline">Empty</Badge>
            ) : (
              <Badge variant="secondary">Herd {paddock.herdId}</Badge>
            )}
          </div>
          <Progress
            value={Math.min(paddock.restDays, paddock.restDaysRequired)}
            max={Math.max(1, paddock.restDaysRequired)}
            aria-label={`${paddock.paddockId} rest ${paddock.restDays} of ${paddock.restDaysRequired} days`}
          />
          <p className="flex flex-wrap gap-x-2 gap-y-0.5">
            <span className="tabular-nums">
              Rest {paddock.restDays}/{paddock.restDaysRequired} d
            </span>
            <span className={M}>
              Parasites {paddock.parasiteBand} · {paddock.daysToClean} d to
              clean
            </span>
            <span className={M}>
              Residual{' '}
              {paddock.residualCm === null
                ? 'not published'
                : `${paddock.residualCm} cm (${paddock.residualBand})`}
            </span>
            <span
              className={paddock.fenceOk ? 'text-success' : 'text-destructive'}
            >
              Fence {paddock.fenceOk ? 'ok' : 'down'}
            </span>
            <span className={paddock.waterHeated ? 'text-success' : M}>
              Water {paddock.waterHeated ? 'heated' : 'unheated'}
            </span>
          </p>
          {paddock.residualBand === 'low' ? (
            <p className="text-[11px] text-warning">
              Residual is below the minimum: regrowth slows and this paddock's
              forage ceiling drops after an overgrazed bout, then recovers over
              the following rest days.
            </p>
          ) : null}
          <PastureActionButtons
            actions={actions}
            paddockId={paddock.paddockId}
            names={[
              'check_rotation',
              'rotate_pasture',
              'graze_paddock',
              ...(paddock.fenceOk ? [] : ['fence_check']),
              ...(paddock.waterHeated ? [] : ['heat_paddock_water']),
            ]}
            onOpenAction={onOpenAction}
          />
        </div>
      ))}
    </section>
  );
}

function StockingCard({
  stocking,
  pastureAcres,
  acresPerAum,
}: {
  stocking: readonly PastureStockingView[];
  pastureAcres: number;
  acresPerAum: number;
}) {
  return (
    <section aria-label="Stocking" className="space-y-2">
      <h4 className={H}>Stocking</h4>
      <p className={`text-xs ${M}`}>
        {pastureAcres} pasture acre{pastureAcres === 1 ? '' : 's'} · 1 AUM ={' '}
        {acresPerAum} acre{acresPerAum === 1 ? '' : 's'} at sustainable
        stocking.
      </p>
      {stocking.length === 0 ? (
        <p className={`text-xs ${M}`}>
          No herd is grazing; stocking pressure starts once pasture acres are
          assigned.
        </p>
      ) : (
        stocking.map((row) => (
          <div
            key={row.herdId}
            className="space-y-1 rounded border p-2 text-xs"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span title={row.herdId}>
                {herdEntityLabel({ herdId: row.herdId })}
              </span>
              <Badge variant={row.overstocked ? 'destructive' : 'secondary'}>
                {row.overstocked ? 'Over the band' : 'Within the band'}
              </Badge>
              <span className="ml-auto tabular-nums">
                {row.animalUnits} AU over {row.pastureAcres} acres
              </span>
            </div>
            <MetricGauge
              label="Stocking density"
              value={row.densityAuHa}
              max={Math.max(row.sustainableAuHa * 2, row.densityAuHa)}
              unit=" AU/ha"
              tone={
                row.overstocked
                  ? row.densityAuHa > row.sustainableAuHa * 1.5
                    ? 'danger'
                    : 'warning'
                  : 'success'
              }
            />
            <p className={M}>
              {row.densityAuHa} AU/ha against a sustainable{' '}
              {row.sustainableAuHa} AU/ha.{' '}
              {row.overstocked
                ? `While over: condition -${row.conditionPenalty} pts/day${
                    row.conditionPenaltyCap === undefined
                      ? ''
                      : ` (cap -${row.conditionPenaltyCap})`
                  } and mortality +${(row.mortalityUplift * 100).toFixed(2)}%/day${
                    row.mortalityUpliftCap === undefined
                      ? ''
                      : ` (cap +${(row.mortalityUpliftCap * 100).toFixed(2)}%/day)`
                  }.`
                : 'No overstock penalty applies.'}
            </p>
          </div>
        ))
      )}
      {stocking.length === 0 ? null : (
        <p className={`text-[11px] ${M}`}>
          Density basis: {stocking[0]?.basis ?? 'not published'}.
        </p>
      )}
      <NotPublished
        label="Per-field intake"
        reason="the livestock tick returns one herd total, not the split across fields, so density counts every assigned acre while intake is debited field by field."
      />
    </section>
  );
}

function ReservesCard({ pasture }: { pasture: PastureDeskView }) {
  const reserve = pasture.reserve;
  if (reserve === undefined) return null;
  const closure = pasture.forageBudgetClosure;
  const rows: HerdLine[] = [
    { label: 'Pasture acres', value: String(reserve.pastureAcres) },
    { label: 'Estimated hay', value: `${reserve.estimatedHayKg} kg` },
    {
      label: 'Silage quality',
      value: `${reserve.silageQualityScore}/100`,
      tone:
        reserve.silageQualityScore >= 70
          ? 'success'
          : reserve.silageQualityScore >= 45
            ? 'warning'
            : 'danger',
    },
    ...(reserve.coverDays === undefined
      ? []
      : [
          {
            label: 'Days of cover',
            value: `${reserve.coverDays} d`,
            tone:
              reserve.coverDays < 7
                ? ('danger' as const)
                : reserve.coverDays < 21
                  ? ('warning' as const)
                  : ('success' as const),
          },
        ]),
    ...(reserve.dailyForageDemandKg === undefined
      ? []
      : [
          {
            label: 'Daily forage demand',
            value: `${reserve.dailyForageDemandKg} kg/day`,
          },
        ]),
  ];
  return (
    <section aria-label="Reserves" className="space-y-2">
      <h4 className={H}>Reserves</h4>
      <LineTable label="Reserves" rows={rows} />
      <p className={`text-[11px] ${M}`}>
        Pasture intake is debited before stored feed is topped up, so grazed
        forage and reserves are never counted twice. Basis: {reserve.basis}.
      </p>
      <NotPublished
        label="Grazed intake"
        reason="the reserve slice carries stored-forage totals only; the rotation board shows what each paddock offers."
      />
      {reserve.coverDays === undefined ? (
        <NotPublished
          label="Days of cover"
          reason="no daily herd consumption is published beside the reserve, so cover days are not computed here."
        />
      ) : null}
      {closure === undefined ? null : (
        <div className="space-y-1">
          <h5 className={H}>Winter feed budget</h5>
          <LineTable
            label="Winter feed budget"
            rows={[
              {
                label: 'Target cover',
                value: `${closure.targetHeadDays} head-days`,
              },
              {
                label: 'Cover on hand',
                value: `${closure.coverHeadDays} head-days`,
                tone:
                  closure.coverShortfallHeadDays > 0 ? 'warning' : 'success',
              },
              {
                label: 'Shortfall',
                value: `${closure.coverShortfallHeadDays} head-days`,
                tone: closure.coverShortfallHeadDays > 0 ? 'danger' : 'success',
              },
              {
                label: 'Emergency feed',
                value: `${closure.emergencyFeedKg} kg`,
              },
              {
                label: 'Emergency feed cost',
                value: money(closure.emergencyFeedCostCents),
              },
            ]}
          />
          <p className={`text-[11px] ${M}`}>Basis: {closure.basis}.</p>
        </div>
      )}
      {(pasture.filingEvidence ?? []).length === 0 ? null : (
        <div className="space-y-1">
          <h5 className={H}>Disaster-aid filings</h5>
          <ul className="space-y-0.5 text-xs">
            {(pasture.filingEvidence ?? []).map((filing) => (
              <li key={filing.eventId}>
                <span className="font-medium">{filing.name}</span>
                {' · '}
                {filing.filed ? 'filed' : 'not filed'}
                {filing.claimed ? ' · claimed' : ''}
                {' · '}
                {filing.documents === undefined || filing.documents.length === 0
                  ? 'no documents on file'
                  : `${filing.documents.length} document${
                      filing.documents.length === 1 ? '' : 's'
                    } on file`}
                {filing.missingDocuments.length === 0
                  ? ''
                  : ` · missing ${filing.missingDocuments.join(', ')}`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const LEASE_VERBS = [
  { tool: 'give_lease_notice', label: 'Give notice' },
  { tool: 'request_rent_renegotiation', label: 'Renegotiate rent' },
  { tool: 'terminate_lease', label: 'End lease' },
] as const;

type DeadlineRecord = Record<string, unknown>;

function leaseDeadline(
  deadlines: readonly unknown[],
  leaseId: string,
  kind: 'notice' | 'renewal',
): DeadlineRecord | undefined {
  return deadlines
    .map(
      (entry): DeadlineRecord =>
        typeof entry === 'object' && entry !== null
          ? (entry as DeadlineRecord)
          : {},
    )
    .find((entry) => entry['id'] === `lease:${leaseId}:${kind}`);
}

function deadlineValue(deadline: DeadlineRecord): string {
  const dueDay = deadline['dueDay'];
  const daysUntil = deadline['daysUntil'];
  const parts = [
    typeof dueDay === 'number' ? `day ${dueDay}` : undefined,
    typeof daysUntil === 'number'
      ? daysUntil < 0
        ? `${-daysUntil} d late`
        : `in ${daysUntil} d`
      : undefined,
  ].filter(isDefined);
  return parts.length === 0 ? 'scheduled' : parts.join(' · ');
}

function LeaseSheet({
  leases,
  acresPerAum,
  pastureAcres,
  grazingCapacityAum,
  deadlines,
  actions,
  leaseAction,
  onOpenAction,
}: {
  leases: readonly PastureLeaseView[];
  acresPerAum: number;
  pastureAcres: number;
  grazingCapacityAum: number;
  deadlines: readonly unknown[];
  actions: readonly GameActionView[];
  leaseAction: GameActionView | undefined;
  onOpenAction: DeskProps['onOpenAction'];
}) {
  return (
    <section aria-label="Lease sheet" className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <h4 className={`${H} mb-0`}>Lease sheet</h4>
        {leaseAction === undefined ? null : (
          <Button
            size="sm"
            className="min-h-11"
            variant="outline"
            disabled={!leaseAction.available}
            title={leaseAction.reason ?? leaseAction.description}
            aria-label={
              leaseAction.available
                ? undefined
                : `${leaseAction.label} — unavailable: ${leaseAction.reason ?? leaseAction.description}`
            }
            onClick={() => onOpenAction(leaseAction.id, {})}
          >
            Lease pasture
          </Button>
        )}
      </div>
      <p className={`text-xs ${M}`}>
        Lease by acres or by AUM - exactly one basis per agreement. 1 AUM ={' '}
        {acresPerAum} acre{acresPerAum === 1 ? '' : 's'} of pasture at
        sustainable stocking, so {pastureAcres} pasture acre
        {pastureAcres === 1 ? '' : 's'} carry about {grazingCapacityAum} AUM.
      </p>
      {leases.length === 0 ? (
        <p className={`text-xs ${M}`}>
          No grazing lease yet. Sign one to add pasture acres the herd can
          rotate through.
        </p>
      ) : (
        leases.map((lease, leaseIndex) => {
          const notice = leaseDeadline(deadlines, lease.leaseId, 'notice');
          const renewal = leaseDeadline(deadlines, lease.leaseId, 'renewal');
          const rows: HerdLine[] = [
            { label: 'Acres', value: String(lease.acres) },
            ...(lease.pastureFieldId === undefined
              ? []
              : [
                  {
                    label: 'Field',
                    value: fieldEntityLabel({ fieldId: lease.pastureFieldId }),
                  },
                ]),
            ...(lease.landlordId === undefined
              ? []
              : [{ label: 'Landlord', value: lease.landlordId }]),
            ...(lease.source === undefined
              ? []
              : [{ label: 'Source', value: titleCase(lease.source) }]),
            { label: 'Annual rent', value: money(lease.annualRentCents) },
            {
              label: 'Rent per acre',
              value: money(lease.annualRentCentsPerAcre),
            },
            ...(lease.animalUnitMonths === undefined
              ? []
              : [
                  {
                    label: 'Animal-unit months',
                    value: String(lease.animalUnitMonths),
                  },
                ]),
            ...(lease.rateCentsPerAum === undefined
              ? []
              : [
                  {
                    label: 'Rate per AUM',
                    value: money(lease.rateCentsPerAum),
                  },
                ]),
            {
              label: 'Rent installments',
              value:
                lease.installments.length === 0
                  ? 'Not published'
                  : lease.installments
                      .map((amount, index) =>
                        index === 0
                          ? `1st ${money(amount)}`
                          : `2nd ${money(amount)}`,
                      )
                      .join(' · '),
            },
            {
              label: 'Notice / renewal day',
              value: `day ${lease.noticeDay} / day ${lease.renewalDay}`,
            },
            ...(lease.noticeYearIndex === undefined &&
            lease.renewalYearIndex === undefined
              ? []
              : [
                  {
                    label: 'Notice / renewal year',
                    value: `${lease.noticeYearIndex ?? 'not published'} / ${lease.renewalYearIndex ?? 'not published'}`,
                  },
                ]),
            {
              label: 'Notice deadline',
              value:
                notice === undefined
                  ? 'Not published - the deadline projection has no notice row for this lease'
                  : deadlineValue(notice),
              ...(notice === undefined ? { tone: 'muted' as const } : {}),
            },
            {
              label: 'Renewal deadline',
              value:
                renewal === undefined
                  ? 'Not published - the deadline projection has no renewal row for this lease'
                  : deadlineValue(renewal),
              ...(renewal === undefined ? { tone: 'muted' as const } : {}),
            },
            ...(lease.conservationCode === undefined
              ? []
              : [
                  { label: 'Conservation duty', value: lease.conservationCode },
                  {
                    label: 'Duty notice day',
                    value:
                      lease.conservationNoticeDay === undefined
                        ? 'Not published'
                        : String(lease.conservationNoticeDay),
                  },
                  {
                    label: 'Clawback if breached',
                    value:
                      lease.conservationClawbackCents === undefined
                        ? 'Not published'
                        : money(lease.conservationClawbackCents),
                  },
                ]),
          ];
          const basisLine =
            lease.basis === 'per_aum' &&
            lease.animalUnitMonths !== undefined &&
            lease.rateCentsPerAum !== undefined
              ? `${lease.animalUnitMonths} AUM at ${money(lease.rateCentsPerAum)}/AUM is the honoured basis`
              : `${lease.acres} acres at ${money(lease.annualRentCentsPerAcre)}/acre is the honoured basis`;
          return (
            <div key={lease.leaseId} className="space-y-1 rounded border p-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span title={lease.leaseId}>
                  Grazing lease {leaseIndex + 1}
                </span>
                <Badge variant="outline">
                  {titleCase(lease.structure ?? 'lease')}
                </Badge>
                <Badge variant="secondary">
                  {lease.basis === 'per_aum' ? 'Per AUM' : 'Per acre'}
                </Badge>
                {lease.terminated ? (
                  <Badge variant="destructive">Terminated</Badge>
                ) : null}
              </div>
              <p className={`text-[11px] ${M}`}>{basisLine}</p>
              <LineTable label={`Lease ${lease.leaseId}`} rows={rows} />
              <div className="flex flex-wrap gap-1">
                {LEASE_VERBS.map(({ tool, label }) => {
                  const action = actions.find(
                    (entry) => entry.toolName === tool,
                  );
                  if (action === undefined) return null;
                  const key = action.propertyKeys.find(
                    (entry) => entry === 'lease_id' || entry === 'leaseId',
                  );
                  return (
                    <Button
                      key={tool}
                      size="sm"
                      className="min-h-11"
                      variant="outline"
                      disabled={
                        !action.available ||
                        (lease.terminated && tool !== 'terminate_lease')
                      }
                      title={action.reason ?? action.description}
                      onClick={() =>
                        onOpenAction(
                          action.id,
                          key === undefined ? {} : { [key]: lease.leaseId },
                        )
                      }
                    >
                      {label}
                    </Button>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}

function PastureCard({
  pasture,
  actions,
  deadlines,
  onOpenAction,
}: {
  pasture: PastureDeskView | undefined;
  actions: readonly GameActionView[];
  deadlines: readonly unknown[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const leaseAction = actions.find(
    (entry) => entry.toolName === 'lease_pasture',
  );
  const assignAction =
    actions.find((entry) => entry.toolName === 'manage_pasture') ??
    actions.find((entry) => entry.toolName === 'assign_pasture');
  if (pasture === undefined) {
    return (
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Pasture</CardTitle>
          <p className={`text-sm ${M}`}>
            No pasture on the farm yet. Lease grazing acres, then assign them to
            a field so the herd has something to rotate through.
          </p>
          <div className="flex flex-wrap gap-1">
            {leaseAction === undefined ? null : (
              <Button
                size="sm"
                className="min-h-11"
                variant="outline"
                disabled={!leaseAction.available}
                title={leaseAction.reason ?? leaseAction.description}
                aria-label={
                  leaseAction.available
                    ? undefined
                    : `${leaseAction.label} — unavailable: ${leaseAction.reason ?? leaseAction.description}`
                }
                onClick={() => onOpenAction(leaseAction.id, {})}
              >
                Lease pasture
              </Button>
            )}
            {assignAction === undefined ? null : (
              <Button
                size="sm"
                className="min-h-11"
                variant="outline"
                disabled={!assignAction.available}
                title={assignAction.reason ?? assignAction.description}
                aria-label={
                  assignAction.available
                    ? undefined
                    : `${assignAction.label} — unavailable: ${assignAction.reason ?? assignAction.description}`
                }
                onClick={() => onOpenAction(assignAction.id, {})}
              >
                {assignAction.label}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <CardTitle>Pasture</CardTitle>
          <Badge variant="secondary">
            {pasture.paddocks.length} paddock
            {pasture.paddocks.length === 1 ? '' : 's'}
          </Badge>
          <Badge variant="outline">{pasture.pastureAcres} acres</Badge>
          <Badge variant="outline">
            {pasture.grazingCapacityAum} AUM capacity
          </Badge>
        </div>
        <RotationBoard
          paddocks={pasture.paddocks}
          actions={actions}
          onOpenAction={onOpenAction}
        />
        {pasture.truncated === true ? (
          <p className={`text-[11px] ${M}`}>
            Showing the first {pasture.paddocks.length} paddocks; the projection
            is capped and repeats on the next turn.
          </p>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2">
          <StockingCard
            stocking={pasture.stocking}
            pastureAcres={pasture.pastureAcres}
            acresPerAum={pasture.acresPerAum}
          />
          <ReservesCard pasture={pasture} />
        </div>
        <LeaseSheet
          leases={pasture.leases}
          acresPerAum={pasture.acresPerAum}
          pastureAcres={pasture.pastureAcres}
          grazingCapacityAum={pasture.grazingCapacityAum}
          deadlines={deadlines}
          actions={actions}
          leaseAction={leaseAction}
          onOpenAction={onOpenAction}
        />
      </CardContent>
    </Card>
  );
}

type AnimalRecordRow =
  | { readonly type: 'header'; readonly kind: string; readonly count: number }
  | { readonly type: 'record'; readonly record: EntityRecordView };

type AnimalRecordRowProps = {
  rows: readonly AnimalRecordRow[];
  selected: EntityRecordView | undefined;
  onSelect: (record: EntityRecordView) => void;
};

function AnimalRecordListRow({
  index,
  rows,
  selected,
  onSelect,
  style,
  ariaAttributes,
}: RowComponentProps<AnimalRecordRowProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  if (row.type === 'header') {
    return (
      <li {...ariaAttributes} style={style} className="px-2 pt-2 pb-1">
        <h3 className={H}>
          {titleCase(row.kind)} ({row.count})
        </h3>
      </li>
    );
  }
  const record = row.record;
  return (
    <li {...ariaAttributes} style={style} className="px-1">
      <button
        type="button"
        aria-pressed={
          selected?.kind === record.kind && selected.id === record.id
        }
        onClick={() => onSelect(record)}
        className={ROW}
      >
        <span title={record.id}>{record.label ?? 'Name not published'}</span>
      </button>
    </li>
  );
}

function animalRecordKey(index: number, data: AnimalRecordRowProps): string {
  const row = data.rows[index];
  if (row === undefined) return String(index);
  return row.type === 'header'
    ? `header:${row.kind}`
    : `${row.record.kind}:${row.record.id}`;
}

function animalRecordRows(
  grouped: ReadonlyMap<string, readonly EntityRecordView[]>,
): AnimalRecordRow[] {
  const rows: AnimalRecordRow[] = [];
  for (const [kind, records] of grouped) {
    rows.push({ type: 'header', kind, count: records.length });
    for (const record of records) rows.push({ type: 'record', record });
  }
  return rows;
}

type HerdBoardEntry = ReturnType<typeof herdsOf>[number];
type WelfareReadout = ReturnType<typeof welfareReadout>;

type HerdBoardRowProps = {
  herds: readonly HerdBoardEntry[];
  welfare: ReadonlyMap<string, WelfareReadout>;
  care: ReadonlyMap<string, HerdCareRow>;
  herdPageId: string | undefined;
  onOpenHerd: (id: string) => void;
  onOpenAction: DeskProps['onOpenAction'];
};

function HerdBoardRow({
  index,
  herds,
  welfare: welfareByHerd,
  care: careByHerd,
  herdPageId,
  onOpenHerd,
  onOpenAction,
  style,
  ariaAttributes,
}: RowComponentProps<HerdBoardRowProps>) {
  const herd = herds[index];
  if (herd === undefined) return null;
  return (
    <div {...ariaAttributes} style={style} className="pb-3">
      <Card
        size="sm"
        role="group"
        aria-label={herdEntityLabel({
          herdId: herd.id,
          head: herd.head,
          species: herd.species,
        })}
      >
        <CardContent className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="font-medium">
              {herdEntityLabel({
                herdId: herd.id,
                head: herd.head,
                species: herd.species,
              })}
            </span>
            {(() => {
              const welfare = welfareByHerd.get(herd.id);
              if (welfare?.band === undefined) {
                return <Badge variant="outline">Welfare not scored</Badge>;
              }
              return (
                <Badge
                  variant={
                    welfare.band === 'poor' || welfare.band === 'cruel'
                      ? 'destructive'
                      : 'outline'
                  }
                  title="A welfare label does not guarantee a premium; the multiplier is applied by the engine when the label is recognised."
                >
                  Welfare {welfare.band}
                  {welfare.score === undefined ? '' : ` ${welfare.score}`}
                  {welfare.premiumMultiplier === undefined
                    ? ''
                    : ` · ×${welfare.premiumMultiplier.toFixed(2)}`}
                </Badge>
              );
            })()}
            {(() => {
              const standstill = standstillReadout(herd);
              if (standstill === undefined) return null;
              return (
                <Badge variant="destructive">
                  {standstill.quarantined ? 'Quarantine' : 'Standstill'}
                  {standstill.daysRemaining > 0
                    ? ` · ${standstill.daysRemaining}d`
                    : ''}
                </Badge>
              );
            })()}
            {herd.care ? <Badge variant="destructive">Care</Badge> : null}
            {(() => {
              const eggs = eggLayReadout(herd);
              if (eggs === undefined || eggs.uncollectedEggs <= 0) return null;
              return (
                <Badge variant="secondary">
                  {eggs.uncollectedEggs} egg(s) ready
                </Badge>
              );
            })()}
            {herd.ration === undefined || herd.ration.complete ? null : (
              <Badge variant="destructive">
                Ration incomplete
                {herd.ration.missing.length === 0
                  ? ''
                  : `: ${herd.ration.missing.join(', ')}`}
              </Badge>
            )}
          </div>
          <p className={`text-xs ${M}`}>Housing: {herd.housing}</p>
          {(() => {
            const careRow = careByHerd.get(herd.id);
            return careRow === undefined ? null : <CareDueCard row={careRow} />;
          })()}
          {(() => {
            const welfare = welfareByHerd.get(herd.id);
            if (welfare === undefined) return null;
            return (
              <>
                {welfare.components.length === 0 ? null : (
                  <p className={`text-[11px] ${M}`}>
                    Welfare parts:{' '}
                    {welfare.components
                      .map((part) => `${part.label} ${part.value}`)
                      .join(' · ')}
                  </p>
                )}
                {welfare.issues.length === 0 ? null : (
                  <p className="text-[11px] text-warning">
                    Welfare concerns: {welfare.issues.join(', ')}
                  </p>
                )}
              </>
            );
          })()}
          {herd.saleBlock === undefined ? null : (
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-destructive">
              <Badge variant="destructive">Sale blocked</Badge>
              {herd.saleBlock.reason}
              {herd.saleBlock.daysRemaining === undefined
                ? ''
                : ` ${herd.saleBlock.daysRemaining} day(s) remaining.`}
            </p>
          )}
          {speciesSellable(herd.species) ? null : (
            <p className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="outline">No sale</Badge>
              {speciesModule(herd.species).sellNote ??
                'The engine has no sale path for this species.'}
            </p>
          )}
          <Notes items={herd.hints} />
          <div className="flex flex-wrap gap-1">
            <Button
              size="sm"
              className="min-h-11"
              variant={herdPageId === herd.id ? 'secondary' : 'outline'}
              aria-pressed={herdPageId === herd.id}
              aria-label={`Open herd page for ${herd.id}`}
              onClick={() => onOpenHerd(herd.id)}
            >
              Herd page
            </Button>
            {herd.actions.map((a) => (
              <Button
                key={`${herd.id}-${a.id}`}
                size="sm"
                className="min-h-11"
                variant="outline"
                disabled={!a.available}
                title={a.reason ?? a.description}
                aria-label={
                  a.available
                    ? `${a.label} for herd ${herd.id}`
                    : `${a.label} for herd ${herd.id} — unavailable: ${a.reason ?? a.description}`
                }
                onClick={() => onOpenAction(a.id, prefill(a, 'herd', herd.id))}
              >
                {a.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Rent renegotiation is a negotiation session like any other. The desk shows
 * the request, the agreed or proposed rent, the accepted band and the decision
 * deadline from the published negotiation view; ids stay out of the copy.
 */
function NegotiationStatus({
  negotiation,
}: {
  negotiation: NegotiationDeskView | undefined;
}) {
  if (negotiation === undefined || negotiation.sessions.length === 0) {
    return null;
  }
  return (
    <Card>
      <CardContent className="space-y-2">
        <CardTitle>Negotiation status</CardTitle>
        <p className={`text-xs ${M}`}>
          Rent and contract requests in flight. The counterparty walk-away price
          is hidden by design; the accepted band is the published guide.
        </p>
        <ul className="space-y-1.5 text-xs">
          {negotiation.sessions.map((session) => (
            <li key={session.id} className="space-y-0.5 rounded border p-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline">
                  {titleCase(session.subjectKind)}
                </Badge>
                <Badge variant="secondary">{titleCase(session.status)}</Badge>
                <span className={`ml-auto ${M}`}>
                  {session.expiresDay === undefined
                    ? 'Decision deadline not published'
                    : `Decides by day ${session.expiresDay}`}
                </span>
              </div>
              <p>
                {session.agreedPriceCents === null
                  ? 'No rent agreed yet'
                  : `Agreed rent ${money(session.agreedPriceCents)}`}
                {session.bandMinCents === undefined ||
                session.bandMaxCents === undefined
                  ? ''
                  : ` · accepted band ${money(session.bandMinCents)}-${money(session.bandMaxCents)}`}
                {session.markCents === undefined
                  ? ''
                  : ` · engine mark ${money(session.markCents)}`}
              </p>
              <p className={M}>
                {session.offers.length} offer
                {session.offers.length === 1 ? '' : 's'} · counterparty{' '}
                {titleCase(session.counterpartyKind)} · next step{' '}
                {toolCapabilityLabel(session.enablingTool)}
              </p>
              {session.tradeBlock === undefined ? null : (
                <p className="text-destructive">
                  Trade blocked: {explainCode(session.tradeBlock.code)} ·{' '}
                  {toolCapabilityLabel(session.tradeBlock.enablingTool)}
                </p>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function herdBoardKey(index: number, data: HerdBoardRowProps): string {
  return data.herds[index]?.id ?? String(index);
}

export function AnimalsDesk({
  context,
  actions,
  onOpenAction,
  onOpenDesk,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [careOpen, setCareOpen] = useState(false);
  const [herdPageId, setHerdPageId] = useState<string | undefined>();
  const recordListRef = useListRef(null);
  const recordRowHeight = useDynamicRowHeight({
    defaultRowHeight: 27,
    key: query,
  });
  const herdListRef = useListRef(null);
  const herdRowHeight = useDynamicRowHeight({ defaultRowHeight: 180 });
  const tools = toolsOf(actions);
  const herds = herdsOf(context, tools);
  const ponds = context.desks?.ponds ?? [];
  const speciesChores = context.desks?.speciesChores;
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
  const welfareByHerd = new Map(
    herdProfiles.map((profile) => [profile.id, welfareReadout(profile)]),
  );
  const head = herds.reduce((sum, h) => sum + h.head, 0);
  const species = new Set(herds.map((h) => h.species)).size;
  const capacity = context.housings.map(asRecord).reduce((sum, row) => {
    const v = pick(row, ['capacityHead']);
    return sum + (typeof v === 'number' ? v : 0);
  }, 0);
  const care = herds.filter((h) => h.care).length;
  const careByHerd = new Map(
    herdCareRows(context.desks?.readiness).map((row) => [row.herdId, row]),
  );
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
  const recordRows = animalRecordRows(grouped);
  const quick = tools.slice(0, 16);
  const animalTerms = [
    'colostrum',
    'gestation',
    'lactation',
    'cull',
    'scc',
    'herd-work-day',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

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

      {animalTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {animalTerms.map((term) => (
            <span
              key={term.id}
              className="rounded bg-muted px-1.5 py-0.5"
              title={term.definition}
            >
              {term.term}
            </span>
          ))}
        </p>
      )}

      {careOpen ? (
        <AnimalCareWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setCareOpen(false)}
        />
      ) : (
        <div>
          <Button
            size="sm"
            className="min-h-11"
            onClick={() => setCareOpen(true)}
          >
            Guided care
          </Button>
        </div>
      )}

      {context.desks?.herdWork === undefined ? null : (
        <HerdWorkCard
          work={context.desks.herdWork}
          actions={tools}
          onOpenAction={onOpenAction}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Herd board</CardTitle>
            {herds.length === 0 ? (
              <p className={`text-sm ${M}`}>No herds on the farm yet.</p>
            ) : (
              <List
                aria-label="Herd board"
                className="min-h-0"
                style={{ height: 560 }}
                rowCount={herds.length}
                rowHeight={herdRowHeight}
                rowComponent={HerdBoardRow}
                rowProps={{
                  herds,
                  welfare: welfareByHerd,
                  care: careByHerd,
                  herdPageId,
                  onOpenHerd: setHerdPageId,
                  onOpenAction,
                }}
                rowKey={herdBoardKey}
                defaultHeight={560}
                overscanCount={3}
                listRef={herdListRef}
                onFocus={(event) => keepRowVisible(herdListRef, event)}
              />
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
                    {(() => {
                      const occupants = herds.filter(
                        (h) => h.housingId === g.id,
                      );
                      return occupants.length === 0 ? (
                        <p className={`text-[10px] ${M}`}>
                          No herd is assigned to this housing.
                        </p>
                      ) : (
                        <ul className={`space-y-0.5 text-[10px] ${M}`}>
                          {occupants.map((h) => (
                            <li key={h.id}>
                              {herdEntityLabel({
                                herdId: h.id,
                                head: h.head,
                                species: h.species,
                              })}
                            </li>
                          ))}
                        </ul>
                      );
                    })()}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <PastureCard
        pasture={context.desks?.pasture}
        actions={actions}
        deadlines={context.deadlines}
        onOpenAction={onOpenAction}
      />

      <NegotiationStatus negotiation={context.desks?.negotiation} />

      {speciesChores === undefined ? null : (
        <SpeciesChores
          chores={speciesChores}
          actions={actions}
          onOpenAction={onOpenAction}
        />
      )}

      <PondCard ponds={ponds} actions={actions} onOpenAction={onOpenAction} />

      {openHerd === undefined ? null : (
        <HerdPage
          key={openHerd.id}
          herd={openHerd}
          housings={housingList}
          records={context.records}
          alerts={context.alerts}
          currentDay={context.session.day}
          currentYearIndex={context.calendar?.yearIndex}
          parlour={context.parlourCrew?.find(
            (row) => row.herdId === openHerd.id,
          )}
          milkQuality={context.desks?.quality?.dairy?.find(
            (row) => row.herdId === openHerd.id,
          )}
          {...(context.poultryNextActions === undefined
            ? {}
            : { poultryNextActions: context.poultryNextActions })}
          {...(context.desks?.pasture === undefined
            ? {}
            : { pasture: context.desks.pasture })}
          weather={
            (context.desks?.weather?.days ?? []).find(
              (day) => day.offset === 0,
            ) ?? context.desks?.weather?.days?.[0]
          }
          actions={actions}
          onOpenAction={onOpenAction}
          {...(onOpenDesk === undefined ? {} : { onOpenDesk })}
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
              <List
                tagName="ul"
                aria-label="Livestock records"
                style={{ height: 384 }}
                rowCount={recordRows.length}
                rowHeight={recordRowHeight}
                rowComponent={AnimalRecordListRow}
                rowProps={{
                  rows: recordRows,
                  selected,
                  onSelect: setSelected,
                }}
                rowKey={animalRecordKey}
                defaultHeight={384}
                overscanCount={6}
                listRef={recordListRef}
                onFocus={(event) => keepRowVisible(recordListRef, event)}
              />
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
                    className="min-h-11"
                    variant="outline"
                    disabled={!a.available}
                    title={a.reason ?? a.description}
                    aria-label={
                      a.available
                        ? undefined
                        : `${a.label} — unavailable: ${a.reason ?? a.description}`
                    }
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
