import { useRef, useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { manureDesk } from '@/game/desk-views';
import { asRecord, summaryOf } from '@/game/format.ts';
import {
  COMPOST_CURE_DAYS,
  COMPOST_TURN_INTERVAL_DAYS,
  COMPOST_TURNS_REQUIRED,
  compostStatus,
  fillWord,
  massStrip,
  mmpMeter,
  penaltyNotices,
} from '@/game/manure-plan';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { ManureSpreadWizard } from './manure-spread-wizard';

// @lat: [[web-client#Web client#Components#Manure desk]]
/** An engine id in player words; keep the raw id in a title for support. */
function plainId(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[_.:/-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}
const MANURE_KIND =
  /manure|waste|nutrient|lagoon|pit|stockpile|compost|application|windrow|facility|haul/i;
const STRUCTURE_KIND =
  /lagoon|pit|stockpile|compost|structure|barn|shed|tank|manurefacility|windrow/i;
const MANURE_TOOL =
  /manure|nutrient|waste|compost|storage|application|environment/i;
const WASTE_DUTY =
  /manure|waste|nutrient|compost|lagoon|pit|stockpile|application|environment/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
/** Mirrors src/farmbench/engine/manure-storage.ts:COMPOST_FINISHED_SHARE. */
const COMPOST_FINISHED_SHARE_PCT = 55;

type Scalar = string | number | boolean;
type Labelled = { readonly label: string; readonly value: Scalar };
type Tone = 'default' | 'success' | 'warning' | 'danger';
type Gauge = {
  readonly label: string;
  readonly value: number;
  readonly tone: Tone;
};

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  {
    label: 'Volume',
    pattern: /volume|stored|amount|level|depth|gallons|tonnes|tons/i,
  },
  { label: 'Capacity', pattern: /capacity|maximum|limit|freeboard/i },
  {
    label: 'Days to full',
    pattern: /days.?to.?full|days.?until.?full|fill|inflow/i,
  },
  {
    label: 'Nutrient content',
    pattern: /nutrient|nitrogen|phosphorus|potassium|n.?p.?k|ammonia|solids/i,
  },
  { label: 'Setback', pattern: /setback|distance|buffer|clearance/i },
  { label: 'Plan', pattern: /plan|design|schedule|permit/i },
  {
    label: 'Compliance',
    pattern: /complian|inspect|violation|status|due|expire|risk/i,
  },
];

const copyId = (id: string) => void navigator.clipboard?.writeText(id);
const round = (v: number): number => Math.round(v * 100) / 100;
const toneFor = (pct: number): Tone =>
  pct >= 90 ? 'danger' : pct >= 75 ? 'warning' : 'success';
const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;

/**
 * `daysToFull` is a real estimate only below the engine sentinel:
 * manure-storage.ts returns 365 when no daily inflow is known, so 365 is
 * printed as "no forecast", never as a forecast.
 */
const DAYS_TO_FULL_SENTINEL = 365;
function daysToFullText(days: number): string {
  return days >= DAYS_TO_FULL_SENTINEL
    ? 'no forecast - the engine returns its 365-day sentinel when daily inflow is unknown'
    : `${days} days (estimate)`;
}

function numeric(value: Scalar | undefined): number | undefined {
  return typeof value === 'string' && value.trim() !== ''
    ? num(Number(value))
    : num(value);
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent/i.test(key)) return `${round(value)}%`;
  return /days/i.test(key) ? `${round(value)} d` : String(round(value));
}

function factsFor(
  record: EntityRecordView,
  context: DeskProps['context'],
): Map<string, Scalar> {
  const facts = new Map<string, Scalar>(Object.entries(record.fields ?? {}));
  for (const m of liveMetricsFor(record, context))
    if (!facts.has(m.label)) facts.set(m.label, m.value);
  return facts;
}

function pick(
  facts: ReadonlyMap<string, Scalar>,
  pattern: RegExp,
): Scalar | undefined {
  for (const [key, value] of facts) if (pattern.test(key)) return value;
  return undefined;
}

function gaugeFor(
  record: EntityRecordView,
  context: DeskProps['context'],
): Gauge | undefined {
  const facts = factsFor(record, context);
  const volume = numeric(pick(facts, /volume|stored|level/i));
  const capacity = numeric(pick(facts, /capacity|maximum/i));
  if (volume === undefined || capacity === undefined || capacity <= 0)
    return undefined;
  const pct = Math.min(100, round((volume / capacity) * 100));
  return { label: `${record.id} fill`, value: pct, tone: toneFor(pct) };
}

