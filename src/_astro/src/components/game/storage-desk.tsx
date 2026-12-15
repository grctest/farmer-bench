import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { storageDesk } from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import {
  lotQualityToneClass,
  type StorageClass,
  storageGuidance,
  storageLotPassport,
} from '@/game/lot-quality';
import { liveMetricsFor } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[operator-dashboard#Web client#Components#Storage desk]]
const STORAGE_KIND = /lot|bin|structure|receipt|dryer|inventory|warehouse/i;
const STORAGE_TOOL =
  /storage|store|bin|silo|lot|warehouse|dry|grain|haul|logistics/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Fact = string | number | boolean;
type FactMap = Readonly<Record<string, Fact>>;
type HintRow = { readonly label: string; readonly value: Fact };
const copyId = (id: string) => void navigator.clipboard?.writeText(id);

function formatValue(key: string, value: Fact): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  if (/pct|percent|moisture/i.test(key)) return `${value}%`;
  if (/temp/i.test(key)) return `${value} °C`;
  return String(value);
}

function factValue(facts: FactMap, keys: readonly string[]) {
  for (const key of keys) {
    const value = facts[key];
    if (value !== undefined) return value;
  }
  return undefined;
}

function numeric(value: Fact | undefined): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'lot_id', 'structure_id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

/** Hundredweight per tonne, matching engine/storage-logistics root math. */
const CWT_PER_TONNE = 22.046226;
const CWT_PER_SHORT_TON = 20;

/**
 * Secondary root-weight equivalent for a structure capacity. Only the units the
 * engine treats as root weight are converted; bushels and square feet are left
 * alone because their conversion needs a crop test weight the desk does not
 * have.
 */
export function rootCapacityEquivalent(
  capacity: number,
  unit: string,
): string | undefined {
  if (!Number.isFinite(capacity)) return undefined;
  const round = (value: number) => Math.round(value * 10) / 10;
  if (unit === 'cwt') return `${round(capacity / CWT_PER_TONNE)} t`;
  if (unit === 't') return `${round(capacity * CWT_PER_TONNE)} cwt`;
  if (unit === 'short_ton') return `${round(capacity * CWT_PER_SHORT_TON)} cwt`;
  return undefined;
}

export interface StructureStatus {
  readonly label: 'Healthy' | 'Watch' | 'Heating' | 'Failed';
  readonly tone: 'success' | 'warning' | 'danger';
  readonly reason: string;
}

/**
 * Status chip read only from published structure fields. The reason names the
 * field that decided it so the chip never pretends to be an engine verdict.
 */
export function structureStatus(structure: {
  readonly condition: number;
  readonly stormDamagePct?: number;
  readonly prepFreshDaysRemaining?: number;
  readonly riskSummary?: {
    readonly heating: boolean;
    readonly sampleGradeSuspected: boolean;
    readonly wetHolding: boolean;
  };
}): StructureStatus {
  if (structure.riskSummary?.heating === true) {
    return {
      label: 'Heating',
      tone: 'danger',
      reason: 'the heating risk flag is set',
    };
  }
  if (
    structure.condition <= 0 ||
    (structure.stormDamagePct !== undefined &&
      structure.stormDamagePct >= 50)
  ) {
    return {
      label: 'Failed',
      tone: 'danger',
      reason:
        structure.condition <= 0
          ? 'condition is at zero'
          : 'storm damage is 50% or more',
    };
  }
  if (
    structure.riskSummary?.wetHolding === true ||
    structure.riskSummary?.sampleGradeSuspected === true ||
    (structure.stormDamagePct !== undefined &&
      structure.stormDamagePct > 0) ||
    (structure.prepFreshDaysRemaining !== undefined &&
      structure.prepFreshDaysRemaining <= 0)
  ) {
    return {
      label: 'Watch',
      tone: 'warning',
      reason:
        structure.riskSummary?.wetHolding === true
          ? 'wet holding is flagged'
          : structure.riskSummary?.sampleGradeSuspected === true
            ? 'a sample grade is suspected'
            : structure.stormDamagePct !== undefined &&
                structure.stormDamagePct > 0
              ? `storm damage is ${structure.stormDamagePct}%`
              : 'bin prep has expired',
    };
  }
  return { label: 'Healthy', tone: 'success', reason: 'no flag is set' };
}

