import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { storageDesk } from '@/game/desk-views';
import { asRecord } from '@/game/format.ts';
import { GLOSSARY } from '@/game/glossary';
import {
  lotQualityToneClass,
  type StorageClass,
  storageGuidance,
  storageLotPassport,
} from '@/game/lot-quality';
import { liveMetricsFor } from '@/game/record-context';
import { toolLabel } from '@/game/tool-labels';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Storage desk]]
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

/**
 * A raw record id is reference material, never a primary label: it lives in a
 * disclosure the player opens deliberately, next to the words that name it.
 */
function IdDisclosure({ id, label = 'Id' }: { id: string; label?: string }) {
  return (
    <details className="text-[10px] text-muted-foreground">
      <summary className="cursor-pointer">{label}</summary>
      <span className="break-all font-mono">{id}</span>
    </details>
  );
}

function productLabel(
  productNames: ReadonlyMap<string, string>,
  productId: string,
): string {
  return (
    productNames.get(productId) ?? titleCase(productId.replace(/[_-]+/g, ' '))
  );
}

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
  readonly status?: 'healthy' | 'watch' | 'heating' | 'failed';
  readonly stormDamagePct?: number;
  readonly prepFreshDaysRemaining?: number;
  readonly riskSummary?: {
    readonly heating: boolean;
    readonly sampleGradeSuspected: boolean;
    readonly wetHolding: boolean;
  };
}): StructureStatus {
  if (structure.status !== undefined) {
    return {
      label:
        structure.status === 'heating'
          ? 'Heating'
          : structure.status === 'failed'
            ? 'Failed'
            : structure.status === 'watch'
              ? 'Watch'
              : 'Healthy',
      tone:
        structure.status === 'heating' || structure.status === 'failed'
          ? 'danger'
          : structure.status === 'watch'
            ? 'warning'
            : 'success',
      reason: `the engine published status ${structure.status}`,
    };
  }
  if (structure.riskSummary?.heating === true) {
    return {
      label: 'Heating',
      tone: 'danger',
      reason: 'the heating risk flag is set',
    };
  }
  if (
    structure.condition <= 0 ||
    (structure.stormDamagePct !== undefined && structure.stormDamagePct >= 50)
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
    (structure.stormDamagePct !== undefined && structure.stormDamagePct > 0) ||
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
  rootLots,
  productNames,
  structureNames,
}: {
  lots: NonNullable<ReturnType<typeof storageDesk>>['lots'];
  rootLots: NonNullable<ReturnType<typeof storageDesk>>['rootLots'];
  productNames: ReadonlyMap<string, string>;
  structureNames: ReadonlyMap<string, string>;
}) {
  const [openLot, setOpenLot] = useState<string>();
  if (lots.length === 0) {
    return <p className={`text-sm ${MUTED}`}>No storage lots are reported.</p>;
  }
  return (
    <div className="space-y-1">
      <ul className="max-h-64 space-y-1 overflow-auto pr-1">
        {lots.map((lot) => {
          const root = (rootLots ?? []).find((entry) => entry.id === lot.lotId);
          const passport = storageLotPassport({
            ...lot,
            ...(root?.sugarPct === undefined
              ? {}
              : { sugarPct: root.sugarPct }),
            ...(root?.tarePct === undefined ? {} : { tarePct: root.tarePct }),
            ...(root?.grade === undefined ? {} : { grade: root.grade }),
          });
          const open = openLot === lot.lotId;
          const name = productLabel(productNames, lot.productId);
          const windowLeft =
            lot.holdingWindowDays === undefined ||
            lot.elapsedHoldingDays === undefined
              ? undefined
              : Math.max(0, lot.holdingWindowDays - lot.elapsedHoldingDays);
          const hasWindow =
            lot.holdingWindowDays !== undefined ||
            lot.elapsedHoldingDays !== undefined ||
            lot.clampCondition !== undefined ||
            lot.holdingWindowExceeded === true;
          return (
            <li key={lot.lotId} className="rounded border text-xs">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenLot(open ? undefined : lot.lotId)}
                className="flex w-full flex-wrap items-baseline gap-2 px-2 py-1 text-left hover:bg-muted"
              >
                <span className="font-medium">{name}</span>
                <span className={MUTED}>
                  {lot.quantity} {lot.unit}
                </span>
                {lot.siloHeatingRisk === true ? (
                  <Badge variant="destructive">heating</Badge>
                ) : null}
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
                          {row.label === 'In structure'
                            ? (structureNames.get(row.value) ?? row.value)
                            : row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {passport.flags.map((flag) => (
                    <p key={flag} className="text-destructive">
                      {flag}
                    </p>
                  ))}
                  {lot.heatDamageTempC === undefined ? null : (
                    <p className="text-destructive">
                      Heat damage{' '}
                      {Math.round(
                        (lot.heatDamageAppliedShare ??
                          lot.heatDamageShare ??
                          0) * 100,
                      )}
                      % at {lot.heatDamageTempC} °C (pre-dry{' '}
                      {lot.heatDamageMoisturePct ?? '?'}% moisture).
                    </p>
                  )}
                  {hasWindow ? (
                    <div className="rounded border px-1.5 py-1 text-[11px]">
                      <p className="font-medium">Holding window</p>
                      {windowLeft === undefined ? (
                        <p className={MUTED}>
                          Days remaining not published: the window or the held
                          days is missing.
                        </p>
                      ) : (
                        <p
                          className={
                            windowLeft === 0 ? 'text-destructive' : undefined
                          }
                        >
                          {windowLeft} of {lot.holdingWindowDays} days left
                          {lot.holdingWindowExceeded === true
                            ? ' - past the window'
                            : ''}
                          .
                        </p>
                      )}
                      <p className={MUTED}>
                        Clamp condition: {lot.clampCondition ?? 'not published'}
                        .
                      </p>
                      <p className={MUTED}>
                        Frost exposure against the days left: not published for
                        this lot.
                      </p>
                    </div>
                  ) : null}
                  <IdDisclosure id={lot.lotId} label="Lot id" />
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

/** Engine-published hold state for a storage lot, when one is known. */
export function lotHoldReason(
  lot: { readonly quarantined?: boolean; readonly holdReason?: string } | undefined,
): string | undefined {
  if (lot?.holdReason !== undefined) return lot.holdReason;
  return lot?.quarantined === true ? 'quarantined' : undefined;
}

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
  const moisture =
    lot?.moisturePct ?? factValue(facts, ['moisturePct', 'moisture']);
  const temperature =
    lot?.grainTemperatureC ??
    lot?.holdingTempC ??
    factValue(facts, ['grainTemperatureC', 'temperature']);
  const grade = lot?.grade ?? factValue(facts, ['grade']);
  const structure = factValue(facts, ['storageStructureId', 'structureId']);
  const hours =
    lot?.wetHoldingHours ?? numeric(factValue(facts, ['wetHoldingHours']));
  const limit =
    lot?.wetHoldingLimitHours ??
    numeric(factValue(facts, ['wetHoldingLimitHours']));
  const clamp = lot?.clampCondition ?? factValue(facts, ['clampCondition']);
  const hold =
    lotHoldReason(lot) ??
    factValue(facts, ['hold', 'onHold', 'held', 'holdReason']);
  const humidity =
    lot?.holdingRhPct ?? factValue(facts, ['holdingRhPct', 'humidity']);
  const storedDay = lot?.storedDay;
  const storedYearIndex = lot?.storedYearIndex;
  const donRiskPct = lot?.donRiskPct;
  const aerationTarget = lot?.aerationEquilibriumTargetPct;
  const aerationAirTemp = lot?.aerationAirTemperatureC;
  const aerationRh = lot?.aerationRelativeHumidityPct;
  const aerationAirEquilibrium = lot?.aerationAirEquilibriumPct;
  const fanHoursToday = lot?.aerationFanHoursUsedToday;
  const safeMoistureMin = numeric(lot?.safeStorageMoistureMinPct);
  const safeMoistureMax = numeric(lot?.safeStorageMoistureMaxPct);
  const guidance = storageGuidance({
    lotId: typeof facts['lotId'] === 'string' ? facts['lotId'] : 'lot',
    productId: typeof product === 'string' ? product : 'unknown',
    unit: typeof unit === 'string' ? unit : undefined,
    moisturePct: numeric(moisture) ?? null,
    ...(safeMoistureMin === undefined
      ? {}
      : { safeStorageMoistureMinPct: safeMoistureMin }),
    ...(safeMoistureMax === undefined
      ? {}
      : { safeStorageMoistureMaxPct: safeMoistureMax }),
    ...(lot?.aerationEquilibriumTargetPct === undefined
      ? {}
      : { aerationEquilibriumTargetPct: lot.aerationEquilibriumTargetPct }),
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
  add('Moisture', moisture ?? 'Not published');
  add('Temperature', temperature ?? 'Not published');
  add('Grade', grade);
  add('Structure', structure);
  add('Clamp', clamp);
  add(
    'In storage since',
    storedDay === undefined
      ? undefined
      : storedYearIndex === undefined
        ? `day ${storedDay}`
        : `day ${storedDay}, year ${storedYearIndex}`,
  );
  add('DON risk', donRiskPct === undefined ? undefined : `${donRiskPct}%`);
  add(
    'Aeration target',
    aerationTarget === undefined
      ? undefined
      : `${aerationTarget}% moisture equilibrium`,
  );
  add(
    'Aeration air',
    aerationAirTemp === undefined || aerationRh === undefined
      ? undefined
      : `${aerationAirTemp} °C · ${aerationRh}% RH`,
  );
  add(
    'Aeration air equilibrium',
    aerationAirEquilibrium === undefined
      ? undefined
      : `${aerationAirEquilibrium}% grain moisture`,
  );
  add(
    'Fan hours today',
    fanHoursToday === undefined ? undefined : `${fanHoursToday} h`,
  );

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
  const heatingThresholds = asRecord(lot?.siloHeatingThresholds);
  const heatingMoisture = heatingThresholds['moisturePctAbove'];
  const heatingTemp = heatingThresholds['temperatureCAbove'];
  const heatingHours = heatingThresholds['holdingHoursAbove'];
  if (
    typeof heatingMoisture === 'number' ||
    typeof heatingTemp === 'number' ||
    typeof heatingHours === 'number'
  ) {
    flag(
      false,
      `Silo-heating gate: moisture >${typeof heatingMoisture === 'number' ? `${heatingMoisture}%` : '?'} · temp >${typeof heatingTemp === 'number' ? `${heatingTemp} °C` : '?'} · hold >${typeof heatingHours === 'number' ? `${heatingHours} h` : '?'}.`,
    );
  }
  if (lot?.fusariumRejected === true) {
    flag(
      true,
      'Fusarium/DON: the harvest risk gate rejected this lot for malting grade.',
    );
  } else if (donRiskPct !== undefined && donRiskPct > 0) {
    flag(
      false,
      `DON risk: field pressure ${donRiskPct}% is carried on this lot.`,
    );
  }
  if (aerationTarget !== undefined) {
    flag(
      false,
      `Aeration: fan target is ${aerationTarget}% moisture equilibrium.`,
    );
  }
  if (
    aerationAirEquilibrium !== undefined &&
    typeof moisture === 'number'
  ) {
    const airTooHumid = aerationAirEquilibrium >= moisture;
    flag(
      airTooHumid,
      airTooHumid
        ? `Air too humid: aeration air equilibrates to ${aerationAirEquilibrium}% grain moisture, at or above the lot's ${moisture}% - the fan cannot dry it.`
        : `Aeration air: equilibrium ${aerationAirEquilibrium}% is below the lot's ${moisture}%, so the fan can dry.`,
    );
  }
  if (moisture === undefined || moisture === null) {
    // Absent is not zero and not dry: say the reading is missing.
    flag(
      false,
      'Moisture: not published for this lot; a blank is not a dry reading.',
    );
  }
  if (temperature === undefined || temperature === null) {
    flag(
      false,
      'Grain temperature: no probe reading published; aerate only after measuring.',
    );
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
  productNames,
  structureActions,
  storageAction,
  onBinVerb,
  onOpen,
}: {
  structure: StorageStructure;
  lots: readonly StorageLot[];
  productNames: ReadonlyMap<string, string>;
  structureActions: readonly DeskAction[];
  storageAction: DeskAction | undefined;
  onBinVerb: (verb: string, id: string) => void;
  onOpen: (action: DeskAction | undefined, id: string) => void;
}) {
  const status = structureStatus(structure);
  const usedPct =
    structure.capacity <= 0
      ? 0
      : Math.min(100, Math.round((structure.used / structure.capacity) * 100));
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
    {
      label: 'Lots in bin',
      value:
        structure.lotIds === undefined
          ? 'Not published'
          : structure.lotIds.length === 0
            ? 'none assigned'
            : structure.lotIds
                .map((lotId) => {
                  const lot = lots.find((entry) => entry.lotId === lotId);
                  return lot === undefined
                    ? lotId
                    : `${productNames.get(lot.productId) ?? lot.productId} (${lotId})`;
                })
                .join(', '),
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
    { label: 'Enabling tool', value: toolLabel(structure.enablingTool) },
  ];
  const actions: DeskAction[] = [...structureActions];
  return (
    <section
      aria-label={`Structure detail for ${structure.name}`}
      className="space-y-2 rounded border p-2 text-xs"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-medium">{structure.name}</span>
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
        {lots.some((lot) => lot.siloHeatingRisk === true) ? (
          <Badge variant="destructive">lot heating flagged</Badge>
        ) : null}
        <span className={`ml-auto ${MUTED}`}>
          Status is read from published flags: {status.reason}.
        </span>
      </div>
      <IdDisclosure id={structure.id} label="Structure id" />
      <div className="flex items-start gap-3">
        <div
          role="meter"
          aria-label={`Fill ${structure.name}`}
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
            label={`Capacity used ${structure.name}`}
            value={usedPct}
            tone={usedPct >= 90 ? 'warning' : 'default'}
          />
          <FieldList entries={rows} />
        </div>
      </div>
      {storageAction === undefined ? null : (
        <div className="space-y-1">
          <h5 className={LABEL}>Bin actions</h5>
          <div className="flex flex-wrap gap-1.5">
            {[
              ['prep_bin', 'Prep bin'],
              ['aerate', 'Aerate'],
              ['dry_batch', 'Dry batch'],
              ['move', 'Move lot'],
              ['enter_bin', 'Enter bin'],
              ['assign_bin_observer', 'Assign observer'],
              ['bin_prep_status', 'Prep status'],
              ['protect_clamp', 'Protect clamp'],
              ['hold_flowers', 'Hold flowers'],
              ['bait', 'Bait pests'],
            ].map(([verb, label]) => (
              <Button
                key={verb ?? label}
                size="sm"
                variant="outline"
                disabled={!storageAction.available}
                title={storageAction.reason ?? storageAction.description}
                onClick={() => onBinVerb(verb ?? '', structure.id)}
              >
                {label ?? verb}
              </Button>
            ))}
          </div>
          {storageAction.available ? null : (
            <p className="max-w-56 text-[10px] text-muted-foreground">
              {storageAction.reason ?? storageAction.description}
            </p>
          )}
        </div>
      )}
      {actions.length === 0 ? (
        <p className={MUTED}>
          No standalone protect or repair action is available for this
          structure.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {actions.map((action) => (
            <div key={action.id} className="min-w-0">
              <Button
                size="sm"
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                onClick={() => onOpen(action, structure.id)}
              >
                {action.label}
              </Button>
              {action.available ? null : (
                <p className="max-w-56 text-[10px] text-muted-foreground">
                  {action.reason ?? action.description}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
      <div>
        <h5 className={LABEL}>
          Lots in {structure.name} ({lots.length})
        </h5>
        {lots.length === 0 ? (
          <p className={MUTED}>No lots stored in this structure.</p>
        ) : (
          <ul className="max-h-40 space-y-0.5 overflow-auto tabular-nums">
            {lots.map((lot) => (
              <li
                key={lot.lotId}
                className="flex flex-wrap items-baseline gap-2"
              >
                <span className="font-medium">
                  {productLabel(productNames, lot.productId)}
                </span>
                <span>
                  {lot.quantity} {lot.unit}
                </span>
                <span className={MUTED}>
                  {lot.moisturePct === undefined || lot.moisturePct === null
                    ? 'moisture not published'
                    : `${lot.moisturePct}% moisture`}
                </span>
                <span className={`ml-auto ${MUTED}`}>
                  {lot.elapsedHoldingDays === undefined
                    ? 'held: not published'
                    : `held ${lot.elapsedHoldingDays} d`}
                </span>
                {lot.siloHeatingRisk === true ? (
                  <Badge variant="destructive">heating</Badge>
                ) : null}
                {lot.moisturePct !== undefined &&
                lot.moisturePct !== null &&
                lot.safeStorageMoistureMaxPct !== undefined &&
                lot.moisturePct > lot.safeStorageMoistureMaxPct ? (
                  <Badge variant="destructive">wet grain</Badge>
                ) : null}
                {lot.holdingWindowExceeded === true ? (
                  <Badge variant="secondary">window exceeded</Badge>
                ) : null}
                {(lot.wetHoldingHours ?? 0) > 0 ? (
                  <Badge variant="secondary">
                    {lot.wetHoldingHours}h wet
                    {lot.wetHoldingLimitHours === undefined ||
                    lot.wetHoldingLimitHours === null
                      ? ''
                      : ` / ${lot.wetHoldingLimitHours}h`}
                  </Badge>
                ) : null}
                {lot.donRiskPct !== undefined && lot.donRiskPct > 0 ? (
                  <Badge variant="secondary">DON {lot.donRiskPct}%</Badge>
                ) : null}
                {lot.storedDay === undefined ? null : (
                  <Badge variant="outline">
                    in storage since day {lot.storedDay}
                  </Badge>
                )}
                {lot.grade === undefined || lot.grade === null ? null : (
                  <Badge variant="outline">grade {lot.grade}</Badge>
                )}
                {lot.heatDamageTempC === undefined ? null : (
                  <Badge variant="destructive">
                    heat damage{' '}
                    {Math.round(
                      (lot.heatDamageAppliedShare ??
                        lot.heatDamageShare ??
                        0) * 100,
                    )}
                    % at {lot.heatDamageTempC} °C
                  </Badge>
                )}
                <IdDisclosure id={lot.lotId} label="Lot id" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

type StorageDeskData = NonNullable<ReturnType<typeof storageDesk>>;
type DryingLot = NonNullable<StorageDeskData['drying']>[number];
type DryingBatch = NonNullable<StorageDeskData['dryingBatches']>[number];
type DryerView = StorageDeskData['dryer'];

/**
 * Bounded grain-drying form and batch list. Every coefficient (safe band,
 * fuel rate, per-call ceiling, capacity) is read from the storage projection;
 * nothing is re-quoted here beyond the engine's own linear drying math.
 */
function DryingPanel({
  drying,
  batches,
  dryer,
  productNames,
  storageAction,
  onOpenAction,
}: {
  drying: readonly DryingLot[];
  batches: readonly DryingBatch[];
  dryer: DryerView;
  productNames: ReadonlyMap<string, string>;
  storageAction: DeskAction | undefined;
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const [targets, setTargets] = useState<Record<string, string>>({});
  const targetFor = (lot: DryingLot): number => {
    const raw = targets[lot.lotId];
    const parsed =
      raw === undefined || raw.trim() === '' ? Number.NaN : Number(raw);
    if (!Number.isFinite(parsed)) return lot.targetMoisturePct;
    return Math.min(lot.safeMaxPct, Math.max(lot.safeMinPct, parsed));
  };
  const dryerBlocked = dryer?.outOfService === true;
  return (
    <div className="space-y-2">
      {dryer === undefined ? (
        <p className={`text-xs ${MUTED}`}>
          No persisted dryer: the engine plans against its provisional
          throughput until one is built.
        </p>
      ) : (
        <p className={`text-xs ${MUTED}`}>
          Dryer {dryer.id}: {dryer.capacityBuPerHour} bu/h ·{' '}
          {dryer.fuelLitresPerBu} L/bu
          {dryer.conditionPct === undefined
            ? ''
            : ` · condition ${dryer.conditionPct}%`}
          {dryer.maxAirTemperatureC === undefined
            ? ''
            : ` · air ceiling ${dryer.maxAirTemperatureC} °C`}
          {dryer.fuelGallonsAvailable === undefined
            ? ''
            : ` · ${dryer.fuelGallonsAvailable} gal fuel`}
          {dryerBlocked ? ' · out of service' : ''}.
        </p>
      )}
      {drying.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          No grain lot carries a published drying gate.
        </p>
      ) : (
        <ul className="space-y-2">
          {drying.map((lot) => {
            const target = targetFor(lot);
            const points = Math.max(0, lot.moisturePct - target);
            const outputBu =
              lot.outputQuantityBu ??
              (lot.quantityBu * (100 - lot.moisturePct)) / (100 - target);
            const shrinkBu = lot.shrinkBushels ?? lot.quantityBu - outputBu;
            const fuelGallons =
              lot.quantityBu * points * lot.fuelGallonsPerPoint;
            const passes =
              lot.maxBushelsPerPass <= 0 || lot.quantityBu <= 0
                ? 0
                : Math.ceil(lot.quantityBu / lot.maxBushelsPerPass);
            const blocked = dryerBlocked || storageAction === undefined;
            return (
              <li key={lot.lotId} className="rounded border px-2 py-1 text-xs">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-medium">
                    {productLabel(productNames, lot.productId)}
                  </span>
                  <span className={MUTED}>
                    {lot.moisturePct}% · safe band {lot.safeMinPct}–
                    {lot.safeMaxPct}%
                  </span>
                  <Badge variant="outline">{lot.quantityBu} bu</Badge>
                  {lot.moisturePointsToSafePct > 0 ? (
                    <Badge variant="secondary">
                      {lot.moisturePointsToSafePct.toFixed(1)} pts over safe
                    </Badge>
                  ) : (
                    <Badge variant="outline">at or below safe band</Badge>
                  )}
                </div>
                <MetricGauge
                  label={`Grain moisture · engine target ${target}%`}
                  value={lot.moisturePct}
                  max={Math.max(lot.moisturePct, lot.safeMaxPct, 30)}
                  target={target}
                  tone={
                    lot.moisturePct > lot.safeMaxPct ? 'warning' : 'success'
                  }
                />
                <div
                  className={`mt-1 flex items-center gap-1.5 text-[11px] ${MUTED}`}
                >
                  <span>Target moisture</span>
                  <Input
                    type="number"
                    aria-label={`Target moisture for ${lot.lotId}`}
                    min={lot.safeMinPct}
                    max={lot.safeMaxPct}
                    step={0.5}
                    value={targets[lot.lotId] ?? String(lot.targetMoisturePct)}
                    onChange={(event) =>
                      setTargets((previous) => ({
                        ...previous,
                        [lot.lotId]: event.target.value,
                      }))
                    }
                    className="h-6 w-20"
                  />
                  <span>
                    % ({lot.safeMinPct}–{lot.safeMaxPct}%)
                  </span>
                </div>
                <p className={MUTED}>
                  At {target.toFixed(1)}%: {points.toFixed(1)} pts removed ·
                  shrink {shrinkBu.toFixed(1)} bu · {lot.hours.toFixed(1)} h ·{' '}
                  {fuelGallons.toFixed(1)} gal
                  {lot.fuelLitres === undefined
                    ? ''
                    : ` (${lot.fuelLitres} L)`}
                  {lot.fuelCostCents === undefined
                    ? ''
                    : ` · ${money(lot.fuelCostCents)} fuel`}{' '}
                  · {money(lot.costCents)}
                </p>
                <p className={MUTED}>
                  One pass accepts at most {lot.maxBushelsPerPass} bu (
                  {lot.maxHoursPerPass.toFixed(1)} h at {lot.capacityBuPerHour}{' '}
                  bu/h); this lot needs {passes} pass
                  {passes === 1 ? '' : 'es'}.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-1"
                  disabled={blocked}
                  title={
                    storageAction === undefined
                      ? 'manage_storage action is not available'
                      : dryerBlocked
                        ? 'the dryer is out of service'
                        : 'Open the dry_batch form with this target'
                  }
                  onClick={() => {
                    if (storageAction === undefined) return;
                    onOpenAction(storageAction.id, {
                      action: 'dry_batch',
                      lotId: lot.lotId,
                      targetMoisturePct: target,
                    });
                  }}
                >
                  Dry batch at {target.toFixed(1)}%
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <h5 className={LABEL}>Drying batches</h5>
      {batches.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>No drying batches recorded.</p>
      ) : (
        <ul className="space-y-0.5 text-xs">
          {batches.map((batch) => (
            <li
              key={`${batch.position}:${batch.batchId}`}
              className="flex flex-wrap items-baseline gap-1.5"
            >
              <span className="font-medium">{batch.batchId}</span>
              <Badge variant="outline">{batch.status}</Badge>
              <span className={MUTED}>
                lot {batch.lotId} · {batch.startMoisturePct}% →{' '}
                {batch.targetMoisturePct}% · {batch.hours} h · {batch.fuelUsedL}{' '}
                L fuel
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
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
  const forageLots = context.desks?.equipment?.forageLots ?? [];
  const selectedStructure =
    structureId === undefined
      ? undefined
      : storage?.structures.find((entry) => entry.id === structureId);
  const storageAlertRows = [
    ...(storage?.alerts ?? []),
    ...(storage?.clampAlerts ?? []).map((alert) => ({
      id: alert.id,
      code: alert.code,
      message: alert.message,
      enablingTool: alert.enablingTool ?? 'manage_storage',
    })),
    ...(storage?.rootHoldingAlerts ?? []).map((alert) => ({
      id: alert.id,
      code: alert.code ?? 'ROOT_HOLDING_WINDOW',
      message: alert.message,
      enablingTool: alert.enablingTool,
    })),
  ];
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
  const productNames = new Map<string, string>();
  for (const raw of context.products) {
    const product = asRecord(raw);
    const id = product['productId'] ?? product['product_id'] ?? product['id'];
    const name = product['name'];
    if (typeof id === 'string' && typeof name === 'string') {
      productNames.set(id, name);
    }
  }
  const structureNames = new Map(
    (storage?.structures ?? []).map(
      (structure) => [structure.id, structure.name] as const,
    ),
  );
  const wetGrainAlerts = (storage?.lots ?? []).flatMap((lot) => {
    if (
      lot.moisturePct === undefined ||
      lot.moisturePct === null ||
      lot.safeStorageMoistureMaxPct === undefined ||
      lot.moisturePct <= lot.safeStorageMoistureMaxPct
    ) {
      return [];
    }
    return [
      {
        id: `wet-grain:${lot.lotId}`,
        code: 'WET_GRAIN',
        message: `${productLabel(productNames, lot.productId)} lot ${lot.lotId} is ${lot.moisturePct}% - above the ${lot.safeStorageMoistureMaxPct}% safe storage max; dry before storing.`,
        enablingTool: 'manage_storage',
      },
    ];
  });
  const allStorageAlerts = [...storageAlertRows, ...wetGrainAlerts];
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
  // The bin is the unit of work: every storage action that takes a structure
  // is offered here, not just prep/protect/repair.
  const structureActions = actions
    .filter(
      (action) =>
        action.propertyKeys.some((entry) =>
          /structure|asset|bin/i.test(entry),
        ) &&
        /prep|protect|repair|aerat|dry|move|draw|enter|observer|bait|clamp|hold/i.test(
          action.toolName,
        ),
    )
    .sort((left, right) => left.label.localeCompare(right.label));
  const storageAction = actions.find(
    (action) => action.toolName === 'manage_storage',
  );
  // The bin verbs (aerate, dry, move, enter, observer…) are all one
  // manage_storage action with an action argument, so open it prefilled.
  const openBinVerb = (verb: string, id: string) => {
    if (storageAction === undefined) return;
    const args: Record<string, unknown> = {};
    const structureKey = storageAction.propertyKeys.find((key) =>
      /structure|asset|bin/i.test(key),
    );
    if (structureKey !== undefined) args[structureKey] = id;
    const verbKey = storageAction.propertyKeys.find((key) =>
      /^action$/i.test(key),
    );
    if (verbKey !== undefined) args[verbKey] = verb;
    open(storageAction.id, args);
  };
  const structureLots =
    selectedStructure === undefined
      ? []
      : (storage?.lots ?? [])
          .filter((lot) => lot.storageStructureId === selectedStructure.id)
          .sort(
            (left, right) =>
              (right.elapsedHoldingDays ?? 0) - (left.elapsedHoldingDays ?? 0),
          );
  // A risk table should list every published risk, not only the flags it
  // happened to be built around first.
  const riskLots = (storage?.lots ?? []).filter(
    (lot) =>
      lot.holdingWindowExceeded === true ||
      lot.siloHeatingRisk === true ||
      lot.sampleGradeSuspected === true ||
      (lot.wetHoldingHours ?? 0) > 0 ||
      (lot.mycotoxinRiskIndex ?? 0) > 0 ||
      (lot.storageLossPct ?? 0) > 0,
  );
  const wetLots = (storage?.lots ?? []).filter(
    (lot) => (lot.wetHoldingHours ?? 0) > 0,
  );
  const wetStructures = (storage?.structures ?? []).filter(
    (structure) => structure.riskSummary?.wetHolding === true,
  ).length;
  const wetLimitHours = wetLots.reduce<number | undefined>(
    (lowest, lot) =>
      lot.wetHoldingLimitHours === undefined ||
      lot.wetHoldingLimitHours === null
        ? lowest
        : Math.min(
            lowest ?? Number.POSITIVE_INFINITY,
            lot.wetHoldingLimitHours,
          ),
    undefined,
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">Products: {productIds.size}</Badge>
        <Badge variant="secondary">Value: {money(totalValueCents)}</Badge>
        <Badge variant="secondary">Structures: {structureCount}</Badge>
        <Badge variant="secondary">Dryers / bins: {dryerBinCount}</Badge>
      </div>
      {(() => {
        const storageTerms = [
          'holding-window',
          'wet-holding',
          'moisture-gate',
          'cleanout',
          'storability',
          'test-weight',
        ]
          .map((id) => GLOSSARY.find((term) => term.id === id))
          .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);
        return storageTerms.length === 0 ? null : (
          <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
            <span className="uppercase tracking-wide">Glossary</span>
            {storageTerms.map((term) => (
              <span
                key={term.id}
                className="rounded bg-muted px-1.5 py-0.5"
                title={term.definition}
              >
                {term.term}
              </span>
            ))}
          </p>
        );
      })()}
      {storage === undefined ? null : (
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Storage status</CardTitle>
            {storage.note === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>{storage.note}</p>
            )}
            <p className={`text-[11px] ${MUTED}`}>
              Cover: not tracked - the engine publishes no bin cover state, so
              no covered badge is shown.
            </p>
            {wetLots.length === 0 && wetStructures === 0 ? null : (
              <p
                role="alert"
                className="rounded border border-warning/40 bg-warning/10 px-2 py-1 text-xs text-warning"
              >
                Wet grain: {wetLots.length} lot
                {wetLots.length === 1 ? '' : 's'} on the wet-holding clock
                {wetStructures === 0
                  ? ''
                  : ` and ${wetStructures} structure${wetStructures === 1 ? '' : 's'} flagged`}
                . Dry or aerate before spoilage
                {wetLimitHours === undefined
                  ? '; the engine limit is not published'
                  : `; the engine limit is ${wetLimitHours} h where published`}
                .
              </p>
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
                        aria-label={`Inspect ${structure.name}`}
                        onClick={() =>
                          setStructureId(active ? undefined : structure.id)
                        }
                        className="flex w-full flex-wrap items-baseline gap-2 px-2 py-1 text-left text-xs hover:bg-muted"
                      >
                        <span className="font-medium">{structure.name}</span>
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
                        <IdDisclosure id={structure.id} label="Structure id" />
                        <MetricGauge
                          label={`Capacity used ${structure.name}`}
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
                          {structure.inspectionDueDay === undefined ? null : (
                            <Badge
                              variant={
                                structure.inspectionDue === true
                                  ? 'destructive'
                                  : 'outline'
                              }
                            >
                              {structure.inspectionDue === true
                                ? `inspection due (day ${structure.inspectionDueDay})`
                                : `inspect by day ${structure.inspectionDueDay}`}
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
                productNames={productNames}
                structureActions={structureActions}
                storageAction={storageAction}
                onBinVerb={openBinVerb}
                onOpen={openForStructure}
              />
            )}
            <div>
              <h4 className={LABEL}>Lot passport</h4>
              <LotPassportPanel
                lots={storage.lots}
                rootLots={storage.rootLots}
                productNames={productNames}
                structureNames={structureNames}
              />
            </div>
            {allStorageAlerts.length === 0 ? null : (
              <ul className="space-y-0.5 text-xs text-destructive">
                {allStorageAlerts.map((alert) => {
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
                          Next step: {toolLabel(alert.enablingTool)}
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
            {riskLots.length === 0 ? null : (
              <div className="overflow-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={`text-left ${MUTED}`}>
                      <th scope="col">Lot</th>
                      <th scope="col">Grade</th>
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
                    {riskLots.slice(0, 20).map((lot) => (
                      <tr key={lot.lotId} className="border-t align-top">
                        <td>
                          <span className="font-medium">
                            {productLabel(productNames, lot.productId)}
                          </span>
                          <IdDisclosure id={lot.lotId} label="Lot id" />
                        </td>
                        <td>{lot.grade ?? 'grade not published'}</td>
                        <td className="text-right">
                          {lot.quantity} {lot.unit}
                        </td>
                        <td className="text-right">
                          {lot.moisturePct === undefined ||
                          lot.moisturePct === null
                            ? 'not published'
                            : `${lot.moisturePct}%`}
                        </td>
                        <td className="text-right">
                          {lot.elapsedHoldingDays === undefined
                            ? 'not published'
                            : `${lot.elapsedHoldingDays}d`}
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
                            ? `${lot.wetHoldingHours}h wet${
                                lot.wetHoldingLimitHours === undefined ||
                                lot.wetHoldingLimitHours === null
                                  ? ' (limit not published)'
                                  : ` of ${lot.wetHoldingLimitHours}h limit${
                                      (lot.wetHoldingHours ?? 0) >=
                                      lot.wetHoldingLimitHours
                                        ? ' - over'
                                        : ''
                                    }`
                              } `
                            : ''}
                          {(lot.mycotoxinRiskIndex ?? 0) > 0
                            ? `mycotoxin risk ${lot.mycotoxinRiskIndex} `
                            : ''}
                          {lot.donRiskPct !== undefined && lot.donRiskPct > 0
                            ? `DON risk ${lot.donRiskPct}% `
                            : ''}
                          {(lot.storageLossPct ?? 0) > 0
                            ? `storage loss ${lot.storageLossPct}%`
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
      {storage === undefined ? null : (
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Grain drying</CardTitle>
            <DryingPanel
              drying={storage.drying ?? []}
              batches={storage.dryingBatches ?? []}
              dryer={storage.dryer}
              productNames={productNames}
              storageAction={storageAction}
              onOpenAction={open}
            />
          </CardContent>
        </Card>
      )}
      {storage?.binEntrySafety === undefined ? null : (
        <Card>
          <CardContent className="space-y-1 text-xs">
            <CardTitle>Bin entry checklist</CardTitle>
            <p className={MUTED}>
              State-derived gates from the persisted safety record; a missing
              gate blocks entry rather than being assumed.
            </p>
            <ul className="space-y-0.5">
              <li>
                Oxygen {storage.binEntrySafety.oxygenPct}% (safe{' '}
                {storage.binEntrySafety.safeOxygenPct}%) ·{' '}
                {storage.binEntrySafety.oxygenSource}
              </li>
              <li>
                Crusted grain:{' '}
                {storage.binEntrySafety.crustedGrain ? 'yes' : 'no'}
              </li>
              <li>
                Fall harness:{' '}
                {storage.binEntrySafety.harnessUsed ? 'stocked' : 'missing'} ·{' '}
                {storage.binEntrySafety.harnessSource}
              </li>
              <li>
                Standby observer:{' '}
                {storage.binEntrySafety.standbyObserver
                  ? 'assigned'
                  : 'missing'}{' '}
                · {storage.binEntrySafety.observerSource}
              </li>
            </ul>
          </CardContent>
        </Card>
      )}
      {forageLots.length === 0 ? null : (
        <Card>
          <CardContent className="space-y-1 text-xs">
            <CardTitle>Baled forage</CardTitle>
            <p className={MUTED}>
              Stored hay lots with the engine&apos;s storage authority, monthly
              loss rate, grade and any sale block.
            </p>
            <ul className="space-y-0.5">
              {forageLots.map((lot) => (
                <li
                  key={lot.lotId}
                  className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1"
                  title={lot.lotId}
                >
                  <Badge variant="outline">{titleCase(lot.cropId)}</Badge>
                  <span className="tabular-nums">
                    {Math.round(lot.quantityKg)} kg ·{' '}
                    {lot.moisturePct.toFixed(1)}% · Q
                    {Math.round(lot.qualityPct)}
                  </span>
                  {lot.storageLabel === undefined ? null : (
                    <span className={MUTED}>{lot.storageLabel}</span>
                  )}
                  {lot.storageCapacityKg === undefined ? null : (
                    <span className={`tabular-nums ${MUTED}`}>
                      {Math.round(lot.quantityKg)} /{' '}
                      {Math.round(lot.storageCapacityKg)} kg
                    </span>
                  )}
                  {lot.storageMonthlyLossPct === undefined ? null : (
                    <span className={`tabular-nums ${MUTED}`}>
                      {lot.storageMonthlyLossPct}%/mo loss
                    </span>
                  )}
                  {lot.grade === undefined ? null : (
                    <Badge variant="outline">{lot.grade}</Badge>
                  )}
                  {lot.daysStored === undefined ? null : (
                    <span className={`tabular-nums ${MUTED}`}>
                      {lot.daysStored} d stored
                    </span>
                  )}
                  {lot.saleBlockedReason === undefined ? null : (
                    <Badge variant="destructive">
                      sale blocked: {lot.saleBlockedReason}
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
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
                            <span className="font-medium">
                              {record.label ?? titleCase(record.kind)}
                            </span>
                            <span className={MUTED}>
                              {titleCase(record.kind)}
                            </span>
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
                  <Badge variant="outline">{titleCase(selected.kind)}</Badge>
                  <span className="text-sm font-medium">
                    {selected.label ?? titleCase(selected.kind)}
                  </span>
                  <Button
                    className="ml-auto"
                    aria-label="Copy record id"
                    onClick={() => copyId(selected.id)}
                  >
                    Copy id
                  </Button>
                </div>
                <IdDisclosure id={selected.id} label="Record id" />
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
            <div key={action.id} className="min-w-0">
              <Button
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                onClick={() => open(action.id, prefillFor(action, selected))}
              >
                {action.label}
              </Button>
              {action.available ? null : (
                <p className="max-w-52 text-[10px] text-muted-foreground">
                  {action.reason ?? action.description}
                </p>
              )}
            </div>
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