function hintsFor(
  record: EntityRecordView | undefined,
  live: readonly Labelled[],
): Labelled[] {
  if (record === undefined) return [];
  const facts = new Map<string, Scalar>(Object.entries(record.fields ?? {}));
  for (const m of live) if (!facts.has(m.label)) facts.set(m.label, m.value);
  const hints: Labelled[] = [];
  for (const group of HINT_GROUPS) {
    const matches = [...facts.entries()]
      .filter(([k]) => group.pattern.test(k))
      .slice(0, 2);
    for (const [key, value] of matches) {
      hints.push({
        label:
          matches.length > 1
            ? `${group.label} · ${titleCase(key)}`
            : group.label,
        value,
      });
    }
  }
  return hints;
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [
    `${base}_id`,
    `${base}Id`,
    `${record.kind}_id`,
    `${record.kind}Id`,
    'structure_id',
    'lot_id',
  ];
  const key = candidates.find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function dutyText(value: unknown): string {
  const record = asRecord(value);
  const affected = Array.isArray(record['affectedIds'])
    ? record['affectedIds'].join(' ')
    : '';
  return `${summaryOf(value)} ${String(record['kind'] ?? '')} ${String(record['id'] ?? '')} ${String(record['enablingTool'] ?? '')} ${affected}`;
}

function dutyLine(value: unknown): string {
  const record = asRecord(value);
  const parts = [summaryOf(value)];
  const days = num(record['daysUntil']);
  if (days !== undefined) parts.push(`in ${round(days)}d`);
  const tool = record['enablingTool'];
  if (typeof tool === 'string' && tool.length > 0) parts.push(titleCase(tool));
  return parts.join(' · ');
}

function FieldList({ entries }: { entries: readonly Labelled[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type ManureView = NonNullable<ReturnType<typeof manureDesk>>;
type FacilityView = ManureView['facilities'][number];

type HubTab = 'storage' | 'compost' | 'land' | 'compliance';

const HUB_TABS: readonly { readonly id: HubTab; readonly label: string }[] = [
  { id: 'storage', label: 'Storage' },
  { id: 'compost', label: 'Compost' },
  { id: 'land', label: 'Land return' },
  { id: 'compliance', label: 'Compliance' },
];

const TAB_LIST = 'flex flex-wrap gap-1';

function argFor(
  action: GameActionView | undefined,
  entries: readonly (readonly [RegExp, unknown])[],
): Record<string, unknown> {
  if (action === undefined) return {};
  const out: Record<string, unknown> = {};
  for (const [pattern, value] of entries) {
    const key = action.propertyKeys.find((entry) => pattern.test(entry));
    if (key !== undefined) out[key] = value;
  }
  return out;
}

function NotPublished({ field, reason }: { field: string; reason: string }) {
  return (
    <p className={`text-xs ${MUTED}`}>
      <span className="font-medium uppercase tracking-wide">Not published</span>{' '}
      · {field} - {reason}
    </p>
  );
}

function fillTone(pct: number): Tone {
  return pct >= 90 ? 'danger' : pct >= 75 ? 'warning' : 'success';
}

function FacilityCard({
  facility,
  actions,
  open,
  onSpread,
}: {
  facility: FacilityView;
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
  onSpread: () => void;
}) {
  const manureAction = actions.find(
    (action) => action.toolName === 'manage_manure',
  );
  const freeboardPct =
    facility.capacityKg > 0
      ? Math.round((facility.freeboardKg / facility.capacityKg) * 100)
      : 0;
  return (
    <div className="space-y-1 rounded border p-2 text-xs">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-medium">{facility.label}</span>
        <Badge variant="outline">{facility.kind}</Badge>
        <span className="ml-auto flex items-baseline gap-1" title={facility.id}>
          {plainId(facility.id)}
          <span className={`text-[10px] ${MUTED}`}>{facility.id}</span>
        </span>
      </div>
      <MetricGauge
        label={`${facility.label} fill (${fillWord(facility.fillPct)})`}
        value={facility.fillPct}
        tone={fillTone(facility.fillPct)}
      />
      <p className="tabular-nums">
        {facility.levelKg.toLocaleString()} /{' '}
        {facility.capacityKg.toLocaleString()} kg · {facility.fillPct}% -{' '}
        {fillWord(facility.fillPct)}
      </p>
      <p>Full in {daysToFullText(facility.daysToFull)}.</p>
      <p>{money(facility.overflowFineCents)} fine if it spills.</p>
      <p className={MUTED}>
        Freeboard {facility.freeboardKg.toLocaleString()} kg ({freeboardPct}% of
        capacity) · condition {facility.conditionPct}%
      </p>
      <div className="flex flex-wrap gap-1">
        {manureAction === undefined ? null : (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={!manureAction.available}
              title={manureAction.reason ?? manureAction.description}
              onClick={() =>
                open(
                  manureAction.id,
                  argFor(manureAction, [
                    [/^action$/, 'haul'],
                    [/facility/, facility.id],
                  ]),
                )
              }
            >
              Haul
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!manureAction.available}
              title={manureAction.reason ?? manureAction.description}
              onClick={() =>
                open(
                  manureAction.id,
                  argFor(manureAction, [
                    [/^action$/, 'pile'],
                    [/facility/, facility.id],
                  ]),
                )
              }
            >
              Compost
            </Button>
          </>
        )}
        <Button size="sm" variant="outline" onClick={onSpread}>
          Spread
        </Button>
      </div>
    </div>
  );
}

function ComparisonTable({ hub }: { hub: ManureView }) {
  return (
    <div className="rounded border p-2 text-xs">
      <h4 className={LABEL}>Compare storage</h4>
      <table className="w-full tabular-nums">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th scope="col" className="py-0.5 font-medium">
              Kind
            </th>
            <th scope="col" className="py-0.5 text-right font-medium">
              Built capacity
            </th>
            <th scope="col" className="py-0.5 text-right font-medium">
              Overflow fine
            </th>
          </tr>
        </thead>
        <tbody>
          {hub.storageKinds.map((entry) => {
            const owned = hub.facilities.filter(
              (facility) => facility.kind === entry.kind,
            );
            const capacity = owned.reduce(
              (total, facility) => total + facility.capacityKg,
              0,
            );
            return (
              <tr key={entry.kind} className="border-b border-border/50">
                <th scope="row" className="py-0.5 text-left font-normal">
                  {entry.label}
                </th>
                <td className="py-0.5 text-right">
                  {owned.length === 0
                    ? 'none built'
                    : `${capacity.toLocaleString()} kg`}
                </td>
                <td className="py-0.5 text-right">
                  {money(entry.overflowFineCents)}
                  {/lagoon/i.test(`${entry.kind} ${entry.label}`)
                    ? ' - the largest manure fine in the game'
                    : ''}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={`mt-1 ${MUTED}`}>
        Cost per kg of capacity is not published for storage kinds.
      </p>
      <NotPublished
        field="Seven-day level forecast"
        reason="The engine publishes days-to-full as an estimate, not a daily level projection."
      />
      <p className={`${MUTED}`}>
        The engine publishes no quantitative runoff score for a stockpile; a
        stockpile at 90% fill or more is flagged as exposed to runoff below.
        Pits and lagoons are covered stores.
      </p>
    </div>
  );
}

function StoragePanel({
  hub,
  actions,
  open,
  onSpread,
}: {
  hub: ManureView | undefined;
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
  onSpread: () => void;
}) {
  const manureAction = actions.find(
    (action) => action.toolName === 'manage_manure',
  );
  if (hub === undefined) {
    return (
      <p className={`text-sm ${MUTED}`}>
        Storage records are awaiting the server projection.
      </p>
    );
  }
  if (hub.facilities.length === 0) {
    return (
      <div className="space-y-1">
        <p className={`text-sm ${MUTED}`}>
          No storage registered. A stockpile is the cheapest start if you can
          spread often.
        </p>
        {manureAction === undefined ? null : (
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={!manureAction.available}
              title={manureAction.reason ?? manureAction.description}
              onClick={() =>
                open(manureAction.id, {
                  action: 'register',
                  kind: 'stockpile',
                })
              }
            >
              Register a stockpile
            </Button>
            <p className={`text-xs ${MUTED}`}>
              The form asks for the facility id and capacity; the kind is
              prefilled as a stockpile.
            </p>
          </>
        )}
      </div>
    );
  }
  const exposed = hub.facilities.filter(
    (facility) => /stockpile/i.test(facility.kind) && facility.fillPct >= 90,
  );
  return (
    <div className="space-y-2">
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {hub.facilities.map((facility) => (
          <FacilityCard
            key={facility.id}
            facility={facility}
            actions={actions}
            open={open}
            onSpread={onSpread}
          />
        ))}
        <ComparisonTable hub={hub} />
      </div>
      {exposed.length === 0 ? null : (
        <p className="text-xs text-warning">
          The stockpile {exposed[0]?.id} is {fillWord(exposed[0]?.fillPct ?? 0)}{' '}
          and it is exposed to runoff. Compare a covered pit or lagoon in the
          table above before the next rain.
        </p>
      )}
    </div>
  );
}

function CompostPanel({
  hub,
  records,
  actions,
  open,
  today,
  todayYearIndex,
}: {
  hub: ManureView | undefined;
  records: readonly EntityRecordView[];
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
  today: number;
  todayYearIndex: number;
}) {
  const turnAction = actions.find(
    (action) => action.toolName === 'manage_manure',
  );
  const status = compostStatus(records);
  const todayOrdinal = todayYearIndex * 365 + today;
  if (hub === undefined) {
    return (
      <p className={`text-sm ${MUTED}`}>
        Compost records are awaiting the server projection.
      </p>
    );
  }
  if (hub.windrows.length === 0) {
    return (
      <p className={`text-sm ${MUTED}`}>
        No compost windrows. A stockpile is the cheapest start if you can spread
        often - register one in Storage, then pile manure into a windrow.
      </p>
    );
  }
  const ready = hub.windrows.filter((windrow) => windrow.stage === 'ready');
  return (
    <div className="space-y-2">
      <p className={`text-xs ${MUTED}`}>
        The ritual: {COMPOST_TURNS_REQUIRED} turns, {COMPOST_TURN_INTERVAL_DAYS}{' '}
        days apart, then {COMPOST_CURE_DAYS} days of cure. About{' '}
        {COMPOST_FINISHED_SHARE_PCT}% of the feedstock mass comes back as
        finished compost.
        {status?.cap === undefined
          ? ''
          : ` Windrow cap: ${status.cap}${status.windrows === undefined ? '' : ` (${status.windrows} in use)`}.`}
      </p>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {hub.windrows.map((windrow) => {
          const daysSinceTurn = Math.max(
            0,
            todayOrdinal -
              ((windrow.lastTurnYearIndex ?? todayYearIndex) * 365 +
                windrow.lastTurnDay),
          );
          const turnDue =
            !windrow.cured &&
            windrow.turnCount < COMPOST_TURNS_REQUIRED &&
            daysSinceTurn >= COMPOST_TURN_INTERVAL_DAYS;
          const waitDays = Math.max(
            0,
            COMPOST_TURN_INTERVAL_DAYS - daysSinceTurn,
          );
          return (
            <div
              key={windrow.id}
              className="space-y-1 rounded border p-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-1">
                <span className="font-semibold" title={windrow.id}>
                  {plainId(windrow.id)}
                  <span className={`ml-1 text-[10px] ${MUTED}`}>
                    {windrow.id}
                  </span>
                </span>
                <Badge
                  variant={
                    windrow.stage === 'ready'
                      ? 'secondary'
                      : turnDue
                        ? 'destructive'
                        : 'outline'
                  }
                >
                  {windrow.stage === 'ready'
                    ? 'ready to apply'
                    : windrow.stage === 'curing'
                      ? 'curing'
                      : `turns ${windrow.turnCount}/${COMPOST_TURNS_REQUIRED}`}
                </Badge>
                <span className="ml-auto tabular-nums">
                  {Math.round(windrow.temperatureC)} °C
                </span>
              </div>
              <p className="tabular-nums">
                Turns {windrow.turnCount}/{COMPOST_TURNS_REQUIRED} · cure{' '}
                {windrow.stage === 'turning'
                  ? 'starts after the last turn'
                  : `${Math.min(windrow.ageDays, windrow.cureTargetDays)}/${windrow.cureTargetDays} days`}
              </p>
              <p className={MUTED}>
                Feedstock {windrow.feedstockKg.toLocaleString()} kg · finished{' '}
                {windrow.finishedKg.toLocaleString()} kg
                {windrow.cured
                  ? ' (cured)'
                  : ` (curing: ${windrow.stage === 'turning' ? 'cure starts after the last turn' : `${Math.min(windrow.ageDays, windrow.cureTargetDays)}/${windrow.cureTargetDays} days`})`}
              </p>
              {windrow.stage === 'ready' ? null : (
                <p className={turnDue ? 'text-warning' : MUTED}>
                  {turnDue
                    ? 'Turn due now.'
                    : `Next turn in ${waitDays} day${waitDays === 1 ? '' : 's'}.`}
                </p>
              )}
              <div className="flex flex-wrap gap-1">
                {turnAction === undefined ? null : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!turnAction.available || !turnDue}
                    title={
                      turnDue
                        ? turnAction.description
                        : `Enabled after the ${COMPOST_TURN_INTERVAL_DAYS}-day interval`
                    }
                    onClick={() =>
                      open(
                        turnAction.id,
                        argFor(turnAction, [
                          [/^action$/, 'turn'],
                          [/windrow/, windrow.id],
                        ]),
                      )
                    }
                  >
                    Turn
                  </Button>
                )}
                {windrow.stage === 'ready' && turnAction !== undefined ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!turnAction.available}
                    onClick={() =>
                      open(
                        turnAction.id,
                        argFor(turnAction, [
                          [/^action$/, 'apply'],
                          [/windrow/, windrow.id],
                        ]),
                      )
                    }
                  >
                    Apply compost
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      {ready.length === 0 ? null : (
        <p className={`text-xs ${MUTED}`}>
          {ready.length} windrow{ready.length === 1 ? '' : 's'} ready to apply -
          applying finished compost credits the field nutrient card.
        </p>
      )}
    </div>
  );
}

function LandReturnPanel({ hub }: { hub: ManureView | undefined }) {
  if (hub === undefined) {
    return (
      <p className={`text-sm ${MUTED}`}>
        Application records are awaiting the server projection.
      </p>
    );
  }
  const storedKg = hub.facilities.reduce(
    (total, facility) => total + facility.levelKg,
    0,
  );
  const mass = massStrip(hub.massLedger, storedKg);
  const byYear = new Map<number, ManureView['applications'][number][]>();
  for (const application of hub.applications) {
    byYear.set(application.yearIndex, [
      ...(byYear.get(application.yearIndex) ?? []),
      application,
    ]);
  }
  const latest = [...hub.applications].sort(
    (left, right) =>
      right.yearIndex * 365 + right.day - (left.yearIndex * 365 + left.day),
  )[0];
  return (
    <div className="space-y-2">
      {latest === undefined ? (
        <p className={`text-sm ${MUTED}`}>
          No manure applications recorded yet - spread from a storage card.
        </p>
      ) : (
        <div className="rounded border p-2 text-xs">
          <h4 className={LABEL}>Last application</h4>
          <p>
            {latest.manureKg.toLocaleString()} kg applied to {latest.fieldId};{' '}
            {latest.appliedNitrogenLb.toLocaleString()} lb N credited
            {latest.efficacyFactor === undefined
              ? ''
              : ` at an efficacy of ${Math.round(latest.efficacyFactor * 100)}%`}
            . Cost is posted to the ledger.
          </p>
          {latest.setbackBreach === true ? (
            <p className="text-destructive">
              A setback was breached on this application - it is recorded as a
              violation.
            </p>
          ) : null}
        </div>
      )}
      {mass.length === 0 ? (
        <NotPublished
          field="Mass balance"
          reason="no storage mass ledger has been written yet."
        />
      ) : (
        <div className="rounded border p-2 text-xs">
          <h4 className={LABEL}>Mass strip</h4>
          <dl className="grid grid-cols-2 gap-x-3">
            {mass.map((row) => (
              <div key={row.label} className="contents">
                <dt className={MUTED}>{row.label}</dt>
                <dd className="text-right tabular-nums">
                  {row.kg.toLocaleString()} kg
                </dd>
              </div>
            ))}
          </dl>
          <p className={`mt-1 ${MUTED}`}>
            Unaccounted mass is not published; the ledger rows above are the
            engine's own counters.
          </p>
        </div>
      )}
      {[...byYear.entries()]
        .sort((left, right) => right[0] - left[0])
        .map(([year, rows]) => (
          <section key={year}>
            <h4 className={LABEL}>Year {year}</h4>
            <ul className="space-y-0.5 text-xs">
              {rows.map((row) => (
                <li key={row.id} className="flex flex-wrap gap-2">
                  <span title={row.id}>{plainId(row.id)}</span>
                  <span className={`text-[10px] ${MUTED}`}>{row.id}</span>
                  <span>{row.fieldId}</span>
                  <span className="tabular-nums">day {row.day}</span>
                  <span className="tabular-nums">
                    {row.manureKg.toLocaleString()} kg · {row.appliedNitrogenLb}{' '}
                    lb N · {row.phosphorusP2o5Lb} lb P · {row.potassiumK2oLb} lb
                    K
                  </span>
                  <span className={MUTED}>{row.applicationMethod}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

function CompliancePanel({
  hub,
  actions,
  open,
}: {
  hub: ManureView | undefined;
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
}) {
  if (hub === undefined) {
    return (
      <p className={`text-sm ${MUTED}`}>
        MMP status is awaiting the server projection.
      </p>
    );
  }
  const meter = mmpMeter({
    au: hub.mmp.lastFiling?.animalUnitCapacity,
    thresholdAu: hub.mmp.thresholdAu,
  });
  const fileAction = actions.find(
    (action) => action.toolName === 'file_report',
  );
  return (
    <div className="space-y-2">
      <p className={`text-[11px] ${MUTED}`}>
        Simulation only — no real permit filing is submitted from this game.
      </p>
      <div className="rounded border p-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">
            {hub.mmp.planFiled
              ? 'MMP filed'
              : meter.au !== undefined &&
                  hub.mmp.thresholdAu !== undefined &&
                  meter.au < hub.mmp.thresholdAu
                ? `Not required yet - ${meter.au} AU of ${hub.mmp.thresholdAu}`
                : 'MMP not filed'}
          </span>
          {hub.mmp.annualUpdateOverdue ? (
            <Badge variant="destructive">annual update overdue</Badge>
          ) : hub.mmp.annualUpdateDue ? (
            <Badge variant="outline">annual update due</Badge>
          ) : hub.mmp.planFiled ? (
            <Badge variant="secondary">compliant</Badge>
          ) : (
            <Badge variant="outline">filing not published this turn</Badge>
          )}
          <span className="ml-auto tabular-nums">
            {meter.au === undefined ? 'AU not published' : `${meter.au} AU`}
          </span>
        </div>
        {meter.pct === undefined ? (
          <NotPublished field="Animal units" reason={meter.sentence} />
        ) : (
          <MetricGauge
            label="Animal units at the last filing"
            value={meter.pct}
            target={100}
            unit="%"
          />
        )}
        <p className={MUTED}>{meter.sentence}</p>
      </div>
      <div className="rounded border p-2 text-xs">
        <h4 className={LABEL}>Fees</h4>
        <dl className="grid grid-cols-2 gap-x-3">
          <dt className={MUTED}>Initial filing fee</dt>
          <dd className="text-right tabular-nums">
            {hub.mmp.initialFeePaid ? 'paid' : 'not paid'}
          </dd>
          <dt className={MUTED}>Annual fee</dt>
          <dd className="text-right tabular-nums">
            {hub.mmp.lastFiling === undefined
              ? 'not published'
              : `${money(hub.mmp.lastFiling.feeCents)} charged at the last filing`}
          </dd>
          <dt className={MUTED}>Late penalty</dt>
          <dd className="text-right tabular-nums">
            {hub.mmp.overduePenaltyCents === 0
              ? 'none charged'
              : `${money(hub.mmp.overduePenaltyCents)} charged`}
          </dd>
          {hub.mmp.initialFilingFeeQuoteCents === undefined ? null : (
            <>
              <dt className={MUTED}>Initial filing quote</dt>
              <dd className="text-right tabular-nums">
                {money(hub.mmp.initialFilingFeeQuoteCents)}
              </dd>
            </>
          )}
          {hub.mmp.annualFeeQuoteCents === undefined ? null : (
            <>
              <dt className={MUTED}>Annual fee quote</dt>
              <dd className="text-right tabular-nums">
                {money(hub.mmp.annualFeeQuoteCents)}
                {hub.mmp.annualFeeCentsPerAu === undefined
                  ? ''
                  : ` · ${money(hub.mmp.annualFeeCentsPerAu)}/AU`}
                {hub.mmp.annualFeeMinCents === undefined ||
                hub.mmp.annualFeeCapCents === undefined
                  ? ''
                  : ` (min ${money(hub.mmp.annualFeeMinCents)}, cap ${money(hub.mmp.annualFeeCapCents)})`}
              </dd>
            </>
          )}
          {hub.mmp.annualFeeDueCents === undefined ? null : (
            <>
              <dt className={MUTED}>Annual fee arrears</dt>
              <dd className="text-right tabular-nums">
                {money(hub.mmp.annualFeeDueCents)}
              </dd>
            </>
          )}
        </dl>
      </div>
      <div className="rounded border p-2 text-xs">
        <h4 className={LABEL}>Deadlines</h4>
        <ul className="space-y-0.5">
          <li>
            Annual update:{' '}
            {hub.mmp.annualUpdateOverdue
              ? 'overdue'
              : hub.mmp.annualUpdateDue
                ? 'due'
                : 'current'}
            {hub.mmp.lastFiling === undefined
              ? ''
              : ` · last filing day ${hub.mmp.lastFiling.filedDay}, year ${hub.mmp.lastFiling.filedYearIndex}`}
          </li>
          <li>Anniversary month: {hub.mmp.anniversaryMonth ?? 'not set'}</li>
          <li>
            Annual fee paid through year:{' '}
            {hub.mmp.lastAnnualFeePaidYearIndex ?? 'not published'}
          </li>
        </ul>
        {fileAction === undefined ? null : (
          <Button
            size="sm"
            variant="outline"
            className="mt-1"
            disabled={!fileAction.available}
            title={fileAction.reason ?? fileAction.description}
            onClick={() =>
              open(
                fileAction.id,
                argFor(fileAction, [[/report.?type/i, 'mmp']]),
              )
            }
          >
            Prepare / file MMP
          </Button>
        )}
      </div>
      <div className="rounded border p-2 text-xs">
        <h4 className={LABEL}>Records vault</h4>
        <p>
          {hub.mmp.recordCount} application records · retain through year{' '}
          {hub.mmp.lastFiling?.retainedThroughYearIndex ?? 'not published'}
        </p>
        {hub.mmp.constructionPermitRequired === undefined ? (
          <NotPublished
            field="Construction permit review"
            reason="The MMP status read does not report a construction permit review for this farm."
          />
        ) : (
          <p>
            Construction permit review:{' '}
            {hub.mmp.constructionPermitRequired ? 'required' : 'not required'}
            {hub.mmp.effectiveAnimalUnits === undefined
              ? ''
              : ` at ${hub.mmp.effectiveAnimalUnits} AU`}
            {hub.mmp.constructionPermitAuThreshold === undefined
              ? ''
              : ` (threshold ${hub.mmp.constructionPermitAuThreshold} AU)`}
            {hub.mmp.constructionPermitFeeQuoteCents === undefined
              ? ''
              : ` · fee quote ${money(hub.mmp.constructionPermitFeeQuoteCents)}`}
            .
          </p>
        )}
      </div>
      <div className="rounded border p-2 text-xs">
        <h4 className={LABEL}>Winter-spread variance</h4>
        {hub.winterVariance === undefined ? (
          <p className={MUTED}>
            No emergency DNR variance recorded for this crop year. A winter
            spread without one is cut by the engine and records a violation.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span>
              {hub.winterVariance.status === 'active'
                ? 'Active for this crop year'
                : 'Expired'}
              {' · '}issued day {hub.winterVariance.issuedDay}, year{' '}
              {hub.winterVariance.issuedYearIndex}
            </span>
            <Badge
              variant={
                hub.winterVariance.status === 'active' ? 'secondary' : 'outline'
              }
            >
              {hub.winterVariance.status}
            </Badge>
          </div>
        )}
      </div>
      {hub.unpublished.map((entry) => (
        <NotPublished
          key={entry.field}
          field={entry.field}
          reason={entry.reason}
        />
      ))}
    </div>
  );
}

function WasteBoard({
  context,
  hub,
  actions,
  open,
}: {
  context: DeskProps['context'];
  hub: ManureView | undefined;
  actions: readonly GameActionView[];
  open: DeskProps['onOpenAction'];
}) {
  const rows = [
    ...context.deadlines.map((entry) => ({ kind: 'deadline', entry })),
    ...context.alerts.map((entry) => ({ kind: 'alert', entry })),
  ].filter(({ entry }) => WASTE_DUTY.test(dutyText(entry)));
  const daysOf = (entry: unknown): number | undefined =>
    num(asRecord(entry)['daysUntil']);
  const overdue = rows.filter(({ entry }) => {
    const days = daysOf(entry);
    return days !== undefined && days < 0;
  });
  const dueSoon = rows.filter(({ entry }) => {
    const days = daysOf(entry);
    return days !== undefined && days >= 0 && days <= 7;
  });
  const clear = rows.filter(({ entry }) => daysOf(entry) === undefined);
  const urgent = rows.filter(({ entry }) =>
    /dead.?stock|spill|notice|overflow|unsafe|mmp_overdue|well|noxious|weed|penalt/i.test(
      dutyText(entry),
    ),
  );
  const notices = (context.notices ?? []).filter((notice) =>
    /manure|waste|spill|overflow|dead.?stock|notice/i.test(
      `${notice.code} ${notice.message}`,
    ),
  );
  const fines = (context.desks?.ledger?.postings ?? [])
    .flatMap((posting) =>
      posting.entries
        .filter(
          (entry) =>
            entry.accountId === 'fines' &&
            entry.direction === 'debit' &&
            entry.amountCents > 0,
        )
        .map((entry) => ({
          id: posting.id,
          memo: posting.memo,
          day: posting.day,
          amountCents: entry.amountCents,
        })),
    )
    .slice(-8)
    .reverse();
  const penalties = penaltyNotices(context.notices ?? []);
  const riderAction = actions.find(
    (action) => action.toolName === 'activate_pollution_rider',
  );
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <CardTitle className="mr-auto">Waste duties</CardTitle>
          <Badge variant={overdue.length === 0 ? 'secondary' : 'destructive'}>
            Overdue: {overdue.length}
          </Badge>
          <Badge variant={dueSoon.length === 0 ? 'secondary' : 'outline'}>
            Due soon: {dueSoon.length}
          </Badge>
          <Badge variant="secondary">Clear: {clear.length}</Badge>
          {hub?.pollutionRider === undefined ? (
            <Badge variant="outline">Rider: not published</Badge>
          ) : (
            <Badge
              variant={hub.pollutionRider.active ? 'secondary' : 'outline'}
            >
              Rider:{' '}
              {hub.pollutionRider.active
                ? `${money(hub.pollutionRider.capCents)} cover`
                : 'none'}
            </Badge>
          )}
        </div>
        {hub?.pollutionRider === undefined ? null : hub.pollutionRider
            .active ? (
          <p className={`text-xs ${MUTED}`}>
            Pollution rider: {money(hub.pollutionRider.capCents)} cover; the{' '}
            {money(hub.pollutionRider.premiumCents)} premium is paid once and
            absorbs spill penalties up to the cap.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <p className={MUTED}>
              No pollution rider - a spill penalty is carried in full.
            </p>
            {riderAction === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                disabled={!riderAction.available}
                title={riderAction.reason ?? riderAction.description}
                onClick={() => open(riderAction.id, {})}
              >
                Add pollution rider
              </Button>
            )}
          </div>
        )}
        {urgent.length === 0 ? null : (
          <div
            role="alert"
            className="rounded border border-warning/50 bg-warning/10 p-2 text-xs"
          >
            <p className="font-medium">
              {urgent.length} urgent waste item
              {urgent.length === 1 ? '' : 's'} need a decision.
            </p>
            <p>{dutyLine(urgent[0]?.entry)}</p>
          </div>
        )}
        {notices.length === 0 ? null : (
          <section className="space-y-1">
            <h4 className={LABEL}>Notices</h4>
            {notices.length > 6 ? (
              <p className={`text-[11px] ${MUTED}`}>
                Showing the first 6 of {notices.length} notices; the projection
                is capped and repeats on the next turn.
              </p>
            ) : null}
            {notices.slice(0, 6).map((notice) => {
              const action = actions.find(
                (entry) => entry.toolName === notice.enablingTool,
              );
              return (
                <div key={notice.id} className="rounded border p-1.5 text-xs">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <Badge variant="outline">{notice.code}</Badge>
                    <span>{notice.message}</span>
                    <span className="ml-auto tabular-nums">
                      day {notice.day}, year {notice.yearIndex}
                    </span>
                  </div>
                  <p className={`${MUTED}`}>
                    Days left and fine per day: not published for this notice.
                  </p>
                  {action === undefined ? null : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1"
                      disabled={!action.available}
                      title={action.reason ?? action.description}
                      onClick={() => open(action.id, {})}
                    >
                      Respond
                    </Button>
                  )}
                </div>
              );
            })}
          </section>
        )}
        {rows.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No waste deadlines or alerts right now.
          </p>
        ) : (
          <div className="space-y-1">
            {(['Urgent', 'Routine'] as const).map((group) => {
              const entries = rows.filter((row) =>
                group === 'Urgent'
                  ? urgent.includes(row)
                  : !urgent.includes(row),
              );
              if (entries.length === 0) return null;
              return (
                <section key={group}>
                  <h4 className={LABEL}>{group}</h4>
                  {entries.map(({ kind, entry }, index) => {
                    const record = asRecord(entry);
                    const tool = record['enablingTool'];
                    const action =
                      typeof tool === 'string'
                        ? actions.find(
                            (candidate) => candidate.toolName === tool,
                          )
                        : undefined;
                    const days = daysOf(entry);
                    return (
                      <details
                        key={`${group}-${kind}-${index}`}
                        className="rounded border p-1.5 text-xs"
                      >
                        <summary className="flex flex-wrap items-baseline gap-2">
                          <Badge
                            variant={
                              kind === 'deadline' ? 'outline' : 'secondary'
                            }
                          >
                            {titleCase(kind)}
                          </Badge>
                          <span>{summaryOf(entry)}</span>
                          {days === undefined ? null : (
                            <span className="ml-auto tabular-nums">
                              {days < 0
                                ? `${Math.abs(days)} d overdue`
                                : `${days} d left`}
                            </span>
                          )}
                        </summary>
                        <p className={`mt-1 ${MUTED}`}>
                          Interval, last done, cost and penalty: not published
                          for this duty.
                        </p>
                        {action === undefined ? null : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-1"
                            disabled={!action.available}
                            title={action.reason ?? action.description}
                            onClick={() => open(action.id, {})}
                          >
                            {action.label}
                          </Button>
                        )}
                      </details>
                    );
                  })}
                </section>
              );
            })}
          </div>
        )}
        {(hub?.carcass ?? []).length === 0 ? null : (
          <section className="space-y-1">
            <h4 className={LABEL}>Dead stock</h4>
            <ul aria-label="Dead stock" className="space-y-1 text-xs">
              {(hub?.carcass ?? []).map((row) => {
                const action = actions.find(
                  (candidate) => candidate.toolName === row.enablingTool,
                );
                return (
                  <li key={row.herdId} className="rounded border p-1.5">
                    <p className="flex flex-wrap items-baseline gap-2">
                      <span title={row.herdId}>{plainId(row.herdId)}</span>
                      <Badge
                        variant={row.disposed ? 'secondary' : 'destructive'}
                      >
                        {row.disposed ? 'disposed' : 'not disposed'}
                      </Badge>
                      <span className={MUTED}>
                        died day {row.deathDay} · {row.daysSinceDeath} day
                        {row.daysSinceDeath === 1 ? '' : 's'} since death
                      </span>
                      <span className="ml-auto tabular-nums">
                        {row.deadlineHours} h disposal deadline
                      </span>
                    </p>
                    {row.disposed || action === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-1"
                        disabled={!action.available}
                        title={action.reason ?? action.description}
                        onClick={() => open(action.id, {})}
                      >
                        {action.label}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section className="space-y-1">
          <h4 className={LABEL}>Penalty history</h4>
          {penalties.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              No penalty notices in the inbox window.
            </p>
          ) : (
            <div className="space-y-1 text-xs">
              {[...new Set(penalties.map((entry) => entry.yearIndex))].map(
                (year) => (
                  <div key={year}>
                    <p className="font-medium">Year {year}</p>
                    <ul className="space-y-0.5">
                      {penalties
                        .filter((entry) => entry.yearIndex === year)
                        .map((entry) => (
                          <li key={entry.id} className="flex flex-wrap gap-2">
                            <Badge variant="outline">{entry.code}</Badge>
                            <span className="tabular-nums">
                              day {entry.day}
                            </span>
                            <span className={MUTED}>{entry.message}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                ),
              )}
            </div>
          )}
          {fines.length === 0 ? null : (
            <>
              <h4 className={`${LABEL} mt-1`}>Journal window</h4>
              <ul className="space-y-0.5 text-xs">
                {fines.map((fine) => (
                  <li
                    key={`${fine.id}-${fine.amountCents}`}
                    className="flex flex-wrap gap-2"
                  >
                    <span title={fine.id}>{plainId(fine.id)}</span>
                    <span className={`text-[10px] ${MUTED}`}>{fine.id}</span>
                    <span>day {fine.day}</span>
                    <span className="tabular-nums">
                      {money(fine.amountCents)}
                    </span>
                    <span className={MUTED}>{fine.memo}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className={`text-[11px] ${MUTED}`}>
            Notices carry their crop year, so they are grouped; a ledger posting
            carries the day only and stays ungrouped.
          </p>
        </section>
      </CardContent>
    </Card>
  );
}

export function ManureDesk({
  context,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [spreadOpen, setSpreadOpen] = useState(false);
  const [tab, setTab] = useState<HubTab>('storage');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hub = manureDesk(context);
  const manureRecords = context.records.filter((r) => MANURE_KIND.test(r.kind));
  const mmpAu = hub?.mmp.lastFiling?.animalUnitCapacity;
  const mmpFeeCents = hub?.mmp.lastFiling?.feeCents;
  const structures = manureRecords.filter((r) => STRUCTURE_KIND.test(r.kind));
  const volumeByUnit = new Map<string | undefined, number>();
  let daysToFull: number | undefined;
  for (const record of manureRecords) {
    const facts = factsFor(record, context);
    const volume = numeric(pick(facts, /volume|stored/i));
    if (volume !== undefined) {
      const unitValue =
        pick(facts, /^unit$/i) ?? pick(facts, /volume.*unit|unit$/i);
      const unit =
        typeof unitValue === 'string' && unitValue.length > 0
          ? unitValue
          : undefined;
      volumeByUnit.set(unit, (volumeByUnit.get(unit) ?? 0) + volume);
    }
    const days = numeric(pick(facts, /days.?to.?full|days.?until.?full/i));
    if (days !== undefined)
      daysToFull = daysToFull === undefined ? days : Math.min(daysToFull, days);
  }
  const volumeEntries = [...volumeByUnit.entries()];
  const wasteDuties = [...context.deadlines, ...context.alerts].filter(
    (entry) => WASTE_DUTY.test(dutyText(entry)),
  ).length;
  const digestateLots = (context.desks?.sales?.saleableLots ?? []).filter(
    (lot) => /digestate/i.test(lot.blockedReason ?? ''),
  );
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of manureRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle === '' || hay.includes(needle))
      grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;
  const fieldRows = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = hintsFor(selected, liveMetrics);
  const selectedGauge =
    selected === undefined ? undefined : gaugeFor(selected, context);
  const related = [
    ...context.deadlines.map((entry) => ({ kind: 'deadline', entry })),
    ...context.alerts.map((entry) => ({ kind: 'alert', entry })),
  ]
    .filter(({ entry }) => {
      const text = dutyText(entry);
      return (
        WASTE_DUTY.test(text) ||
        (selected !== undefined && text.includes(selected.id))
      );
    })
    .slice(0, 12);
  const quickActions = actions
    .filter((action) =>
      MANURE_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Manure desk</h2>
        <Badge variant="secondary">
          Manure structures: {structures.length}
        </Badge>
        {volumeEntries.length === 0 ? null : (
          <Badge variant="secondary">
            Stored volume:{' '}
            {volumeEntries
              .map(
                ([unit, value]) =>
                  `${round(value)}${unit === undefined ? '' : ` ${unit}`}`,
              )
              .join(' + ')}
          </Badge>
        )}
        {daysToFull === undefined ? null : (
          <Badge variant="secondary">Days to full: {round(daysToFull)}</Badge>
        )}
        <Badge variant="secondary">Open waste duties: {wasteDuties}</Badge>
        {mmpAu === undefined ? null : (
          <Badge variant="secondary">
            MMP {mmpAu}
            {hub?.mmp.thresholdAu === undefined
              ? ''
              : ` / ${hub.mmp.thresholdAu}`}{' '}
            AU
          </Badge>
        )}
        {mmpFeeCents === undefined ? null : (
          <Badge variant="secondary">Annual fee {money(mmpFeeCents)}</Badge>
        )}
      </header>
      {digestateLots.length === 0 ? null : (
        <Card>
          <CardContent className="space-y-1.5">
            <CardTitle>Digestate inventory</CardTitle>
            <p className={`text-xs ${MUTED}`}>
              Digestate is not a grain lot - it is applied to fields rather
              than sold, so it carries no sale price.
            </p>
            <ul className="space-y-0.5 text-xs">
              {digestateLots.map((lot) => (
                <li
                  key={lot.lotId}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span className="font-mono">{lot.lotId}</span>
                  <span>
                    {lot.quantity} {lot.unit}
                  </span>
                  <span className={MUTED}>{lot.blockedReason}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {(() => {
        const overflowing = (hub?.facilities ?? []).filter(
          (facility) => facility.fillPct >= 90 || facility.daysToFull <= 7,
        );
        const first = overflowing[0];
        if (first === undefined) return null;
        const manureAction = actions.find(
          (action) => action.toolName === 'manage_manure',
        );
        return (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 rounded border border-warning/50 bg-warning/10 p-2 text-xs"
          >
            <p className="mr-auto">
              <span className="font-medium">
                {first.id} is {fillWord(first.fillPct)}.
              </span>{' '}
              {money(first.overflowFineCents)} fine if it spills; full in{' '}
              {daysToFullText(first.daysToFull)}.
            </p>
            {manureAction === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                disabled={!manureAction.available}
                title={manureAction.reason ?? manureAction.description}
                onClick={() =>
                  open(
                    manureAction.id,
                    argFor(manureAction, [
                      [/^action$/, 'haul'],
                      [/facility/, first.id],
                    ]),
                  )
                }
              >
                Haul now
              </Button>
            )}
          </div>
        );
      })()}

      <WasteBoard context={context} hub={hub} actions={actions} open={open} />

      <div role="tablist" aria-label="Manure sections" className={TAB_LIST}>
        {HUB_TABS.map((entry, index) => (
          <button
            key={entry.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            role="tab"
            tabIndex={entry.id === tab ? 0 : -1}
            aria-selected={entry.id === tab}
            aria-controls={`manure-panel-${entry.id}`}
            onClick={() => setTab(entry.id)}
            onKeyDown={(event) => {
              const current = HUB_TABS.findIndex((item) => item.id === tab);
              let next: number | undefined;
              if (event.key === 'ArrowRight') {
                next = (current + 1) % HUB_TABS.length;
              } else if (event.key === 'ArrowLeft') {
                next = (current - 1 + HUB_TABS.length) % HUB_TABS.length;
              } else if (event.key === 'Home') {
                next = 0;
              } else if (event.key === 'End') {
                next = HUB_TABS.length - 1;
              }
              if (next === undefined) return;
              const target = HUB_TABS[next];
              if (target === undefined) return;
              event.preventDefault();
              setTab(target.id);
              tabRefs.current[next]?.focus();
            }}
            className={`fb-focus rounded border px-2 py-1 text-xs ${
              entry.id === tab
                ? 'bg-foreground text-background'
                : 'hover:bg-muted'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <div
        id={`manure-panel-${tab}`}
        role="tabpanel"
        aria-label={HUB_TABS.find((entry) => entry.id === tab)?.label}
        className="space-y-2"
      >
        {tab === 'storage' ? (
          <StoragePanel
            hub={hub}
            actions={actions}
            open={open}
            onSpread={() => setSpreadOpen(true)}
          />
        ) : tab === 'compost' ? (
          <CompostPanel
            hub={hub}
            records={context.records}
            actions={actions}
            open={open}
            today={context.session.day}
            todayYearIndex={context.session.yearIndex}
          />
        ) : tab === 'land' ? (
          <LandReturnPanel hub={hub} />
        ) : (
          <CompliancePanel hub={hub} actions={actions} open={open} />
        )}
      </div>

      {spreadOpen ? (
        <ManureSpreadWizard
          context={context}
          actions={actions}
          onOpenAction={open}
          onClose={() => setSpreadOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setSpreadOpen(true)}>
            Guided spread
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Manure structures</CardTitle>
            <Input
              aria-label="Search manure, nutrient, and waste records"
              placeholder="Search lagoons, pits, stockpiles, compost…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No manure or nutrient records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={LABEL}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => {
                        const gauge = gaugeFor(record, context);
                        return (
                          <li key={`${record.kind}:${record.id}`}>
                            <button
                              type="button"
                              aria-pressed={isActive(record)}
                              aria-label={`Select ${record.kind} ${record.id}`}
                              onClick={() => setSelected(record)}
                              className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                            >
                              <span title={record.id}>
                                {plainId(record.id)}
                              </span>
                              <span className={`text-[10px] ${MUTED}`}>
                                {record.id}
                              </span>
                              {record.label === undefined ? null : (
                                <span className={MUTED}>{record.label}</span>
                              )}
                            </button>
                            {gauge === undefined ? null : (
                              <div className="px-2 pb-1">
                                <MetricGauge
                                  label={gauge.label}
                                  value={gauge.value}
                                  tone={gauge.tone}
                                />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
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
                Select a structure, stockpile, or application record on the
                left.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span title={selected.id}>
                    {selected.label ?? plainId(selected.id)}
                  </span>
                  <span className={`text-[10px] ${MUTED}`}>{selected.id}</span>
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
                {selected.detail === undefined ? null : (
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <FieldList entries={fieldRows} />
                <div>
                  <h4 className={LABEL}>Live status</h4>
                  {liveMetrics.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No live values for this record.
                    </p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {selectedGauge === undefined ? null : (
                  <div className="space-y-2">
                    <h4 className={LABEL}>Capacity</h4>
                    <MetricGauge
                      label={selectedGauge.label}
                      value={selectedGauge.value}
                      tone={selectedGauge.tone}
                    />
                  </div>
                )}
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className={LABEL}>Manure &amp; nutrient hints</h4>
                    <FieldList entries={hints} />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Related deadlines &amp; alerts</CardTitle>
          {related.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No manure or waste deadlines or alerts right now.
            </p>
          ) : (
            <ul className="space-y-1" aria-label="Related deadlines and alerts">
              {related.map(({ kind, entry }, index) => (
                <li
                  key={`${kind}-${index}`}
                  className="flex flex-wrap items-baseline gap-2 text-xs"
                >
                  <Badge
                    variant={kind === 'deadline' ? 'outline' : 'secondary'}
                  >
                    {titleCase(kind)}
                  </Badge>
                  <span>{dutyLine(entry)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap gap-1.5">
          <CardTitle className="w-full">Quick actions</CardTitle>
          {quickActions.map((action) => (
            <Button
              key={action.id}
              size="sm"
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
              No manure or nutrient actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