function FieldList({ entries }: { entries: readonly HintRow[] }) {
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

function LotPassportPanel({
  lots,
}: {
  lots: NonNullable<ReturnType<typeof storageDesk>>['lots'];
}) {
  const [openLot, setOpenLot] = useState<string>();
  if (lots.length === 0) {
    return <p className={`text-sm ${MUTED}`}>No grain lots are in storage.</p>;
  }
  return (
    <div className="space-y-1">
      <ul className="max-h-64 space-y-1 overflow-auto pr-1">
        {lots.map((lot) => {
          const passport = storageLotPassport(lot);
          const open = openLot === lot.lotId;
          return (
            <li key={lot.lotId} className="rounded border text-xs">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenLot(open ? undefined : lot.lotId)}
                className="flex w-full flex-wrap items-baseline gap-2 px-2 py-1 text-left hover:bg-muted"
              >
                <span className="font-mono">{lot.lotId}</span>
                <span className={MUTED}>{lot.productId}</span>
                {passport.flags.length === 0 ? null : (
                  <Badge variant="secondary" className="ml-auto">
                    {passport.flags.length} flag
                    {passport.flags.length === 1 ? '' : 's'}
                  </Badge>
                )}
              </button>
              {open ? (
                <div className="space-y-1 border-t px-2 py-1">
                  <dl className="grid grid-cols-2 gap-x-3">
                    {passport.rows.map((row) => (
                      <div key={row.label} className="contents">
                        <dt className={MUTED}>{row.label}</dt>
                        <dd
                          className={`text-right tabular-nums ${lotQualityToneClass(row.tone)}`}
                        >
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {passport.flags.map((flag) => (
                    <p key={flag} className="text-destructive">
                      {flag}
                    </p>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const STORAGE_CLASS_LABEL: Readonly<Record<StorageClass, string>> = {
  grain: 'grain',
  forage: 'forage / hay',
  root: 'root crop',
  flower: 'cut flowers',
  produce: 'produce (fruit / vegetable)',
  'livestock-product': 'livestock product',
  other: 'general lot',
};

type StorageLot = NonNullable<ReturnType<typeof storageDesk>>['lots'][number];

function StorageHints({
  facts,
  lot,
}: {
  facts: FactMap;
  lot: StorageLot | undefined;
}) {
  const product = factValue(facts, ['productId', 'product']);
  const quantity = factValue(facts, ['quantity']);
  const unit = factValue(facts, ['unit']);
  const valueCents = factValue(facts, ['valueCents']);
  const moisture = lot?.moisturePct ?? factValue(facts, ['moisturePct', 'moisture']);
  const temperature =
    lot?.grainTemperatureC ??
    lot?.holdingTempC ??
    factValue(facts, ['grainTemperatureC', 'temperature']);
  const grade = lot?.grade ?? factValue(facts, ['grade']);
  const structure = factValue(facts, ['storageStructureId', 'structureId']);
  const hours = lot?.wetHoldingHours ?? numeric(factValue(facts, ['wetHoldingHours']));
  const limit =
    lot?.wetHoldingLimitHours ??
    numeric(factValue(facts, ['wetHoldingLimitHours']));
  const clamp = lot?.clampCondition ?? factValue(facts, ['clampCondition']);
  const hold = factValue(facts, ['hold', 'onHold', 'held', 'holdReason']);
  const humidity =
    lot?.holdingRhPct ?? factValue(facts, ['holdingRhPct', 'humidity']);
  const guidance = storageGuidance({
    lotId: typeof facts['lotId'] === 'string' ? facts['lotId'] : 'lot',
    productId: typeof product === 'string' ? product : 'unknown',
    unit: typeof unit === 'string' ? unit : undefined,
    moisturePct: numeric(moisture) ?? null,
    holdingTempC: numeric(temperature) ?? null,
    holdingRhPct: numeric(humidity) ?? null,
    storability: numeric(factValue(facts, ['storability'])) ?? null,
    grade: typeof grade === 'string' ? grade : null,
  });

  const rows: HintRow[] = [];
  const add = (label: string, value: Fact | undefined) => {
    if (value !== undefined) rows.push({ label, value });
  };
  add('Product', product);
  add('Quantity', quantity);
  add('Unit', unit);
  add('Value', typeof valueCents === 'number' ? money(valueCents) : valueCents);
  add('Moisture', moisture);
  add('Temperature', temperature);
  add('Grade', grade);
  add('Structure', structure);
  add('Clamp', clamp);

  // The engine owns every storage gate; this panel only repeats what the lot
  // projection published, and says so when a gate is not projected.
  const flags: { alert: boolean; text: string }[] = [];
  const flag = (alert: boolean, text: string) => flags.push({ alert, text });
  if (lot?.siloHeatingRisk === true) {
    flag(
      true,
      'Heating risk: the engine silo-heating gate is triggered; aerate or dry now.',
    );
  } else if (lot?.siloHeatingRisk === false) {
    flag(false, 'Silo-heating gate: clear.');
  } else {
    flag(false, 'Silo-heating gate: threshold unavailable (not published).');
  }
  if (hours !== undefined && limit !== undefined) {
    flag(hours >= limit, `Hold: ${hours}h of ${limit}h limit.`);
  } else if (hours !== undefined) {
    flag(false, `Hold: ${hours}h; limit not published.`);
  }
  if (lot?.oilseed === true) {
    flag(false, 'Oilseed lot: the engine applies its stricter heating gate.');
  }
  const held = hold === true || (typeof hold === 'string' && hold.length > 0);
  const badGrade = typeof grade === 'string' && /hold|reject/i.test(grade);
  if (held) flag(true, `Hold: ${typeof hold === 'string' ? hold : 'held'}.`);
  if (badGrade) flag(true, `Hold: grade "${grade}".`);
  if (flags.every((entry) => !entry.alert)) {
    flag(false, 'No engine storage gate is currently flagged.');
  }

  return (
    <div>
      <h4 className={LABEL}>Storage hints</h4>
      <p className="text-xs">
        <span className={MUTED}>applies to: </span>
        <span className="font-medium">
          {STORAGE_CLASS_LABEL[guidance.className]}
        </span>
      </p>
      {guidance.curing === undefined ? null : (
        <p className="text-xs">
          <span className="font-medium">Curing: </span>
          {guidance.curing}
        </p>
      )}
      {guidance.drying === undefined ? null : (
        <p className="text-xs">
          <span className="font-medium">Drying: </span>
          {guidance.drying}
        </p>
      )}
      {guidance.risks.length === 0 ? null : (
        <ul className="mt-1 space-y-0.5 text-xs text-destructive">
          {guidance.risks.map((risk) => (
            <li key={risk}>{risk}</li>
          ))}
        </ul>
      )}
      {guidance.actionHint === undefined ? null : (
        <p className={`mt-1 text-xs ${MUTED}`}>{guidance.actionHint}</p>
      )}
      <FieldList entries={rows} />
      <ul className="mt-2 space-y-0.5 text-xs">
        {flags.map((entry) => (
          <li
            key={entry.text}
            className={entry.alert ? 'text-destructive' : MUTED}
          >
            {entry.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

type StorageStructure = NonNullable<
  ReturnType<typeof storageDesk>
>['structures'][number];
type DeskAction = DeskProps['actions'][number];

function StructureDetail({
  structure,
  lots,
  protectAction,
  prepAction,
  repairAction,
  onOpen,
}: {
  structure: StorageStructure;
  lots: readonly StorageLot[];
  protectAction: DeskAction | undefined;
  prepAction: DeskAction | undefined;
  repairAction: DeskAction | undefined;
  onOpen: (action: DeskAction | undefined, id: string) => void;
}) {
  const status = structureStatus(structure);
  const usedPct =
    structure.capacity <= 0
      ? 0
      : Math.min(
          100,
          Math.round((structure.used / structure.capacity) * 100),
        );
  const capacityEquivalent = rootCapacityEquivalent(
    structure.capacity,
    structure.capacityUnit,
  );
  const usedEquivalent = rootCapacityEquivalent(
    structure.used,
    structure.capacityUnit,
  );
  const rows: HintRow[] = [
    {
      label: 'Capacity',
      value: `${structure.used} / ${structure.capacity} ${structure.capacityUnit}`,
    },
    {
      label: 'Free',
      value: `${structure.free} ${structure.capacityUnit}`,
    },
    ...(capacityEquivalent === undefined
      ? []
      : [{ label: 'Capacity (weight)', value: capacityEquivalent }]),
    ...(usedEquivalent === undefined
      ? []
      : [{ label: 'Used (weight)', value: usedEquivalent }]),
    { label: 'Condition', value: `${structure.condition}%` },
    {
      label: 'Storm damage',
      value:
        structure.stormDamagePct === undefined
          ? 'Not published'
          : `${structure.stormDamagePct}%`,
    },
    {
      label: 'Flood protection',
      value:
        structure.floodProtected === undefined
          ? 'Not published'
          : structure.floodProtected
            ? 'protected'
            : 'not protected',
    },
    {
      label: 'Prep freshness',
      value:
        structure.prepFreshDaysRemaining === undefined
          ? 'Not published'
          : structure.prepFreshDaysRemaining <= 0
            ? 'expired'
            : `${structure.prepFreshDaysRemaining} days left`,
    },
    { label: 'Enabling tool', value: structure.enablingTool },
  ];
  const actions: DeskAction[] = [
    ...(prepAction === undefined ? [] : [prepAction]),
    ...(protectAction === undefined ? [] : [protectAction]),
    ...(repairAction === undefined ? [] : [repairAction]),
  ];
  return (
    <section
      aria-label={`Structure detail for ${structure.id}`}
      className="space-y-2 rounded border p-2 text-xs"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-mono">{structure.id}</span>
        <span className={MUTED}>{structure.name}</span>
        <Badge
          variant={
            status.tone === 'danger'
              ? 'destructive'
              : status.tone === 'warning'
                ? 'secondary'
                : 'outline'
          }
        >
          {status.label}
        </Badge>
        <span className={`ml-auto ${MUTED}`}>
          Status is read from published flags: {status.reason}.
        </span>
      </div>
      <div className="flex items-start gap-3">
        <div
          role="meter"
          aria-label={`Fill ${structure.id}`}
          aria-valuemin={0}
          aria-valuemax={structure.capacity}
          aria-valuenow={structure.used}
          aria-valuetext={`${structure.used} of ${structure.capacity} ${structure.capacityUnit} used`}
          className="relative h-24 w-4 shrink-0 overflow-hidden rounded border bg-muted"
        >
          <div
            className="absolute inset-x-0 bottom-0 bg-primary"
            style={{ height: `${usedPct}%` }}
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <MetricGauge
            label={`Capacity used ${structure.id}`}
            value={usedPct}
            tone={usedPct >= 90 ? 'warning' : 'default'}
          />
          <FieldList entries={rows} />
        </div>
      </div>
      {actions.length === 0 ? (
        <p className={MUTED}>
          No prep, protect or repair action is available for this structure.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {actions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              onClick={() => onOpen(action, structure.id)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
      <div>
        <h5 className={LABEL}>Lots in {structure.id} ({lots.length})</h5>
        {lots.length === 0 ? (
          <p className={MUTED}>No lots stored in this structure.</p>
        ) : (
          <ul className="max-h-40 space-y-0.5 overflow-auto tabular-nums">
            {lots.map((lot) => (
              <li key={lot.lotId} className="flex flex-wrap gap-2">
                <span className="font-mono">{lot.lotId}</span>
                <span>{lot.productId}</span>
                <span>
                  {lot.quantity} {lot.unit}
                </span>
                {lot.moisturePct === undefined ||
                lot.moisturePct === null ? null : (
                  <span className={MUTED}>{lot.moisturePct}% moisture</span>
                )}
                {lot.elapsedHoldingDays === undefined ? null : (
                  <span className={`ml-auto ${MUTED}`}>
                    held {lot.elapsedHoldingDays} d
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function StorageDesk({
  context,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [structureId, setStructureId] = useState<string | undefined>();
  const storage = storageDesk(context);
  const selectedStructure =
    structureId === undefined
      ? undefined
      : storage?.structures.find((entry) => entry.id === structureId);
  const storageRecords = context.records.filter((record) =>
    STORAGE_KIND.test(record.kind),
  );
  const productIds = new Set<string>();
  let totalValueCents = 0;
  for (const raw of context.inventory) {
    const entry = asRecord(raw);
    const productId = entry['productId'];
    const valueCents = entry['valueCents'];
    if (typeof productId === 'string') productIds.add(productId);
    if (typeof valueCents === 'number') totalValueCents += valueCents;
  }
  const count = (pattern: RegExp) =>
    storageRecords.filter((record) => pattern.test(record.kind)).length;
  const structureCount = count(/structure|silo|warehouse/i);
  const dryerBinCount = count(/dryer|bin/i);
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of storageRecords) {
    const hay = `${record.kind} ${record.id} ${record.label ?? ''}`;
    if (!hay.toLowerCase().includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView) =>
    selected?.kind === record.kind && selected.id === record.id;

  const fields = Object.entries(selected?.fields ?? {}) as [string, Fact][];
  const fieldRows = fields.map(([label, value]) => ({ label, value }));
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const facts: Record<string, Fact> = {};
  for (const { label, value } of liveMetrics) facts[label] = value;
  for (const [key, value] of fields) facts[key] ??= value;
  const isLot = selected !== undefined && /lot|inventory/i.test(selected.kind);
  const selectedLot =
    selected === undefined
      ? undefined
      : (storage?.lots ?? []).find((lot) => lot.lotId === selected.id);
  const quickActions = actions
    .filter((action) =>
      STORAGE_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);
  const structureAction = (pattern: RegExp) =>
    actions.find((action) => pattern.test(action.toolName));
  const openForStructure = (
    action: DeskProps['actions'][number] | undefined,
    id: string,
  ) => {
    if (action === undefined) return;
    const key = action.propertyKeys.find((entry) =>
      /structure|asset|bin/i.test(entry),
    );
    open(action.id, key === undefined ? {} : { [key]: id });
  };
  const protectAction = structureAction(/protect/i);
  const prepAction = structureAction(/prep/i);
  const repairAction = structureAction(/repair/i);
  const structureLots =
    selectedStructure === undefined
      ? []
      : (storage?.lots ?? [])
          .filter(
            (lot) => lot.storageStructureId === selectedStructure.id,
          )
          .sort(
            (left, right) =>
              (right.elapsedHoldingDays ?? 0) -
              (left.elapsedHoldingDays ?? 0),
          );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">Products: {productIds.size}</Badge>
        <Badge variant="secondary">Value: {money(totalValueCents)}</Badge>
        <Badge variant="secondary">Structures: {structureCount}</Badge>
        <Badge variant="secondary">Dryers / bins: {dryerBinCount}</Badge>
      </div>
      {storage === undefined ? null : (
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Storage status</CardTitle>
            {storage.note === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>{storage.note}</p>
            )}
            {storage.structures.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No storage structures are published for this farm.
              </p>
            ) : (
              <ul className="max-h-72 space-y-1 overflow-auto pr-1">
                {storage.structures.map((structure) => {
                  const usedPct =
                    structure.capacity <= 0
                      ? 0
                      : Math.min(
                          100,
                          Math.round(
                            (structure.used / structure.capacity) * 100,
                          ),
                        );
                  const status = structureStatus(structure);
                  const active = structure.id === structureId;
                  return (
                    <li
                      key={structure.id}
                      className={`rounded border ${active ? 'border-primary/50 bg-muted' : ''}`}
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        aria-label={`Inspect structure ${structure.id}`}
                        onClick={() =>
                          setStructureId(active ? undefined : structure.id)
                        }
                        className="flex w-full flex-wrap items-baseline gap-2 px-2 py-1 text-left text-xs hover:bg-muted"
                      >
                        <span className="font-mono">{structure.id}</span>
                        <span className={MUTED}>{structure.name}</span>
                        <Badge
                          variant={
                            status.tone === 'danger'
                              ? 'destructive'
                              : status.tone === 'warning'
                                ? 'secondary'
                                : 'outline'
                          }
                        >
                          {status.label}
                        </Badge>
                        <span className="ml-auto tabular-nums">
                          {structure.free} {structure.capacityUnit} free
                        </span>
                      </button>
                      <div className="space-y-1 px-2 pb-1">
                        <MetricGauge
                          label={`Capacity used ${structure.id}`}
                          value={usedPct}
                          tone={usedPct >= 90 ? 'warning' : 'default'}
                        />
                        <div className="flex flex-wrap items-baseline gap-1.5 text-[11px]">
                          <span className={MUTED}>
                            Condition {structure.condition}%
                          </span>
                          {structure.prepFreshDaysRemaining === undefined ? (
                            <span className={MUTED}>
                              Prep freshness not published
                            </span>
                          ) : structure.prepFreshDaysRemaining <= 0 ? (
                            <Badge variant="destructive">prep expired</Badge>
                          ) : (
                            <Badge variant="outline">
                              prep fresh {structure.prepFreshDaysRemaining} d
                            </Badge>
                          )}
                          {structure.stormDamagePct === undefined ? (
                            <span className={MUTED}>
                              Storm damage not published
                            </span>
                          ) : (
                            <Badge
                              variant={
                                structure.stormDamagePct > 0
                                  ? 'secondary'
                                  : 'outline'
                              }
                            >
                              storm {structure.stormDamagePct}%
                            </Badge>
                          )}
                          {structure.floodProtected === undefined ? (
                            <span className={MUTED}>
                              Flood protection not published
                            </span>
                          ) : (
                            <Badge variant="outline">
                              {structure.floodProtected
                                ? 'flood protected'
                                : 'not flood protected'}
                            </Badge>
                          )}
                          {structure.riskSummary?.heating === true ? (
                            <Badge variant="destructive">heating</Badge>
                          ) : null}
                          {structure.riskSummary?.wetHolding === true ? (
                            <Badge variant="secondary">wet holding</Badge>
                          ) : null}
                          {structure.riskSummary?.sampleGradeSuspected ===
                          true ? (
                            <Badge variant="outline">sample grade?</Badge>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {selectedStructure === undefined ? null : (
              <StructureDetail
                structure={selectedStructure}
                lots={structureLots}
                protectAction={protectAction}
                prepAction={prepAction}
                repairAction={repairAction}
                onOpen={openForStructure}
              />
            )}
            <div>
              <h4 className={LABEL}>Lot passport</h4>
              <LotPassportPanel lots={storage.lots} />
            </div>
            {(storage.alerts ?? []).length === 0 ? null : (
              <ul className="space-y-0.5 text-xs text-destructive">
                {storage.alerts?.map((alert) => {
                  const action = actions.find(
                    (entry) => entry.toolName === alert.enablingTool,
                  );
                  return (
                    <li
                      key={alert.id}
                      className="flex flex-wrap items-baseline gap-1.5"
                    >
                      <span>
                        {alert.code}: {alert.message}
                      </span>
                      {action === undefined ? (
                        <span className={MUTED}>
                          Next step: {alert.enablingTool}
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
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
            )}
            {storage.lots.filter(
              (lot) =>
                lot.holdingWindowExceeded === true ||
                lot.siloHeatingRisk === true ||
                lot.sampleGradeSuspected === true ||
                (lot.wetHoldingHours ?? 0) > 0,
            ).length === 0 ? null : (
              <div className="overflow-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`text-left ${MUTED}`}>
                      <th scope="col">Lot</th>
                      <th scope="col">Product</th>
                      <th scope="col" className="text-right">
                        Qty
                      </th>
                      <th scope="col" className="text-right">
                        Moisture
                      </th>
                      <th scope="col" className="text-right">
                        Held
                      </th>
                      <th scope="col">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {storage.lots
                      .filter(
                        (lot) =>
                          lot.holdingWindowExceeded === true ||
                          lot.siloHeatingRisk === true ||
                          lot.sampleGradeSuspected === true ||
                          (lot.wetHoldingHours ?? 0) > 0,
                      )
                      .slice(0, 20)
                      .map((lot) => (
                        <tr key={lot.lotId} className="border-t">
                          <td className="font-mono">{lot.lotId}</td>
                          <td>{lot.productId}</td>
                          <td className="text-right">
                            {lot.quantity} {lot.unit}
                          </td>
                          <td className="text-right">
                            {lot.moisturePct === undefined ||
                            lot.moisturePct === null
                              ? '—'
                              : `${lot.moisturePct}%`}
                          </td>
                          <td className="text-right">
                            {lot.elapsedHoldingDays ?? 0}d
                            {lot.holdingWindowDays === undefined
                              ? ''
                              : ` / ${lot.holdingWindowDays}d`}
                          </td>
                          <td>
                            {lot.holdingWindowExceeded === true
                              ? 'window exceeded '
                              : ''}
                            {lot.siloHeatingRisk === true ? 'heating ' : ''}
                            {lot.sampleGradeSuspected === true
                              ? 'sample grade '
                              : ''}
                            {(lot.wetHoldingHours ?? 0) > 0
                              ? `${lot.wetHoldingHours}h wet`
                              : ''}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Storage records</CardTitle>
            <Input
              aria-label="Search storage records"
              placeholder="Search lots, bins, dryers…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No storage records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <div key={kind}>
                    <h3 className={LABEL}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={isActive(record)}
                            onClick={() => setSelected(record)}
                            className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                          >
                            <span className="font-mono">{record.id}</span>
                            <span className={MUTED}>{record.label}</span>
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
          <CardContent>
            <CardTitle>Record details</CardTitle>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>Select a record on the left.</p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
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
                {liveMetrics.length === 0 ? null : (
                  <div>
                    <h4 className={LABEL}>Live status</h4>
                    <FieldList entries={liveMetrics} />
                  </div>
                )}
                {isLot ? (
                  <StorageHints facts={facts} lot={selectedLot} />
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-1.5">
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
              No storage actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
