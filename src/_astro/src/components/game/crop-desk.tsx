import { useState } from 'react';
import { isDefined } from 'remeda';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { Clock, MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  binStrip,
  calendarWindowRunDays,
  type CropGuide,
  cropGuide,
  cropHandlingProfile,
  type FieldSeasonRow,
  fieldHistoryRow,
  fieldRisk,
  fieldStress,
  drydownSeriesOf,
  gddCurveOf,
  harvestReadiness,
  lossExplanations,
  plantingWindows,
  type RiskChip,
  rotationHint,
  type StressChip,
} from '@/game/crop-plan';
import { fieldEntityLabel, toolCapabilityLabel } from '@/game/entity-label';
import { GLOSSARY } from '@/game/glossary';
import { asRecord } from '@/game/format.ts';
import { attributeLosses, harvestLots } from '@/game/harvest-attribution';
import {
  type AmendmentProfileView,
  amendmentProfileViews,
  labelChecks,
  type NitrogenPlannerView,
  nitrogenPlannerViews,
  nutrientAdviceViews,
  nutrientGauges,
  phStatus,
  seedLots,
  varietyCatalog,
} from '@/game/input-plan';
import {
  PRODUCE_HOLDING_DAYS_MAX,
  PRODUCE_HOLDING_DAYS_MIN,
  PRODUCE_MAX_HUMIDITY_PCT,
  PRODUCE_MAX_TEMPERATURE_C,
  PRODUCE_MIN_HUMIDITY_PCT,
  PRODUCE_MIN_TEMPERATURE_C,
} from '@/game/lot-quality';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import { CropSeasonWizard } from './crop-season-wizard';
import type { DeskProps } from './desk-types';
import { FieldPassPlanner } from './field-pass-planner';
import { FieldStandCard } from './field-stand-card';
import { NurseryCard } from './nursery-card';
import { SeedProductionCard } from './seed-production-card';
import { WinterWheatCard } from './winter-wheat-card';
import { WorkWindowStrip } from './work-window-strip';

// @lat: [[web-client#Web client#Components#Crop desk]]
const KIND = /crop|stand|variety|seed|rotation|field|zone|soil|perennial/i;
const TOOL =
  /crop|plant|seed|variety|rotation|till|soil|perennial|pasture|harvest/i;
const BOUNDS = [0.15, 0.5, 0.7, 0.95, 1] as const;
const HEAD =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Fact = { readonly label: string; readonly value: Scalar };
type Row = {
  readonly id: string;
  readonly raw: Record<string, unknown>;
  readonly cropId?: string;
  readonly varietyId?: string;
  readonly stage?: string;
  readonly acres?: number;
  readonly gdd?: number;
  readonly standAgeYears?: number;
  readonly cutIndex?: number;
  readonly expectedCutsPerYear?: number;
  readonly forageStage?: string;
};

function pick(
  r: Record<string, unknown>,
  keys: readonly string[],
): string | number | undefined {
  for (const key of keys) {
    const v = r[key];
    if (typeof v === 'string' && v.length > 0) return v;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return undefined;
}

function round(v: number): number {
  return Math.round(v * 10) / 10;
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const v = Math.round(value * 100) / 100;
  return /pct$/i.test(key) ? `${v}%` : String(v);
}

function fieldRows(context: TurnContext): Row[] {
  return context.fields.map((entry, index) => {
    const row = asRecord(entry);
    const stand = asRecord(row['crop']);
    const id = pick(row, ['fieldId', 'field_id', 'id']);
    const cropId =
      pick(stand, ['id', 'cropId']) ?? pick(row, ['cropId', 'crop_id']);
    const stage =
      pick(stand, ['stage']) ?? pick(row, ['stage', 'growthStage', 'status']);
    const varietyId = pick(stand, ['varietyId', 'variety_id']);
    const cutIndex = pick(stand, ['cutIndex']);
    const expectedCutsPerYear = pick(stand, ['expectedCutsPerYear']);
    const standAgeYears = pick(stand, ['standAgeYears']);
    const forageStage = pick(stand, ['forageStage']);
    const acres = pick(row, ['acres', 'areaAcres', 'sizeAcres']);
    const gdd = pick(row, ['gddFraction']);
    return {
      id: typeof id === 'string' ? id : `field-${index + 1}`,
      raw: row,
      ...(typeof cropId === 'string' ? { cropId } : {}),
      ...(typeof varietyId === 'string' ? { varietyId } : {}),
      ...(typeof stage === 'string' ? { stage } : {}),
      ...(typeof cutIndex === 'number' ? { cutIndex } : {}),
      ...(typeof expectedCutsPerYear === 'number'
        ? { expectedCutsPerYear }
        : {}),
      ...(typeof standAgeYears === 'number' ? { standAgeYears } : {}),
      ...(typeof forageStage === 'string' ? { forageStage } : {}),
      ...(typeof acres === 'number' ? { acres } : {}),
      ...(typeof gdd === 'number' ? { gdd } : {}),
    };
  });
}

function gddToNextPhase(context: TurnContext, rows: readonly Row[]): string {
  const maturity = new Map<string, number>();
  for (const entry of context.crops) {
    const crop = asRecord(entry);
    const cropId = crop['cropId'];
    const days = crop['daysToMaturity'];
    if (typeof cropId === 'string' && typeof days === 'number')
      maturity.set(cropId, days);
  }
  let best: number | undefined;
  for (const { cropId, gdd } of rows) {
    const days = cropId === undefined ? undefined : maturity.get(cropId);
    if (days === undefined || gdd === undefined) continue;
    const next = BOUNDS.find((bound) => bound > gdd) ?? 1;
    // gddFraction is a share of the crop's total GDD, so the product is the
    // growing-degree-day remainder - a GDD count, never a calendar day count.
    const remaining = Math.max(0, Math.round((next - gdd) * days));
    if (best === undefined || remaining < best) best = remaining;
  }
  return best === undefined ? 'not published' : `${best} GDD`;
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'crop_id', 'field_id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function Chip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border px-3 py-1.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

const TONE_CHIP: Record<StressChip['tone'], string> = {
  info: 'border-border bg-muted/40 text-foreground',
  success: 'border-success/40 bg-success/15 text-foreground',
  warning: 'border-warning/40 bg-warning/15 text-warning',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
  muted: 'border-border text-muted-foreground',
};

function rotationVerdictLabel(rotation: {
  readonly accepted: boolean;
  readonly rejected?: boolean;
  readonly penaltyFactor?: number;
}): string {
  if (rotation.rejected === true) return 'refused by rotation policy';
  if (
    rotation.accepted &&
    rotation.penaltyFactor !== undefined &&
    rotation.penaltyFactor < 1
  ) {
    return 'advised against - planting is allowed';
  }
  return rotation.accepted ? 'accepted' : 'penalised';
}

function StressChipView({ chip }: { chip: StressChip }) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 text-[10px] ${TONE_CHIP[chip.tone]}`}
    >
      <span className="uppercase tracking-wide opacity-70">{chip.label}</span>{' '}
      <span className="font-medium tabular-nums">{chip.value}</span>
    </span>
  );
}

const TONE_BAR: Record<StressChip['tone'], string> = {
  info: 'bg-chart-2',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
  muted: 'bg-muted-foreground',
};

function RiskChipView({ chip }: { chip: RiskChip }) {
  const fill =
    chip.ratio === undefined ? undefined : Math.min(100, chip.ratio * 50);
  return (
    <div
      className={`inline-block rounded border px-1.5 py-0.5 text-[10px] ${TONE_CHIP[chip.tone]}`}
      title={chip.detail === undefined ? undefined : chip.detail}
    >
      <span className="uppercase tracking-wide opacity-70">{chip.label}</span>{' '}
      <span className="font-medium tabular-nums">{chip.value}</span>
      {chip.authority === undefined ? null : (
        <span className="opacity-60"> · {chip.authority}</span>
      )}
      {fill === undefined ? null : (
        <span
          aria-hidden="true"
          className="relative mt-0.5 block h-0.5 w-16 overflow-hidden rounded bg-muted"
        >
          <span
            className={`absolute inset-y-0 left-0 ${TONE_BAR[chip.tone]}`}
            style={{ width: `${fill}%` }}
          />
          <span className="absolute inset-y-0 left-1/2 w-px bg-foreground" />
        </span>
      )}
      {chip.detail === undefined ? null : (
        <details className="mt-0.5">
          <summary className="cursor-pointer text-[10px] opacity-70">
            why
          </summary>
          <span className="block max-w-48 text-[10px] opacity-80">
            {chip.detail}
          </span>
        </details>
      )}
    </div>
  );
}

function Facts({ entries }: { entries: readonly Fact[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1">
      <dt className={MUTED}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function monthDay(value: unknown): string | undefined {
  const record = asRecord(value);
  const month = record['month'];
  const day = record['day'];
  if (typeof month !== 'number' || typeof day !== 'number') return undefined;
  return `${MONTHS[month - 1] ?? month} ${day}`;
}

function dateWindow(value: unknown): string | undefined {
  const record = asRecord(value);
  const start = monthDay(record['start']);
  const end = monthDay(record['end']);
  if (start === undefined && end === undefined) return undefined;
  return `${start ?? '?'} - ${end ?? '?'}`;
}

function plantingWindowText(
  value:
    | {
        readonly startMonth: number;
        readonly startDay: number;
        readonly endMonth: number;
        readonly endDay: number;
      }
    | undefined,
): string | undefined {
  if (value === undefined) return undefined;
  const month = (index: number): string => MONTHS[index - 1] ?? String(index);
  return `${month(value.startMonth)} ${value.startDay} - ${month(value.endMonth)} ${value.endDay}`;
}

type StoredLot = NonNullable<
  NonNullable<TurnContext['desks']>['storage']
>['lots'][number];

/**
 * Produce specialty card: the catalog cool-holding profile, the harvest
 * window, the marketing outlets and the holding clock of stored lots for one
 * crop. Every number repeats a projection; the card derives none of its own.
 */
function ProduceGuideCard({
  entry,
  guide,
  lots,
}: {
  entry: unknown;
  guide: CropGuide;
  lots: readonly StoredLot[];
}) {
  const record = asRecord(entry);
  const cropId =
    typeof record['cropId'] === 'string' ? record['cropId'] : undefined;
  const handling = cropHandlingProfile(entry);
  const outlets = Array.isArray(record['marketOutlets'])
    ? record['marketOutlets']
    : [];
  const outletRows = outlets.map((outlet) => asRecord(outlet));
  const outletNames = outletRows.flatMap((outlet) =>
    typeof outlet['name'] === 'string' ? [outlet['name']] : [],
  );
  const elevatorOutlet = outletRows.some(
    (outlet) => outlet['channelType'] === 'elevator',
  );
  if (handling === undefined || handling.handlingClass !== 'produce') {
    if (outletRows.length === 0) return null;
    return (
      <p className="mt-1.5 text-[10px]">
        <span className="font-medium">Outlets: </span>
        {outletNames.length === 0 ? 'none published' : outletNames.join(', ')}
        {elevatorOutlet
          ? ''
          : ' · no spot elevator outlet; sell direct or on contract'}
      </p>
    );
  }
  const harvest = asRecord(record['harvestWindow']);
  const harvestWindow = dateWindow(harvest['window']);
  const holdingHours = handling.shortTermHoldingHours;
  const holdingWindow =
    holdingHours === undefined
      ? undefined
      : `${Math.round(holdingHours.min / 24)}-${Math.round(holdingHours.max / 24)} days`;
  const storedLots =
    cropId === undefined ? [] : lots.filter((lot) => lot.productId === cropId);
  const pollination =
    guide.flags?.includes('pollination_dependent') === true
      ? `Pollination-dependent${guide.pollinationEffect === undefined ? '' : ` (${guide.pollinationEffect} effect)`}`
      : guide.pollinationEffect === undefined
        ? undefined
        : `Pollination ${guide.pollinationEffect}`;
  return (
    <div className="mt-1.5 space-y-1 rounded border border-amber-500/40 bg-amber-500/5 p-1.5 text-[10px]">
      <div className="flex flex-wrap items-center gap-1">
        <Badge variant="outline">Produce holding</Badge>
        {pollination === undefined ? null : (
          <Badge variant="outline">{pollination}</Badge>
        )}
      </div>
      <p>
        <span className="font-medium">
          Cool holding{' '}
          {holdingWindow ??
            `${PRODUCE_HOLDING_DAYS_MIN}-${PRODUCE_HOLDING_DAYS_MAX} days`}
          :{' '}
        </span>
        {PRODUCE_MIN_TEMPERATURE_C}-{PRODUCE_MAX_TEMPERATURE_C} °C ·{' '}
        {PRODUCE_MIN_HUMIDITY_PCT}-{PRODUCE_MAX_HUMIDITY_PCT}% RH · below{' '}
        {PRODUCE_MIN_TEMPERATURE_C} °C chills the fruit · no grain drying · the
        holding clock is the catalog band, not a live engine countdown
      </p>
      {harvestWindow === undefined ? null : (
        <p>
          <span className="font-medium">Harvest window: </span>
          {harvestWindow}
        </p>
      )}
      <p>
        <span className="font-medium">Outlets: </span>
        {outletNames.length === 0 ? 'none published' : outletNames.join(', ')}
        {elevatorOutlet
          ? ''
          : ' · no spot elevator outlet; sell direct or on contract'}
      </p>
      {storedLots.length === 0 ? null : (
        <ul className="space-y-0.5">
          {storedLots.map((lot) => (
            <li
              key={lot.lotId}
              className={
                lot.holdingWindowExceeded === true
                  ? 'text-destructive'
                  : undefined
              }
            >
              <details className="inline-block text-[10px] text-muted-foreground">
                <summary className="cursor-pointer">Lot id</summary>
                <span className="font-mono">{lot.lotId}</span>
              </details>{' '}
              held {lot.elapsedHoldingDays ?? 0}
              {lot.holdingWindowDays === undefined
                ? ' d'
                : ` / ${lot.holdingWindowDays} d`}
              {lot.holdingTempC === undefined
                ? ''
                : ` · ${lot.holdingTempC} °C`}
              {lot.holdingWindowExceeded === true
                ? ' · past the holding window'
                : ''}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CropCard(props: {
  entry: unknown;
  plantAction: GameActionView | undefined;
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const { entry, plantAction, onOpenAction } = props;
  const crop = asRecord(entry);
  const cropId = typeof crop['cropId'] === 'string' ? crop['cropId'] : 'crop';
  const name =
    typeof crop['name'] === 'string' ? crop['name'] : titleCase(cropId);
  const category = crop['category'];
  const rate = crop['seedRateQuantity'];
  const unit = crop['seedRateUnit'];
  const maturity = crop['daysToMaturity'];
  const standLife = crop['standLifeYears'];
  const windows = plantingWindows(entry);
  const windowText = plantingWindowText(windows.window);
  const optimalText = plantingWindowText(windows.optimal);
  const cropKey = plantAction?.propertyKeys.find((key) =>
    /^(crop|crop_id|cropId)$/.test(key),
  );
  const handling = cropHandlingProfile(entry);
  const cropGuideEntry = cropGuide(entry);
  const pollinationBadge =
    cropGuideEntry.pollinationEffect === undefined
      ? undefined
      : cropGuideEntry.flags?.includes('pollination_dependent') === true
        ? `Pollination-dependent (${cropGuideEntry.pollinationEffect} effect)`
        : `Pollination ${cropGuideEntry.pollinationEffect}`;
  const testWeight = handling?.testWeightLbPerBu;
  const testWeightText =
    testWeight === undefined
      ? undefined
      : testWeight.min === testWeight.max
        ? `${testWeight.min} lb/bu`
        : `${testWeight.min}-${testWeight.max} lb/bu`;
  const plan = (): void => {
    if (plantAction === undefined) return;
    onOpenAction(
      plantAction.id,
      cropKey === undefined ? {} : { [cropKey]: cropId },
    );
  };
  return (
    <div className="rounded border p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <p className="text-sm font-medium">{name}</p>
        {typeof category === 'string' ? (
          <Badge variant="outline">{titleCase(category)}</Badge>
        ) : null}
        {pollinationBadge === undefined ? null : (
          <Badge variant="outline">{pollinationBadge}</Badge>
        )}
        <Button
          size="xs"
          variant="outline"
          className="ml-auto"
          aria-label={`Plant ${name}`}
          disabled={plantAction === undefined || !plantAction.available}
          onClick={plan}
        >
          Plant
        </Button>
      </div>
      {plantAction !== undefined &&
      !plantAction.available &&
      plantAction.reason !== undefined ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          {plantAction.reason}
        </p>
      ) : null}
      <dl className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
        <Meta
          label="Seed rate"
          value={
            typeof rate === 'number'
              ? `${rate}${typeof unit === 'string' ? ` ${unit}` : ''}`
              : '—'
          }
        />
        {testWeightText === undefined ? null : (
          <Meta
            label="Test weight"
            value={`${testWeightText} basis (grain handling)`}
          />
        )}
        <Meta
          label="Maturity (GDD)"
          value={
            typeof maturity === 'number'
              ? `${Math.round(maturity)} GDD`
              : 'not published'
          }
        />
        {cropGuideEntry.yieldCeiling === undefined ? null : (
          <Meta
            label="Yield ceiling"
            value={`${cropGuideEntry.yieldCeiling.quantity} ${cropGuideEntry.yieldCeiling.unit}`}
          />
        )}
        <Meta
          label="Stand life"
          value={typeof standLife === 'number' ? `${standLife} yr` : 'Annual'}
        />
        <Meta
          label="Planting window"
          value={windowText ?? 'not published'}
        />
        <Meta
          label="Optimal window"
          value={optimalText ?? 'not published'}
        />
      </dl>
    </div>
  );
}

type SeedRateRow = {
  readonly cropId: string;
  readonly name: string;
  readonly rate: number;
  readonly unit?: string;
  readonly acres?: number;
  readonly population?: number;
  readonly seedPopulation?: {
    readonly band: {
      readonly minSeedsPerAcre: number;
      readonly maxSeedsPerAcre: number;
      readonly basis: string;
    };
    readonly plantedSeedsPerAcre?: number | null;
    readonly finalStandSeedsPerAcre?: number | null;
    readonly accepted?: boolean;
  };
  /** Conversion basis behind the seeds/acre figure (seeds/lb, lb/bu). */
  readonly seedCountBasis?: {
    readonly seedsPerPound?: number;
    readonly poundsPerBushel?: number;
  };
};

function amendmentProfileLine(
  record: AmendmentProfileView['records'][number],
): string {
  const parts = [
    record.uptakeFactor === undefined
      ? undefined
      : `+${Math.round((record.uptakeFactor - 1) * 100)}% uptake`,
    record.waterHoldingUplift === undefined || record.waterHoldingUplift <= 0
      ? undefined
      : `+${Math.round(record.waterHoldingUplift * 100)}% water`,
    record.nitrogenCreditKgHa === undefined || record.nitrogenCreditKgHa <= 0
      ? undefined
      : `${record.nitrogenCreditKgHa} kg/ha N`,
  ].filter(isDefined);
  return parts.length === 0 ? 'Profile not published' : parts.join(' · ');
}

function amendmentCapReason(
  view: AmendmentProfileView,
  flow: 'apply' | 'renew',
): string | undefined {
  if (
    view.slotsUsed !== undefined &&
    view.slotsCap !== undefined &&
    view.slotsUsed >= view.slotsCap
  ) {
    return `Amendment slot cap reached (${view.slotsUsed} of ${view.slotsCap}); another application will be refused.`;
  }
  if (
    flow === 'renew' &&
    view.uptakeFactor !== undefined &&
    view.uptakeCap !== undefined &&
    view.uptakeFactor >= view.uptakeCap
  ) {
    return `Amendment uptake cap reached (${view.uptakeFactor} of ${view.uptakeCap}); a renewal will be refused.`;
  }
  return undefined;
}

function AmendmentDrawer({
  views,
  amendAction,
  currentYearIndex,
  currentDay,
  plantingWindowByField,
  onOpenAction,
}: {
  views: readonly AmendmentProfileView[];
  amendAction: GameActionView | undefined;
  currentYearIndex: number;
  currentDay?: number;
  plantingWindowByField?: ReadonlyMap<
    string,
    { readonly startDay: number; readonly endDay: number }
  >;
  onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
    targetId?: string,
  ) => void;
}) {
  if (views.length === 0) {
    return (
      <section>
        <h4 className={HEAD}>Amendments</h4>
        <p className={`text-xs ${MUTED}`}>
          Not published - no field reports an amendment profile.
        </p>
      </section>
    );
  }
  const open = (fieldId: string, amendmentId: string): void => {
    if (amendAction === undefined) return;
    onOpenAction(amendAction.id, { field_id: fieldId, amendmentId }, fieldId);
  };
  return (
    <section>
      <h4 className={HEAD}>Amendments</h4>
      <div className="space-y-2">
        {views.map((view) => (
          <div key={view.fieldId} className="space-y-1.5 rounded border p-2">
            <div className="flex flex-wrap items-baseline gap-2 text-xs">
              <span>{fieldEntityLabel({ fieldId: view.fieldId })}</span>
              {view.slotsUsed === undefined || view.slotsCap === undefined ? (
                <span className={MUTED}>Slot capacity not published</span>
              ) : (
                <span className="tabular-nums">
                  {view.slotsUsed} of {view.slotsCap} slots
                  {view.uptakeFactor === undefined ||
                  view.uptakeCap === undefined
                    ? ''
                    : ` · uptake ${view.uptakeFactor} of ${view.uptakeCap}`}
                </span>
              )}
              {view.slotsUsed !== undefined &&
              view.slotsCap !== undefined &&
              view.slotsUsed >= view.slotsCap ? (
                <span className="text-[10px] text-warning">
                  Slot cap reached: a new amendment may be refused.
                </span>
              ) : null}
              {view.uptakeFactor !== undefined &&
              view.uptakeCap !== undefined &&
              view.uptakeFactor >= view.uptakeCap ? (
                <span className="text-[10px] text-warning">
                  Uptake at cap: renewing may be refused.
                </span>
              ) : null}
              {view.waterFactor === undefined ? null : (
                <Badge variant="outline">water ×{view.waterFactor}</Badge>
              )}
              {view.nitrogenCreditKgHa === undefined ||
              view.nitrogenCreditKgHa <= 0 ? null : (
                <Badge variant="outline">
                  N {view.nitrogenCreditKgHa} kg/ha
                </Badge>
              )}
            </div>
            {view.records.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>No amendment applied.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {view.records.map((record) => (
                  <li key={record.id} className="space-y-0.5">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-medium">
                        {record.name ?? 'Amendment name not published'}
                      </span>
                      <Badge variant={record.active ? 'secondary' : 'outline'}>
                        {record.active ? 'active' : 'expired'}
                      </Badge>
                      <span className={MUTED}>
                        {amendmentProfileLine(record)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <progress
                        aria-label={`${record.name ?? 'Amendment'} ${record.elapsedDays} of ${record.durationDays} days`}
                        className="h-1.5 flex-1 overflow-hidden rounded accent-foreground"
                        value={record.elapsedDays}
                        max={Math.max(1, record.durationDays)}
                      />
                      <span className="tabular-nums text-[10px] text-muted-foreground">
                        Day {record.elapsedDays} of {record.durationDays} ·{' '}
                        {record.remainingDays} left
                      </span>
                    </div>
                    {(() => {
                      const window = plantingWindowByField?.get(view.fieldId);
                      if (window === undefined || currentDay === undefined) {
                        return null;
                      }
                      const expiresDay = currentDay + record.remainingDays;
                      const covers = expiresDay >= window.startDay;
                      return (
                        <Badge variant={covers ? 'secondary' : 'outline'}>
                          {covers
                            ? `covers the planting window from day ${window.startDay}`
                            : `expires day ${expiresDay}, before the planting window (day ${window.startDay})`}
                        </Badge>
                      );
                    })()}
                    {(() => {
                      const carried =
                        record.appliedYearIndex !== currentYearIndex;
                      const firstSeason = Math.max(
                        0,
                        Math.min(record.durationDays, 365 - record.appliedDay),
                      );
                      const secondSeason = Math.max(
                        0,
                        record.durationDays - firstSeason,
                      );
                      return (
                        <p className="text-[10px] text-muted-foreground">
                          Applied day {record.appliedDay} of year{' '}
                          {record.appliedYearIndex + 1}
                          {carried
                            ? ` · carried over the year boundary into year ${currentYearIndex + 1}`
                            : ''}
                          {secondSeason === 0
                            ? ''
                            : ` · two-season strip: ${firstSeason} d this season, ${secondSeason} d next season`}
                        </p>
                      );
                    })()}
                    {record.overApplicationPenaltyCents === undefined ? null : (
                      <p className="text-[10px] text-warning">
                        Over-applied:{' '}
                        {money(record.overApplicationPenaltyCents)} waste
                        penalty charged
                      </p>
                    )}
                    <div className="flex flex-wrap items-baseline gap-2">
                      {record.active && amendAction !== undefined ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={
                            !amendAction.available ||
                            amendmentCapReason(view, 'renew') !== undefined
                          }
                          title={
                            amendAction.reason ??
                            amendmentCapReason(view, 'renew') ??
                            amendAction.description
                          }
                          onClick={() => open(view.fieldId, record.amendmentId)}
                        >
                          Renew
                        </Button>
                      ) : null}
                      <span className="text-[10px] text-muted-foreground">
                        Let it lapse: stops contributing in{' '}
                        {record.remainingDays} days; no lapse action is offered.
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {view.profiles.length === 0 ? (
              <p className={`text-[10px] ${MUTED}`}>
                Product comparison not published.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] tabular-nums">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-0.5 pr-2 font-medium">
                        Product
                      </th>
                      <th
                        scope="col"
                        className="py-0.5 pr-2 text-right font-medium"
                      >
                        Uptake
                      </th>
                      <th
                        scope="col"
                        className="py-0.5 pr-2 text-right font-medium"
                      >
                        Water
                      </th>
                      <th
                        scope="col"
                        className="py-0.5 pr-2 text-right font-medium"
                      >
                        N
                      </th>
                      <th
                        scope="col"
                        className="py-0.5 pr-2 text-right font-medium"
                      >
                        Lasts
                      </th>
                      <th
                        scope="col"
                        className="py-0.5 pr-2 text-right font-medium"
                      >
                        $/ac
                      </th>
                      <th scope="col" className="py-0.5 font-medium">
                        Best for
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.profiles.map((profile) => (
                      <tr
                        key={profile.id}
                        className="border-b border-border/50 align-top"
                      >
                        <th
                          scope="row"
                          className="py-0.5 pr-2 text-left font-normal"
                        >
                          {profile.name}
                        </th>
                        <td className="py-0.5 pr-2 text-right">
                          +{Math.round((profile.uptakeFactor - 1) * 100)}%
                        </td>
                        <td className="py-0.5 pr-2 text-right">
                          {profile.waterHoldingUplift <= 0
                            ? '-'
                            : `+${Math.round(profile.waterHoldingUplift * 100)}%`}
                        </td>
                        <td className="py-0.5 pr-2 text-right">
                          {profile.nitrogenCreditKgHa <= 0
                            ? '-'
                            : `${profile.nitrogenCreditKgHa} kg`}
                        </td>
                        <td className="py-0.5 pr-2 text-right">
                          {profile.persistenceDays} d
                        </td>
                        <td className="py-0.5 pr-2 text-right">
                          {money(profile.costCentsPerAcre)}
                        </td>
                        <td className="py-0.5">
                          <span>{profile.bestFor}</span>
                          {amendAction === undefined ? null : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="ml-1"
                              disabled={
                                !amendAction.available ||
                                amendmentCapReason(view, 'apply') !== undefined
                              }
                              title={
                                amendAction.reason ??
                                amendmentCapReason(view, 'apply') ??
                                amendAction.description
                              }
                              onClick={() => open(view.fieldId, profile.id)}
                            >
                              Apply
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function CropInputsCard({
  context,
  rows,
  selected,
  actions,
  onOpenAction,
}: {
  context: TurnContext;
  rows: readonly Row[];
  selected: EntityRecordView | undefined;
  actions: readonly GameActionView[];
  onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
    targetId?: string,
  ) => void;
}) {
  const gauges = nutrientGauges(context.fields);
  const nutrientAdvice = nutrientAdviceViews(context.fields);
  // pH is a per-field reading: one farm-wide gauge labelled only "pH" hid
  // which field was acid and which was fine.
  const phFields = context.fields.flatMap((raw, index) => {
    const status = phStatus([raw]);
    if (status.ph === undefined) return [];
    const record = asRecord(raw);
    const id = String(
      record['fieldId'] ??
        record['field_id'] ??
        record['id'] ??
        `Field ${index + 1}`,
    );
    return [
      {
        id,
        ph: status.ph,
        ...(status.target === undefined ? {} : { target: status.target }),
        ...(status.lagNote === undefined ? {} : { lagNote: status.lagNote }),
      },
    ];
  });
  const amendmentViews = amendmentProfileViews(context.fields);
  const plantingWindowByField = new Map<
    string,
    { readonly startDay: number; readonly endDay: number }
  >();
  for (const row of rows) {
    if (row.cropId === undefined) continue;
    const catalogue = context.crops.find(
      (entry) => asRecord(entry)['cropId'] === row.cropId,
    );
    if (catalogue === undefined) continue;
    const days = calendarWindowRunDays(plantingWindows(catalogue).window);
    if (days !== undefined) plantingWindowByField.set(row.id, days);
  }
  const amendAction = actions.find(
    (action) => action.toolName === 'apply_soil_amendment',
  );
  const seeds = seedLots(context.products, context.records);
  const varieties = varietyCatalog(context.crops);
  const labels = labelChecks(context.records);
  const seedRates: SeedRateRow[] = [];
  for (const raw of context.crops) {
    const crop = asRecord(raw);
    const cropId =
      typeof crop['cropId'] === 'string' ? crop['cropId'] : undefined;
    const rate =
      typeof crop['seedRateQuantity'] === 'number'
        ? crop['seedRateQuantity']
        : undefined;
    if (cropId === undefined || rate === undefined) continue;
    const acres = rows
      .filter((row) => row.cropId === cropId)
      .reduce((sum, row) => sum + (row.acres ?? 0), 0);
    const unit =
      typeof crop['seedRateUnit'] === 'string'
        ? crop['seedRateUnit']
        : undefined;
    const seedPopulationRecord = asRecord(crop['seedPopulation']);
    const band = asRecord(seedPopulationRecord['band']);
    const seedPopulation =
      typeof band['minSeedsPerAcre'] === 'number' &&
      typeof band['maxSeedsPerAcre'] === 'number' &&
      typeof band['basis'] === 'string'
        ? {
            band: {
              minSeedsPerAcre: band['minSeedsPerAcre'],
              maxSeedsPerAcre: band['maxSeedsPerAcre'],
              basis: band['basis'],
            },
            ...(typeof seedPopulationRecord['plantedSeedsPerAcre'] ===
            'number'
              ? {
                  plantedSeedsPerAcre:
                    seedPopulationRecord['plantedSeedsPerAcre'],
                }
              : {}),
            ...(typeof seedPopulationRecord['finalStandSeedsPerAcre'] ===
            'number'
              ? {
                  finalStandSeedsPerAcre:
                    seedPopulationRecord['finalStandSeedsPerAcre'],
                }
              : {}),
            ...(typeof seedPopulationRecord['accepted'] === 'boolean'
              ? { accepted: seedPopulationRecord['accepted'] }
              : {}),
          }
        : undefined;
    const seedCountBasisRecord = asRecord(crop['seedCountBasis']);
    const seedCountBasis =
      typeof seedCountBasisRecord['seedsPerPound'] === 'number' ||
      typeof seedCountBasisRecord['poundsPerBushel'] === 'number'
        ? {
            ...(typeof seedCountBasisRecord['seedsPerPound'] === 'number'
              ? { seedsPerPound: seedCountBasisRecord['seedsPerPound'] }
              : {}),
            ...(typeof seedCountBasisRecord['poundsPerBushel'] === 'number'
              ? { poundsPerBushel: seedCountBasisRecord['poundsPerBushel'] }
              : {}),
          }
        : undefined;
    seedRates.push({
      cropId,
      name: typeof crop['name'] === 'string' ? crop['name'] : titleCase(cropId),
      rate,
      ...(unit === undefined ? {} : { unit }),
      ...(acres > 0 ? { acres, population: rate * acres } : {}),
      ...(seedPopulation === undefined ? {} : { seedPopulation }),
      ...(seedCountBasis === undefined ? {} : { seedCountBasis }),
    });
  }
  const maxPopulation = Math.max(
    1,
    ...seedRates.map((row) => row.population ?? 0),
  );
  const linked = new Set<string>();
  if (selected !== undefined) {
    for (const record of context.records) {
      const fields = asRecord(record.fields);
      const cropId = fields['cropId'] ?? fields['crop_id'];
      if (record.links?.includes(selected.id) || cropId === selected.id) {
        linked.add(record.id);
      }
    }
  }
  const scopedLabels =
    selected === undefined
      ? labels
      : labels.filter((check) => linked.has(check.id));
  const maxFor = (key: 'n' | 'p' | 'k'): number =>
    Math.max(
      1,
      ...gauges.map((gauge) => gauge[key] ?? 0),
      ...gauges.map((gauge) => gauge.targetBand?.high ?? 0),
    );
  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Crop inputs</h3>
          <p className={`text-xs ${MUTED}`}>
            Nutrients, amendments, seed, and spray labels reported for this
            farm.
          </p>
        </div>

        <section>
          <h4 className={HEAD}>Nutrient gauges</h4>
          {gauges.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>No fields reported.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {gauges.map((gauge) => (
                <div key={gauge.id} className="rounded border p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs">
                      {fieldEntityLabel({ fieldId: gauge.id })}
                    </span>
                    {gauge.status === undefined ? null : (
                      <Badge variant="outline">{gauge.status}</Badge>
                    )}
                  </div>
                  <div className="mt-1 space-y-1">
                    {(['n', 'p', 'k'] as const).map((key) => {
                      const value = gauge[key];
                      if (value === undefined) {
                        return (
                          <p
                            key={key}
                            className={`text-[11px] ${MUTED}`}
                          >
                            {key.toUpperCase()}: not measured
                          </p>
                        );
                      }
                      return (
                        <MetricGauge
                          key={key}
                          label={key.toUpperCase()}
                          value={round(value)}
                          max={maxFor(key)}
                          unit=""
                          tone={
                            gauge.status === 'low'
                              ? 'warning'
                              : gauge.status === 'high'
                                ? 'danger'
                                : 'default'
                          }
                        />
                      );
                    })}
                  </div>
                  {gauge.targetBand === undefined ? null : (
                    <p className={`mt-1 text-[10px] ${MUTED}`}>
                      Target band {round(gauge.targetBand.low)}–
                      {round(gauge.targetBand.high)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h4 className={HEAD}>Nutrient check</h4>
          {nutrientAdvice.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              Not published - no field reports nutrient sufficiency.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {nutrientAdvice.map((row) => {
                const reads = [
                  ['N', row.nitrogen],
                  ['P', row.phosphorus],
                  ['K', row.potassium],
                ] as const;
                const sufficiency = reads
                  .flatMap(([label, read]) =>
                    read === undefined
                      ? []
                      : [
                          `${label}${
                            read.uptakeFraction === undefined
                              ? ''
                              : ` ${round(read.uptakeFraction * 100)}%`
                          }${
                            read.actualKgHa === undefined ||
                            read.potentialKgHa === undefined
                              ? ''
                              : ` (${read.actualKgHa} of ${read.potentialKgHa} kg/ha)`
                          }${read.status === undefined ? '' : ` · ${read.status}`}`,
                        ],
                  )
                  .join(' · ');
                const creditParts = [
                  row.credits?.residueLbAc === undefined
                    ? undefined
                    : `residue ${round(row.credits.residueLbAc)} lb/ac`,
                  row.credits?.legumeLbAc === undefined
                    ? undefined
                    : `legume banked for the next crop ${round(row.credits.legumeLbAc)} lb/ac`,
                  row.credits?.organicMatterLbAc === undefined
                    ? undefined
                    : `organic matter ${round(row.credits.organicMatterLbAc)} lb/ac`,
                  row.credits?.coverLbAc === undefined
                    ? undefined
                    : `cover ${round(row.credits.coverLbAc)} lb/ac`,
                ].filter(isDefined);
                return (
                  <li key={row.id} className="space-y-0.5 rounded border p-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span>{fieldEntityLabel({ fieldId: row.id })}</span>
                      {reads.flatMap(([label, read]) =>
                        read?.status === undefined ? null : (
                          <Badge key={label} variant="outline">
                            {label} {read.status}
                          </Badge>
                        ),
                      )}
                      {row.limitingNutrient === undefined ? null : (
                        <Badge variant="outline">
                          limiting {row.limitingNutrient}
                        </Badge>
                      )}
                      {row.phQuality === undefined ? null : (
                        <Badge
                          variant={
                            row.phQuality < 0.6 ? 'destructive' : 'outline'
                          }
                        >
                          pH quality {round(row.phQuality * 100)}%
                        </Badge>
                      )}
                    </div>
                    <p className={`tabular-nums ${MUTED}`}>
                      Soil tests read lb/ac; crop uptake and daily flux read
                      kg/ha.
                    </p>
                    <p className={`tabular-nums ${MUTED}`}>
                      {[
                        row.soilNitrogenLbAc === undefined
                          ? undefined
                          : `Soil N ${round(row.soilNitrogenLbAc)} lb/ac`,
                        row.soilPhosphorusLbAc === undefined
                          ? undefined
                          : `P ${round(row.soilPhosphorusLbAc)} lb/ac`,
                        row.soilPotassiumLbAc === undefined
                          ? undefined
                          : `K ${round(row.soilPotassiumLbAc)} lb/ac`,
                      ]
                        .filter(isDefined)
                        .join(' · ')}
                    </p>
                    <p className="tabular-nums">
                      {sufficiency.length === 0
                        ? 'Crop sufficiency: Not published - no standing crop profile.'
                        : sufficiency}
                    </p>
                    {row.mrtn === undefined ? null : (
                      <p className="tabular-nums">
                        MRTN {row.mrtn.lowLbAc}–{row.mrtn.highLbAc} lb N/ac ·{' '}
                        {row.mrtn.rateLbAc} lb/ac after{' '}
                        {titleCase(row.mrtn.previousCropId)}
                      </p>
                    )}
                    {creditParts.length === 0 ? null : (
                      <p className={`tabular-nums ${MUTED}`}>
                        Credits
                        {row.credits?.totalLbAc === undefined
                          ? ''
                          : ` ${round(row.credits.totalLbAc)} lb N/ac`}{' '}
                        · {creditParts.join(' · ')}
                      </p>
                    )}
                    {row.soilPh === undefined ? null : (
                      <p className={MUTED}>
                        pH {row.soilPh}
                        {row.phBand === undefined
                          ? ''
                          : ` · best ${row.phBand.low}–${row.phBand.high}`}
                        {row.limeNeutralPh === undefined
                          ? ''
                          : ` · lime moves pH toward ${row.limeNeutralPh}; above it lime is wasted`}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <NitrogenPlanner
          views={nitrogenPlannerViews(context.fields, context.marketPrices)}
          orders={context.workOrders.filter(
            (order) =>
              order.operation === 'fertilize' &&
              order.splitStaging !== undefined,
          )}
        />

        <section>
          <h4 className={HEAD}>Soil pH</h4>
          {phFields.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>No pH reported.</p>
          ) : (
            <div className="space-y-1">
              {phFields.map((row) => (
                <div key={row.id}>
                  <MetricGauge
                    label={`pH · ${fieldEntityLabel({ fieldId: row.id })}`}
                    value={row.ph}
                    max={14}
                    unit=""
                  />
                  {row.target === undefined ? null : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Target {row.target}
                    </p>
                  )}
                  {row.lagNote === undefined ? null : (
                    <p className={`text-[10px] ${MUTED}`}>{row.lagNote}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <AmendmentDrawer
          views={amendmentViews}
          amendAction={amendAction}
          currentYearIndex={
            context.calendar?.yearIndex ?? context.session.yearIndex
          }
          currentDay={context.session.day}
          plantingWindowByField={plantingWindowByField}
          onOpenAction={onOpenAction}
        />

        <SeedProductionCard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
        />

        <section>
          <h4 className={HEAD}>Seed lots &amp; population</h4>
          {seeds.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              No seed lots reported. Compare varieties and order seed before
              the planting window opens.
            </p>
          ) : (
            <ul className="space-y-0.5 text-xs">
              {seeds.map((lot) => (
                <li
                  key={lot.productId}
                  className="flex flex-wrap items-baseline gap-2 tabular-nums"
                >
                  <span className="font-mono">{lot.productId}</span>
                  {lot.name === undefined ? null : <span>{lot.name}</span>}
                  {lot.quantity === undefined ? null : (
                    <span>
                      {round(lot.quantity)} {lot.unit ?? ''}
                    </span>
                  )}
                  {lot.valueCents === undefined ? null : (
                    <span>{money(lot.valueCents)}</span>
                  )}
                  {lot.expiry === undefined ? null : (
                    <span className={MUTED}>exp {lot.expiry}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {seedRates.length === 0 ? (
            <p className={`mt-2 text-xs ${MUTED}`}>No seed rates reported.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {seedRates.map((row) => (
                <div key={row.cropId}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span>{row.name}</span>
                    <span className="tabular-nums">
                      {row.rate}
                      {row.unit === undefined ? '' : ` ${row.unit}`}
                      {row.acres === undefined
                        ? ''
                        : ` · ${round(row.acres)} ac`}
                    </span>
                  </div>
                  {row.population === undefined ? (
                    <p className={`text-[10px] ${MUTED}`}>
                      Population needs a seed rate and acres.
                    </p>
                  ) : (
                    <MetricGauge
                      label={`Seed quantity${
                        row.unit === undefined
                          ? ''
                          : ` (${row.unit.replace(/\/ac(?:re)?$/i, '')})`
                      }`}
                      value={Math.round(row.population)}
                      max={Math.round(maxPopulation)}
                      unit=""
                    />
                  )}
                  {row.seedPopulation === undefined ? null : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Target population band:{' '}
                      {Math.round(
                        row.seedPopulation.band.minSeedsPerAcre,
                      ).toLocaleString('en-US')}
                      –
                      {Math.round(
                        row.seedPopulation.band.maxSeedsPerAcre,
                      ).toLocaleString('en-US')}{' '}
                      {row.seedPopulation.band.basis === 'planted'
                        ? 'seeded'
                        : 'final-stand'}{' '}
                      seeds/ac
                      {row.seedPopulation.plantedSeedsPerAcre == null
                        ? ''
                        : ` · catalog ${Math.round(
                            row.seedPopulation.plantedSeedsPerAcre,
                          ).toLocaleString('en-US')} seeds/ac`}
                      {row.seedPopulation.finalStandSeedsPerAcre == null
                        ? ''
                        : ` · final stand ${Math.round(
                            row.seedPopulation.finalStandSeedsPerAcre,
                          ).toLocaleString('en-US')} seeds/ac`}
                      {row.seedPopulation.accepted === false
                        ? ' · out of band'
                        : ''}
                    </p>
                  )}
                  {row.seedCountBasis === undefined ? null : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Seed chain:{' '}
                      {[
                        row.seedCountBasis.seedsPerPound === undefined
                          ? undefined
                          : `${row.seedCountBasis.seedsPerPound.toLocaleString('en-US')} seeds/lb`,
                        row.seedCountBasis.poundsPerBushel === undefined
                          ? undefined
                          : `${row.seedCountBasis.poundsPerBushel} lb/bu`,
                      ]
                        .filter(isDefined)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h4 className={HEAD}>Varieties</h4>
          {varieties.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              Not published - the crop catalog carries no variety rows.
            </p>
          ) : (
            <div className="space-y-2">
              {[...new Set(varieties.map((variety) => variety.cropId))]
                .sort((left, right) => left.localeCompare(right))
                .map((cropId) => {
                  const varietyRows = varieties.filter(
                    (entry) => entry.cropId === cropId,
                  );
                  const rate = seedRates.find(
                    (entry) => entry.cropId === cropId,
                  );
                  const acresByVariety = new Map<string, number>();
                  for (const row of rows) {
                    if (
                      row.cropId !== cropId ||
                      row.varietyId === undefined ||
                      row.acres === undefined
                    ) {
                      continue;
                    }
                    acresByVariety.set(
                      row.varietyId,
                      (acresByVariety.get(row.varietyId) ?? 0) + row.acres,
                    );
                  }
                  return (
                    <div key={cropId} className="space-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-2 text-xs">
                        <span className="font-medium">{titleCase(cropId)}</span>
                        {rate?.acres === undefined ? null : (
                          <span className={`tabular-nums ${MUTED}`}>
                            Seed needed for {round(rate.acres)} ac:{' '}
                            {round(rate.rate * rate.acres)}
                            {rate.unit === undefined
                              ? ''
                              : ` ${rate.unit.replace(/\/ac(?:re)?$/i, '')}`}
                          </span>
                        )}
                      </div>
                      <table className="w-full text-[10px] tabular-nums">
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th scope="col" className="py-0.5 pr-2 font-medium">
                              Variety
                            </th>
                            <th
                              scope="col"
                              className="py-0.5 pr-2 text-right font-medium"
                            >
                              Maturity
                            </th>
                            <th
                              scope="col"
                              className="py-0.5 pr-2 text-right font-medium"
                            >
                              Yield pot.
                            </th>
                            <th
                              scope="col"
                              className="py-0.5 pr-2 text-right font-medium"
                            >
                              Disease res.
                            </th>
                            <th
                              scope="col"
                              className="py-0.5 text-right font-medium"
                            >
                              Seed cost vs base
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {varietyRows.map((variety) => (
                            <tr
                              key={variety.id}
                              className="border-b border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-0.5 pr-2 text-left font-normal"
                              >
                                {variety.name}
                                {acresByVariety.get(variety.id) ===
                                undefined ? null : (
                                  <span className="ml-1 text-muted-foreground">
                                    · {round(acresByVariety.get(variety.id) ?? 0)}{' '}
                                    ac planted
                                    {rate === undefined
                                      ? ''
                                      : ` · seed ${round(
                                          rate.rate *
                                            (acresByVariety.get(variety.id) ??
                                              0),
                                        )}${
                                          rate.unit === undefined
                                            ? ''
                                            : ` ${rate.unit.replace(/\/ac(?:re)?$/i, '')}`
                                        }`}
                                  </span>
                                )}
                              </th>
                              <td className="py-0.5 pr-2 text-right">
                                {variety.maturityOffsetDays >= 0 ? '+' : ''}
                                {variety.maturityOffsetDays} d
                              </td>
                              <td className="py-0.5 pr-2 text-right">
                                {variety.yieldPotentialPct}%
                              </td>
                              <td className="py-0.5 pr-2 text-right">
                                {variety.diseaseResistancePct}%
                              </td>
                              <td className="py-0.5 text-right">
                                {variety.seedCostPremiumPct === 0
                                  ? 'base price'
                                  : `${variety.seedCostPremiumPct > 0 ? '+' : ''}${variety.seedCostPremiumPct}% ${
                                      variety.seedCostPremiumPct > 0
                                        ? 'dearer'
                                        : 'cheaper'
                                    }`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className={`text-[10px] ${MUTED}`}>
                        Seed cost vs base: a negative percentage is cheaper than
                        the base variety; a dollar delta is not published
                        because the base seed price is not in the slice.
                      </p>
                    </div>
                  );
                })}
              <p className={`text-[10px] ${MUTED}`}>
                A lot picker (quantity versus seed needed) and variety
                performance are Not published - seed and harvest lots do not
                carry a crop or variety binding to the dashboard.
              </p>
            </div>
          )}
        </section>

        <section>
          <h4 className={HEAD}>Spray label checks</h4>
          {scopedLabels.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              {selected === undefined
                ? 'No spray label records.'
                : `No spray label records for ${selected.id}.`}
            </p>
          ) : (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {scopedLabels.map((check, index) => {
                const entries = [
                  [
                    'PHI',
                    check.phiDays === undefined ? undefined : (
                      <Clock kind="phi" interval={check.phiDays} />
                    ),
                  ],
                  [
                    'REI',
                    check.reiHours === undefined ? undefined : (
                      <Clock kind="rei" unit="hour" interval={check.reiHours} />
                    ),
                  ],
                  [
                    'Buffer',
                    check.bufferM === undefined
                      ? undefined
                      : `${check.bufferM} m`,
                  ],
                  ['Resistance', check.resistanceMode],
                ] as const;
                return (
                  <li
                    key={`${check.id}-${index}`}
                    className="rounded border p-2 text-xs"
                  >
                    <p className="font-mono">{check.id}</p>
                    <ul className="mt-1 space-y-0.5">
                      {entries.map(([label, value]) =>
                        value === undefined ? null : (
                          <li
                            key={label}
                            className="flex items-baseline justify-between gap-2"
                          >
                            <span className={MUTED}>{label}</span>
                            <span className="tabular-nums">{value}</span>
                          </li>
                        ),
                      )}
                    </ul>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </CardContent>
    </Card>
  );
}

function NitrogenPlanner({
  views,
  orders,
}: {
  views: readonly NitrogenPlannerView[];
  orders?: readonly TurnContext['workOrders'][number][];
}) {
  if (views.length === 0) return null;
  return (
    <section>
      <h4 className={HEAD}>Nitrogen planner</h4>
      <ul className="space-y-1.5 text-xs">
        {views.map((row) => {
          const splitOrders = (orders ?? []).filter(
            (order) => order.fieldId === row.id,
          );
          const credits = (
            [
              ['residue', row.credits?.residueLbAc],
              ['cover', row.credits?.coverLbAc],
              ['legume', row.credits?.legumeLbAc],
              ['organic matter', row.credits?.organicMatterLbAc],
            ] as const
          ).flatMap(([label, value]) =>
            value === undefined ? [] : [`${label} ${round(value)}`],
          );
          const flux = [
            row.mineralisationKgHa,
            row.denitrificationKgHa,
            row.leachingKgHa,
          ].filter(isDefined);
          const pool = [
            row.soilNitrateKgHa === undefined
              ? undefined
              : `nitrate ${round(row.soilNitrateKgHa)}`,
            row.soilAmmoniumKgHa === undefined
              ? undefined
              : `ammonium ${round(row.soilAmmoniumKgHa)}`,
            row.activeOrganicNKgHa === undefined
              ? undefined
              : `organic ${round(row.activeOrganicNKgHa)}`,
            row.residueKgHa === undefined
              ? undefined
              : `residue ${round(row.residueKgHa)}`,
          ].filter(isDefined);
          return (
            <li key={row.id} className="space-y-1 rounded border p-2">
              <div className="flex flex-wrap items-baseline gap-2">
                <span>{fieldEntityLabel({ fieldId: row.id })}</span>
                {row.soilNitrogenLbAc === undefined ? null : (
                  <Badge variant="outline">
                    soil N {round(row.soilNitrogenLbAc)} lb/ac
                  </Badge>
                )}
              </div>
              {row.uptakeFraction === undefined ? null : (
                <>
                  <MetricGauge
                    label="N uptake"
                    value={Math.round(row.uptakeFraction * 100)}
                    max={100}
                    unit="%"
                    tone={
                      row.uptakeStatus === 'deficient' ? 'warning' : 'default'
                    }
                  />
                  {row.uptakeStatus === undefined ? null : (
                    <Badge variant="outline">{row.uptakeStatus}</Badge>
                  )}
                </>
              )}
              {row.actualUptakeKgHa === undefined ||
              row.potentialUptakeKgHa === undefined ? null : (
                <p className={`tabular-nums ${MUTED}`}>
                  Uptake {round(row.actualUptakeKgHa)} of{' '}
                  {round(row.potentialUptakeKgHa)} kg/ha potential
                </p>
              )}
              {pool.length === 0 ? null : (
                <p className={`tabular-nums ${MUTED}`}>
                  Soil pool kg/ha · {pool.join(' · ')}
                </p>
              )}
              {row.notMeasured === undefined ||
              row.notMeasured.length === 0 ? null : (
                <p className={`text-[11px] ${MUTED}`}>
                  Not measured:{' '}
                  {row.notMeasured
                    .map((entry) => `${entry.analyte} (${entry.reason})`)
                    .join(' · ')}
                </p>
              )}
              {row.mrtn === undefined ? null : (
                <p className="tabular-nums">
                  MRTN {row.mrtn.lowLbAc}–{row.mrtn.highLbAc} lb N/ac · apply{' '}
                  {row.mrtn.rateLbAc} lb/ac after{' '}
                  {titleCase(row.mrtn.previousCropId)}
                </p>
              )}
              {row.mrtn?.previousCropId === 'soybean' ? (
                <p className={`tabular-nums ${MUTED}`}>
                  No legume N credit after soybean: the credit only follows a
                  different legume crop.
                </p>
              ) : null}
              {credits.length === 0 ? null : (
                <p className={`tabular-nums ${MUTED}`}>
                  Credits
                  {row.credits?.totalLbAc === undefined
                    ? ''
                    : ` ${round(row.credits.totalLbAc)} lb N/ac`}{' '}
                  · {credits.join(' · ')}
                </p>
              )}
              {flux.length === 0 ? null : (
                <div className="tabular-nums">
                  <p className={MUTED}>Daily N flux kg/ha today</p>
                  <dl className="grid grid-cols-2 gap-x-3">
                    {row.mineralisationKgHa === undefined ? null : (
                      <>
                        <dt className="text-success">Mineralisation +</dt>
                        <dd className="text-right">
                          {round(row.mineralisationKgHa)}
                        </dd>
                      </>
                    )}
                    {row.denitrificationKgHa === undefined ? null : (
                      <>
                        <dt className="text-warning">Denitrification −</dt>
                        <dd className="text-right">
                          {round(row.denitrificationKgHa)}
                        </dd>
                      </>
                    )}
                    {row.leachingKgHa === undefined ? null : (
                      <>
                        <dt className="text-warning">Leaching −</dt>
                        <dd className="text-right">
                          {round(row.leachingKgHa)}
                        </dd>
                      </>
                    )}
                  </dl>
                  {row.leachingKgHa === undefined || row.leachingKgHa <= 0 ? null : (
                    <p className="text-warning">
                      N is leaving the root zone; a split application keeps it
                      for peak demand.
                    </p>
                  )}
                </div>
              )}
              {row.fertilizerPriceCentsPerLb === undefined ? null : (
                <p className="tabular-nums">
                  N price {money(row.fertilizerPriceCentsPerLb)}/lb
                  {row.mrtnCostCents === undefined
                    ? ''
                    : ` · MRTN rate ≈ ${money(row.mrtnCostCents)}/ac (estimate)`}
                </p>
              )}
              {row.projectedGrainProteinPct === undefined ? null : (
                <p className="tabular-nums">
                  Projected grain protein{' '}
                  {row.projectedGrainProteinPct.toFixed(2)}%
                  {row.maltingProteinBandPct === undefined
                    ? ''
                    : ` · malting band ${row.maltingProteinBandPct[0]}–${row.maltingProteinBandPct[1]}%`}
                </p>
              )}
              {splitOrders.length === 0 ? null : (
                <div className={`tabular-nums ${MUTED}`}>
                  {splitOrders.map((order) => {
                    const factor = order.splitStaging?.efficacyFactor;
                    const warnings = order.splitStaging?.warnings ?? [];
                    return (
                      <p key={order.id}>
                        Split N ({titleCase(order.status)}):{' '}
                        {factor === undefined
                          ? 'efficacy not published'
                          : `${Math.round(factor * 100)}% N held`}
                        {order.splitStaging?.note === undefined
                          ? ''
                          : ` · ${order.splitStaging.note.replace(/_/g, ' ')}`}
                        {warnings.length === 0
                          ? ''
                          : ` · ${warnings.join('; ').replace(/_/g, ' ')}`}
                      </p>
                    );
                  })}
                </div>
              )}
              <p className={`text-[10px] ${MUTED}`}>
                Soil N is the engine&apos;s reading; MRTN and credits are
                advisory. Split staging is decided in the fertilize work order
                and its preview reports the split discount.
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function FieldPerformanceCard({ context }: { context: TurnContext }) {
  const lots = harvestLots(context.records);
  const lotsById = new Map(lots.map((lot) => [lot.id, lot]));
  const residueByField = new Map<string, number>();
  for (const raw of context.fields) {
    const row = asRecord(raw);
    const id =
      typeof row['id'] === 'string'
        ? row['id']
        : typeof row['fieldId'] === 'string'
          ? row['fieldId']
          : undefined;
    const residue = row['residueKgHa'];
    if (id !== undefined && typeof residue === 'number') {
      residueByField.set(id, residue);
    }
  }
  const stoneByField = new Map<
    string,
    { load: number; limit?: number; bruisePct?: number }
  >();
  for (const raw of context.fields) {
    const row = asRecord(raw);
    const id =
      typeof row['id'] === 'string'
        ? row['id']
        : typeof row['fieldId'] === 'string'
          ? row['fieldId']
          : undefined;
    const load = row['stoneLoad'];
    if (id === undefined || typeof load !== 'number') continue;
    stoneByField.set(id, {
      load,
      ...(typeof row['stoneCeiling'] === 'number'
        ? { limit: row['stoneCeiling'] }
        : {}),
      ...(typeof row['stoneBruiseRiskPct'] === 'number'
        ? { bruisePct: row['stoneBruiseRiskPct'] }
        : {}),
    });
  }
  const attribution = attributeLosses({
    lots,
    records: context.records,
    alerts: context.alerts,
  });
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Field performance</h3>
          <p className={`text-xs ${MUTED}`}>
            Harvest lots and attributed causes per field.
          </p>
        </div>
        <p className={`text-xs ${MUTED}`}>
          Attribution names linked causes; it is not a final loss number.
        </p>
        {attribution.length === 0 ? (
          <p className={`py-2 text-center text-sm ${MUTED}`}>
            No field-linked harvest lots or loss factors reported.
          </p>
        ) : (
          <div className="space-y-2">
            {attribution.map((row) => (
              <section
                key={row.fieldId}
                aria-label={`Field performance for ${row.fieldId}`}
                className="rounded border p-2"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs">
                    {fieldEntityLabel({ fieldId: row.fieldId })}
                  </span>
                  <span className={`text-[10px] ${MUTED}`}>
                    {row.lotIds.length} lot
                    {row.lotIds.length === 1 ? '' : 's'} · {row.factors.length}{' '}
                    factor
                    {row.factors.length === 1 ? '' : 's'}
                  </span>
                  {row.reportedLossPct === undefined ? null : (
                    <Badge variant="outline" className="ml-auto">
                      ~{round(row.reportedLossPct)}% reported loss · estimate
                    </Badge>
                  )}
                  {residueByField.get(row.fieldId) === undefined ? null : (
                    <Badge
                      variant="outline"
                      className={row.reportedLossPct === undefined ? 'ml-auto' : undefined}
                    >
                      residue {round(residueByField.get(row.fieldId) ?? 0)} kg/ha
                    </Badge>
                  )}
                  {stoneByField.get(row.fieldId) === undefined ? null : (
                    <Badge
                      variant={
                        stoneByField.get(row.fieldId)?.bruisePct !== undefined &&
                        (stoneByField.get(row.fieldId)?.bruisePct ?? 0) >= 10
                          ? 'destructive'
                          : 'outline'
                      }
                    >
                      stone load {stoneByField.get(row.fieldId)?.load}
                      {stoneByField.get(row.fieldId)?.limit === undefined
                        ? ''
                        : ` of ${stoneByField.get(row.fieldId)?.limit}`}
                      {stoneByField.get(row.fieldId)?.bruisePct === undefined
                        ? ''
                        : ` · bruise ${stoneByField.get(row.fieldId)?.bruisePct}%`}
                    </Badge>
                  )}
                </div>
                {row.lotIds.length === 0 ? (
                  <p className={`mt-1 text-[10px] ${MUTED}`}>
                    No harvest lots linked.
                  </p>
                ) : (
                  <div className="mt-1 overflow-auto">
                    <table className="w-full text-[11px] tabular-nums">
                      <caption className="sr-only">
                        Harvest lots for {row.fieldId}
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-0.5 font-medium">
                            Lot
                          </th>
                          <th scope="col" className="py-0.5 font-medium">
                            Product
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Quantity
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Grade
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Moisture
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {row.lotIds.map((lotId) => {
                          const lot = lotsById.get(lotId);
                          return (
                            <tr
                              key={lotId}
                              className="border-b border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-0.5 text-left font-mono font-normal"
                              >
                                {lotId}
                              </th>
                              <td className="py-0.5">
                                {lot?.productId ?? (
                                  <span className={MUTED}>not reported</span>
                                )}
                              </td>
                              <td className="py-0.5 text-right">
                                {lot?.quantity === undefined ? (
                                  <span className={MUTED}>not reported</span>
                                ) : (
                                  `${round(lot.quantity)}${
                                    lot.unit === undefined ? '' : ` ${lot.unit}`
                                  }`
                                )}
                              </td>
                              <td className="py-0.5 text-right">
                                {lot?.grade ?? (
                                  <span className={MUTED}>not reported</span>
                                )}
                              </td>
                              <td className="py-0.5 text-right">
                                {lot?.moisturePct === undefined ? (
                                  <span className={MUTED}>not reported</span>
                                ) : (
                                  `${round(lot.moisturePct)}%`
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {row.factors.length === 0 ? (
                  <p className={`mt-1 text-[10px] ${MUTED}`}>
                    No attributed factors.
                  </p>
                ) : (
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {row.factors.map((factor) => (
                      <li
                        key={`${factor.id}:${factor.factor}`}
                        className="rounded border px-1.5 py-0.5 text-[10px]"
                      >
                        <span className="uppercase tracking-wide opacity-70">
                          {factor.kind}
                        </span>{' '}
                        <span className="font-medium">{factor.factor}</span>
                        {factor.value === undefined ? null : (
                          <span className="tabular-nums">
                            {' '}
                            {factor.value}
                            {factor.unit === undefined ? '' : ` ${factor.unit}`}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function CropDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [seasonOpen, setSeasonOpen] = useState(false);
  const [fieldId, setFieldId] = useState<string | undefined>();

  const rows = fieldRows(context);
  const names = new Map<string, string>();
  for (const entry of context.crops) {
    const crop = asRecord(entry);
    const cropId = crop['cropId'];
    if (typeof cropId === 'string')
      names.set(
        cropId,
        typeof crop['name'] === 'string' ? crop['name'] : titleCase(cropId),
      );
  }
  const planted = rows.filter((row) => row.cropId !== undefined);
  const plantedAcres = planted.reduce((sum, row) => sum + (row.acres ?? 0), 0);
  const distinctCrops = new Set(planted.map((row) => row.cropId)).size;
  const rotation = new Map<string, Row[]>();
  for (const row of rows) {
    const key = row.cropId ?? 'fallow';
    rotation.set(key, [...(rotation.get(key) ?? []), row]);
  }
  const activeField = rows.find((row) => row.id === fieldId) ?? rows[0];
  const activeCropId = activeField?.cropId;
  const activeCropEntry =
    activeCropId === undefined
      ? undefined
      : context.crops.find(
          (entry) => asRecord(entry)['cropId'] === activeCropId,
        );
  const readiness =
    activeField === undefined
      ? undefined
      : harvestReadiness(activeField.raw, activeCropEntry);
  const activePhiRaw = asRecord(activeField?.raw['phiClock']);
  const activePhiOpensInDays =
    typeof activePhiRaw['opensInDays'] === 'number'
      ? activePhiRaw['opensInDays']
      : undefined;
  const activePhiProduct =
    typeof activePhiRaw['productId'] === 'string'
      ? activePhiRaw['productId']
      : undefined;
  const activePhiDays =
    typeof activePhiRaw['phiDays'] === 'number'
      ? activePhiRaw['phiDays']
      : undefined;
  const activePhiOpensDay =
    typeof activePhiRaw['opensDay'] === 'number'
      ? activePhiRaw['opensDay']
      : undefined;
  const activeHandling =
    activeCropEntry === undefined
      ? undefined
      : cropHandlingProfile(activeCropEntry);
  const activeHarvestWindow = (() => {
    const harvest = asRecord(asRecord(activeCropEntry)['harvestWindow']);
    return dateWindow(harvest['window']);
  })();
  const activeHistory =
    activeField === undefined
      ? undefined
      : fieldHistoryRow(context.desks?.crop?.fieldHistory, activeField.id);
  const activeSeasonRows =
    activeHistory === undefined
      ? []
      : (activeHistory.seasonRows ??
        activeHistory.seasons.map((cropId): FieldSeasonRow => ({ cropId })));
  const activeGapYears = activeHistory?.gapYears ?? [];
  const rotationTimelineRows = [
    ...activeSeasonRows.map((season) => ({
      kind: 'season' as const,
      yearIndex: season.yearIndex,
      season,
    })),
    ...activeGapYears.map((yearIndex) => ({
      kind: 'gap' as const,
      yearIndex,
      season: undefined,
    })),
  ].sort((left, right) => {
    if (left.yearIndex === undefined) return 1;
    if (right.yearIndex === undefined) return -1;
    return left.yearIndex - right.yearIndex;
  });
  const lossLines =
    activeField === undefined
      ? []
      : lossExplanations(context.alerts, activeField.id);
  const bins = binStrip(context.desks?.storage?.lots ?? []);
  const rotationDesk = context.desks?.crop?.rotation;
  const guides = context.crops.map((entry) => ({
    guide: cropGuide(entry),
    entry,
  }));
  const plantAction =
    actions.find(
      (a) => a.available && /plant/i.test(`${a.toolName} ${a.id}`),
    ) ?? actions.find((a) => /plant/i.test(`${a.toolName} ${a.id}`));
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of context.records) {
    if (!KIND.test(record.kind)) continue;
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;
  const recordFields: Fact[] = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const pausedHarvests = context.workOrders.filter(
    (order) =>
      /harvest/i.test(order.operation ?? '') &&
      /paused/i.test(order.status ?? ''),
  );
  const live = selected === undefined ? [] : liveMetricsFor(selected, context);
  const quickActions = actions
    .filter((action) => TOOL.test(`${action.toolName} ${action.description}`))
    .sort(
      (l, r) =>
        Number(r.available) - Number(l.available) ||
        l.label.localeCompare(r.label),
    )
    .slice(0, 16);
  const cropTerms = ['cherry', 'chill', 'biennial', 'bloom-window', 'frost']
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Crop desk</h2>
          <p className="text-sm text-muted-foreground">
            Enterprises, rotations, and stands across the farm.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip label="Crop enterprises" value={context.crops.length} />
          <Chip label="Planted fields" value={planted.length} />
          <Chip label="Planted acres" value={round(plantedAcres)} />
          <Chip label="Distinct crops" value={distinctCrops} />
          <Chip
            label="GDD to next phase"
            value={gddToNextPhase(context, rows)}
          />
        </div>
      </div>

      {cropTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {cropTerms.map((term) => (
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

      {pausedHarvests.length === 0 ? null : (
        <div className="rounded border border-warning/50 bg-warning/10 p-2 text-xs">
          <p className="font-medium">Harvest paused</p>
          <ul className="mt-1 space-y-0.5">
            {pausedHarvests.map((order) => (
              <li key={order.id} className="flex flex-wrap gap-2">
                <span className="font-mono">{order.id}</span>
                {order.fieldId === undefined ? null : (
                  <span className="font-mono">{order.fieldId}</span>
                )}
                <span className="text-warning">
                  {order.pausedReason ?? 'blocking cause not published'}
                </span>
                <span className={MUTED}>
                  next: fix the cause and resume from the Work Orders desk
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {seasonOpen ? (
        <CropSeasonWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setSeasonOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setSeasonOpen(true)}>
            Guided season
          </Button>
        </div>
      )}

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Rotation checker</h3>
          {rotationDesk === undefined ? (
            <p className={`text-xs ${MUTED}`}>
              Not published - the crop rotation slice is not in this turn.
            </p>
          ) : (
            <>
              <p className={`text-xs ${MUTED}`}>
                {rotationDesk.fieldCount} field
                {rotationDesk.fieldCount === 1 ? '' : 's'} in the mix · next
                step {toolCapabilityLabel(rotationDesk.enablingTool)}
                {rotationDesk.truncated === true
                  ? ' · the crop list is capped'
                  : ''}
              </p>
              <div className="flex flex-wrap gap-1">
                {rotationDesk.crops.length === 0 ? (
                  <span className={`text-xs ${MUTED}`}>
                    No crops in the rotation mix.
                  </span>
                ) : (
                  rotationDesk.crops.map((cropId) => (
                    <Badge key={cropId} variant="outline">
                      {names.get(cropId) ?? titleCase(cropId)}
                    </Badge>
                  ))
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Crop catalog</h3>
          {context.crops.some((entry) =>
            /corn|maize/i.test(String(asRecord(entry)['cropId'] ?? '')),
          ) ? null : (
            <p className="rounded border border-dashed p-2 text-xs text-muted-foreground">
              No corn on the farm yet. Corn appears here after you plant it in a
              field; its stand, nitrogen planner and harvest window then fill
              in.
            </p>
          )}
          {context.crops.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No crops in the catalog.
            </p>
          ) : (
            <>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {context.crops.map((entry, index) => (
                  <CropCard
                    key={index}
                    entry={entry}
                    plantAction={plantAction}
                    onOpenAction={onOpenAction}
                  />
                ))}
              </div>
              <div className="overflow-auto">
                <table className="w-full text-[11px] tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Crops side by side; windows are the catalog windows
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Crop
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Planting window
                      </th>
                      <th scope="col" className="py-1 font-medium">
                        Optimal window
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Maturity (GDD)
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Stand life
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {context.crops.map((entry, index) => {
                      const crop = asRecord(entry);
                      const guide = cropGuide(entry);
                      const windows = plantingWindows(entry);
                      const maturity = crop['daysToMaturity'];
                      const standLife = crop['standLifeYears'];
                      return (
                        <tr
                          key={`compare-${index}`}
                          className="border-b border-border/50"
                        >
                          <th scope="row" className="py-1 text-left font-normal">
                            {guide?.name ??
                              titleCase(String(crop['cropId'] ?? 'crop'))}
                          </th>
                          <td className="py-1">
                            {plantingWindowText(windows.window) ?? (
                              <span className={MUTED}>not published</span>
                            )}
                            {(() => {
                              const days = calendarWindowRunDays(
                                windows.window,
                              );
                              return days === undefined ? null : (
                                <WorkWindowStrip
                                  id={`planting-window-${String(crop['cropId'] ?? index)}`}
                                  kind="planting"
                                  label={`${guide?.name ?? titleCase(String(crop['cropId'] ?? 'crop'))} planting`}
                                  startDay={days.startDay}
                                  endDay={days.endDay}
                                  currentDay={context.session.day}
                                />
                              );
                            })()}
                          </td>
                          <td className="py-1">
                            {plantingWindowText(windows.optimal) ?? (
                              <span className={MUTED}>not published</span>
                            )}
                          </td>
                          <td className="py-1 text-right">
                            {typeof maturity === 'number'
                              ? `${Math.round(maturity)} GDD`
                              : 'not published'}
                          </td>
                          <td className="py-1 text-right">
                            {typeof standLife === 'number'
                              ? `${standLife} yr`
                              : 'Annual'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Crop guide</h3>
            <p className={`text-xs ${MUTED}`}>
              Catalog traits reported for each crop.
            </p>
          </div>
          {guides.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No crops in the catalog.
            </p>
          ) : (
            <ul className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {guides.map(({ guide, entry }, index) => (
                <li
                  key={`${guide.name}-${index}`}
                  className="rounded border p-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{guide.name}</span>
                    {guide.category === undefined ? null : (
                      <Badge variant="outline">
                        {titleCase(guide.category)}
                      </Badge>
                    )}
                  </div>
                  <dl className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
                    {guide.daysToMaturity === undefined ? null : (
                      <Meta
                        label="Maturity (GDD)"
                        value={`${Math.round(guide.daysToMaturity)} GDD`}
                      />
                    )}
                    {guide.seedRate === undefined ? null : (
                      <Meta label="Seed rate" value={guide.seedRate} />
                    )}
                    {guide.standLifeYears === undefined ? null : (
                      <Meta
                        label="Stand life"
                        value={`${guide.standLifeYears} yr`}
                      />
                    )}
                  </dl>
                  <ProduceGuideCard
                    entry={entry}
                    guide={guide}
                    lots={context.desks?.storage?.lots ?? []}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Rotation &amp; calendar</h3>
            <p className={`text-xs ${MUTED}`}>
              {planted.length} planted · {rows.length - planted.length} fallow
            </p>
          </div>
          {rows.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No fields reported. Why rotate: a break between host crops cuts
              soilborne disease and nematode pressure, and a legume predecessor
              banks nitrogen for the following crop.
            </p>
          ) : (
            <div className="space-y-1.5">
              {[...rotation.entries()].map(([key, entries]) => (
                <div key={key} className="rounded border p-2">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge variant={key === 'fallow' ? 'outline' : 'secondary'}>
                      {key === 'fallow'
                        ? 'Fallow'
                        : (names.get(key) ?? titleCase(key))}
                    </Badge>
                    <span className={MUTED}>
                      {entries.length} field(s) ·{' '}
                      {round(entries.reduce((s, r) => s + (r.acres ?? 0), 0))}{' '}
                      ac
                    </span>
                  </div>
                  <ul className="flex flex-wrap gap-1">
                    {entries.map((row) => (
                      <li
                        key={row.id}
                        className="flex items-baseline gap-1.5 rounded bg-muted/40 px-2 text-xs"
                      >
                        <span className="font-mono">{row.id}</span>
                        <span className={MUTED}>
                          {row.stage === undefined
                            ? 'no stage'
                            : titleCase(row.stage)}
                        </span>
                        <span className="tabular-nums">
                          {row.acres === undefined
                            ? '—'
                            : `${round(row.acres)} ac`}
                        </span>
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
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Field conditions</h3>
            <p className={`text-xs ${MUTED}`}>
              Stress chips and rotation hints from the current field report.
            </p>
          </div>
          {rows.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No fields reported.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((row) => {
                const chips = fieldStress(row.raw);
                const risks = fieldRisk(row.raw);
                const gddCurve = gddCurveOf(row.raw);
                const drydown = drydownSeriesOf(row.raw);
                const hint = rotationHint(
                  row.raw,
                  context.records,
                  context.crops,
                );
                const history = fieldHistoryRow(
                  context.desks?.crop?.fieldHistory,
                  row.id,
                );
                const active = activeField?.id === row.id;
                return (
                  <div
                    key={row.id}
                    className={`rounded border p-2 ${active ? 'border-primary' : ''}`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFieldId(row.id)}
                        className="font-mono text-xs hover:underline"
                      >
                        {row.id}
                      </button>
                      {row.cropId === undefined ? null : (
                        <Badge variant="secondary">
                          {names.get(row.cropId) ?? titleCase(row.cropId)}
                        </Badge>
                      )}
                      {row.acres === undefined ? null : (
                        <span className={`ml-auto text-[10px] ${MUTED}`}>
                          {round(row.acres)} ac
                        </span>
                      )}
                    </div>
                    {chips.length === 0 ? (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        No stress values reported.
                      </p>
                    ) : (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {chips.map((chip) => (
                          <StressChipView
                            key={`${chip.label}-${chip.value}`}
                            chip={chip}
                          />
                        ))}
                      </div>
                    )}
                    {risks.length === 0 ? null : (
                      <div
                        className="mt-1 flex flex-wrap gap-1"
                        aria-label={`Risk strip for ${row.id}`}
                      >
                        {risks.map((chip) => (
                          <RiskChipView key={chip.id} chip={chip} />
                        ))}
                      </div>
                    )}
                    {gddCurve === undefined ? null : (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        GDD curve {gddCurve.accruedGdd} / {gddCurve.targetGdd}
                        {gddCurve.dailyDemandGdd === undefined
                          ? ''
                          : ` · ~${gddCurve.dailyDemandGdd} GDD/day`}
                        {gddCurve.stages.length === 0
                          ? ''
                          : ` · ${gddCurve.stages
                              .map((stage) => `${stage.stage} ${stage.gdd}`)
                              .join(' → ')}`}
                      </p>
                    )}
                    {drydown === undefined ? null : (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        Drydown {drydown.todayMoisturePct}% today · equilibrium{' '}
                        {drydown.equilibriumPct}%
                        {drydown.safeStorageMaxPct === undefined
                          ? ''
                          : ` · safe ${drydown.safeStorageMinPct ?? '?'}-${drydown.safeStorageMaxPct}%`}
                        {drydown.drydownPctPerDay === undefined
                          ? ''
                          : ` · ${drydown.drydownPctPerDay}%/day`}
                        {drydown.series.length <= 1
                          ? ''
                          : ` · ${drydown.series
                              .map(
                                (point) =>
                                  `d${point.dayOffset} ${point.moisturePct}%`,
                              )
                              .join(' → ')}`}
                      </p>
                    )}
                    {hint === undefined ? null : (
                      <p className="mt-1 text-[10px]">
                        After <span className="font-medium">{hint.after}</span>
                        {hint.note === undefined ? null : (
                          <span className={MUTED}> · {hint.note}</span>
                        )}
                      </p>
                    )}
                    {history === undefined ? null : (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        History {history.seasons.join(' → ') || 'none'} ·{' '}
                        {history.distinctCrops} crops
                        {history.diversityIndex === undefined
                          ? ''
                          : ` · diversity ${Math.round(history.diversityIndex * 100)}%`}
                      </p>
                    )}
                    {asRecord(row.raw)['plowRequiredNext'] === true ? (
                      <p className="mt-1 text-[11px] text-warning">
                        Next-season plow required before planting.
                      </p>
                    ) : null}
                    {typeof asRecord(row.raw)['waterStressKy'] === 'number' &&
                    (asRecord(row.raw)['waterStressKy'] as number) > 0 ? (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        Water stress response Ky{' '}
                        {String(asRecord(row.raw)['waterStressKy'])}
                        {typeof asRecord(row.raw)['waterStressKyStage'] ===
                        'string'
                          ? ` · ${String(asRecord(row.raw)['waterStressKyStage'])} stage`
                          : ''}
                        {asRecord(row.raw)['waterStressKyStageFallback'] === true
                          ? ' · stage fallback'
                          : ''}
                        .
                      </p>
                    ) : null}
                    {history?.rotation === undefined ? null : (
                      <p
                        className={`mt-1 text-[10px] ${
                          history.rotation.rejected ? 'text-destructive' : MUTED
                        }`}
                      >
                        Rotation {rotationVerdictLabel(history.rotation)}
                        {history.rotation.penaltyFactor === undefined
                          ? ''
                          : ` · ×${history.rotation.penaltyFactor.toFixed(2)}`}
                        {history.rotation.reasons[0] === undefined
                          ? ''
                          : ` · ${history.rotation.reasons[0]}`}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Rotation timeline</h3>
            <p className={`text-xs ${MUTED}`}>
              One labelled model: the engine rotation verdict for the selected
              field.
            </p>
          </div>
          {activeField === undefined || activeHistory === undefined ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              {activeField === undefined
                ? 'No field selected.'
                : 'No crop history published for this field.'}
            </p>
          ) : (
            <div className="space-y-2 rounded border p-2 text-xs">
              <table className="w-full text-left tabular-nums">
                <caption className="sr-only">
                  Crop history for {activeField.id}
                </caption>
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th scope="col" className="py-0.5 font-medium">
                      Year
                    </th>
                    <th scope="col" className="py-0.5 font-medium">
                      Crop
                    </th>
                    <th scope="col" className="py-0.5 text-right font-medium">
                      Yield / acre (settled)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rotationTimelineRows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className={MUTED}>
                        No season rows reported.
                      </td>
                    </tr>
                  ) : (
                    rotationTimelineRows.map((entry, index) =>
                      entry.kind === 'gap' ? (
                        <tr
                          key={`gap-${entry.yearIndex ?? index}`}
                          className="border-b border-border/50"
                        >
                          <td className="py-0.5">
                            {entry.yearIndex ?? 'not reported'}
                          </td>
                          <td className={`py-0.5 ${MUTED}`}>
                            no crop recorded (gap year)
                          </td>
                          <td className="py-0.5 text-right">—</td>
                        </tr>
                      ) : (
                        <tr
                          key={`${entry.season.cropId}-${index}`}
                          className="border-b border-border/50"
                        >
                          <td className="py-0.5">
                            {entry.season.yearIndex ?? 'not reported'}
                          </td>
                          <td className="py-0.5">
                            {names.get(entry.season.cropId) ??
                              titleCase(entry.season.cropId)}
                          </td>
                          <td className="py-0.5 text-right">
                            {entry.season.yieldPerAcre === undefined
                              ? 'not reported'
                              : round(entry.season.yieldPerAcre)}
                          </td>
                        </tr>
                      ),
                    )
                  )}
                </tbody>
              </table>
              {activeHistory.diversityIndex === undefined ? null : (
                <MetricGauge
                  label={`Crop diversity · ${activeHistory.distinctCrops} crop(s)`}
                  value={Math.round(activeHistory.diversityIndex * 100)}
                  max={100}
                  unit="%"
                />
              )}
              {activeHistory.rotation === undefined ? (
                <p className={MUTED}>
                  No next-crop rotation verdict published.
                </p>
              ) : (
                <div className="space-y-0.5">
                  <p>
                    Next{' '}
                    <span className="font-medium">
                      {names.get(activeHistory.rotation.cropId) ??
                        titleCase(activeHistory.rotation.cropId)}
                    </span>{' '}
                    · {rotationVerdictLabel(activeHistory.rotation)}
                    {activeHistory.rotation.penaltyFactor === undefined
                      ? ''
                      : ` · ×${activeHistory.rotation.penaltyFactor.toFixed(2)}`}
                    {activeHistory.rotation.consecutiveYears === undefined
                      ? ''
                      : ` · ${activeHistory.rotation.consecutiveYears} consecutive year(s)`}
                    {activeHistory.rotation.requiredIntervalYears === undefined
                      ? ''
                      : ` · interval ${activeHistory.rotation.requiredIntervalYears} yr`}
                  </p>
                  {activeHistory.rotation.reasons.length === 0 ? null : (
                    <ul className="space-y-0.5">
                      {activeHistory.rotation.reasons.map((reason) => (
                        <li key={reason} className="text-warning">
                          • {reason}
                        </li>
                      ))}
                    </ul>
                  )}
                  {activeHistory.rotation.advice === undefined ? null : (
                    <p className={MUTED}>{activeHistory.rotation.advice}</p>
                  )}
                  {activeHistory.rotation.waitUntilYearIndex === undefined &&
                  activeHistory.rotation.alternativeCropId === undefined ? null : (
                    <p className={MUTED}>
                      {activeHistory.rotation.waitUntilYearIndex === undefined
                        ? ''
                        : `Wait until year ${activeHistory.rotation.waitUntilYearIndex + 1}`}
                      {activeHistory.rotation.alternativeCropId === undefined
                        ? ''
                        : `${activeHistory.rotation.waitUntilYearIndex === undefined ? '' : ' · '}or plant ${titleCase(activeHistory.rotation.alternativeCropId.replace(/_/g, ' '))} instead`}
                      .
                    </p>
                  )}
                  <p className={MUTED}>
                    Sclerotinia host group: dry bean, sunflower, canola and cut
                    flowers share soilborne sclerotinia inoculum, so plan a
                    three-year break between any of them.
                  </p>
                </div>
              )}
              <p className={MUTED}>
                The field chip reads this same verdict. Per-year penalty in
                bushels and dollars, and the legume N credit ledger, are not
                published in this view.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Stone and weed pass planner</h3>
            <p className={`text-xs ${MUTED}`}>
              Stone load against tolerance, weed window and crop-injury risk.
            </p>
          </div>
          <FieldPassPlanner
            fields={context.fields}
            today={context.session.day}
            onOpen={(id, prefill) => onOpenAction(id, prefill)}
          />
        </CardContent>
      </Card>

      <FieldStandCard
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <WinterWheatCard context={context} />

      <NurseryCard context={context} onOpenAction={onOpenAction} />

      <FieldPerformanceCard context={context} />

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">Harvest readiness</h3>
            {activeField === undefined ? null : (
              <Badge variant="outline" className="ml-auto font-mono">
                {activeField.id}
              </Badge>
            )}
          </div>
          {activeField === undefined || readiness === undefined ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              {rows.length === 0 ? 'No fields reported.' : 'No field selected.'}
            </p>
          ) : (
            <div className="rounded border p-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={readiness.ready ? 'secondary' : 'outline'}>
                  {readiness.ready ? 'Ready' : 'Not ready'}
                </Badge>
                {activeField.stage === undefined ? null : (
                  <span className={`text-[10px] ${MUTED}`}>
                    Stage {activeField.stage}
                  </span>
                )}
                {activeField.standAgeYears === undefined &&
                activeField.cutIndex === undefined ? null : (
                  <span className={`text-[10px] ${MUTED}`}>
                    {activeField.standAgeYears === undefined
                      ? ''
                      : `Stand year ${activeField.standAgeYears}`}
                    {activeField.cutIndex === undefined
                      ? ''
                      : `${activeField.standAgeYears === undefined ? '' : ' · '}Cut ${activeField.cutIndex}${
                          activeField.expectedCutsPerYear === undefined
                            ? ''
                            : ` of ${activeField.expectedCutsPerYear}`
                        }`}
                    {activeField.forageStage === undefined
                      ? ''
                      : ` · ${activeField.forageStage}`}
                  </span>
                )}
              </div>
              {activePhiOpensInDays === undefined ? null : (
                <p className="mt-1 text-[11px] text-destructive">
                  Pre-harvest interval: {activePhiProduct ?? 'the last spray'}{' '}
                  keeps harvest shut for {activePhiOpensInDays} more day
                  {activePhiOpensInDays === 1 ? '' : 's'}
                  {activePhiOpensDay === undefined
                    ? ''
                    : ` (opens day ${activePhiOpensDay})`}
                  {activePhiDays === undefined
                    ? ''
                    : ` · ${activePhiDays}-day PHI`}
                  .
                </p>
              )}
              {readiness.moisture === undefined ? null : (
                <div className="mt-1">
                  <MetricGauge
                    label={`Moisture${readiness.moisture.estimate ? ' (estimate)' : ''}`}
                    value={readiness.moisture.valuePct}
                    max={Math.max(
                      readiness.moisture.valuePct,
                      readiness.moisture.severeMoisturePct ?? 0,
                      readiness.moisture.idealHarvest?.max ?? 0,
                      1,
                    )}
                    unit="%"
                    estimate={readiness.moisture.estimate}
                    {...(readiness.moisture.safeStorage === undefined
                      ? {}
                      : { target: readiness.moisture.safeStorage.max })}
                    tone={
                      readiness.moisture.severeMoisturePct !== undefined &&
                      readiness.moisture.valuePct >
                        readiness.moisture.severeMoisturePct
                        ? 'danger'
                        : readiness.moisture.safeStorage !== undefined &&
                            readiness.moisture.valuePct >
                              readiness.moisture.safeStorage.max
                          ? 'warning'
                          : 'default'
                    }
                  />
                  <p className={`text-[10px] ${MUTED}`}>
                    {readiness.moisture.safeStorage === undefined
                      ? 'Safe-storage band not published.'
                      : `Safe storage ${readiness.moisture.safeStorage.min}-${readiness.moisture.safeStorage.max}%`}
                    {readiness.moisture.idealHarvest === undefined
                      ? ''
                      : ` · market ${readiness.moisture.idealHarvest.min}-${readiness.moisture.idealHarvest.max}%`}
                    {readiness.moisture.severeMoisturePct === undefined
                      ? ''
                      : ` · severe gate ${readiness.moisture.severeMoisturePct}%`}
                  </p>
                  <p className={`text-[10px] ${MUTED}`}>
                    {readiness.moisture.dryingGatePct === undefined
                      ? 'Elevator drying gate: Not published for this crop.'
                      : `Elevator drying gate ${readiness.moisture.dryingGatePct}%: above it the load is dried (fee and shrink apply), at or below it it is accepted as-is.`}
                    {' '}
                    {activeHandling?.drydownPctPerDay === undefined
                      ? 'Field drydown: Not published - a drydown projection cannot be drawn.'
                      : `Field drydown ${activeHandling.drydownPctPerDay}%/day (estimate).`}
                  </p>
                </div>
              )}
              {readiness.harvestHaircut === undefined ? null : (
                <p className="mt-1 text-[11px] text-warning">
                  Harvest quality haircut {readiness.harvestHaircut.haircutPct}%
                  {' '}(value ×{readiness.harvestHaircut.valueFactor.toFixed(2)},
                  quantity ×
                  {readiness.harvestHaircut.quantityFactor.toFixed(2)})
                  {readiness.harvestHaircut.grade === undefined
                    ? ''
                    : ` · grade ${readiness.harvestHaircut.grade}`}
                  {readiness.harvestHaircut.daysDelayed > 0
                    ? ` · ${readiness.harvestHaircut.daysDelayed} day(s) delayed`
                    : ''}
                  {readiness.harvestHaircut.rainDamagePct === undefined
                    ? ''
                    : ` · rain damage ${readiness.harvestHaircut.rainDamagePct}%`}
                </p>
              )}
              {readiness.reasons.length === 0 ? (
                <p className={`mt-1 text-xs ${MUTED}`}>
                  No readiness signals reported.
                </p>
              ) : (
                <ul className="mt-1 space-y-0.5 text-xs">
                  {readiness.reasons.map((reason) => (
                    <li
                      key={reason}
                      className={
                        /above (15|the .* severe)|severe gate|above the .* market/.test(
                          reason,
                        )
                          ? 'text-warning'
                          : MUTED
                      }
                    >
                      {reason}
                    </li>
                  ))}
                </ul>
              )}
              {activeHarvestWindow === undefined ? null : (
                <p className={`mt-1 text-[10px] ${MUTED}`}>
                  Harvest window: {activeHarvestWindow}.
                  {activeCropId === 'dry_bean'
                    ? ' Pods shatter after Oct 20: about 12 lb/ac per day late, capped at 400 lb/ac.'
                    : ''}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-medium">Loss explanations</h3>
              {activeField === undefined ? null : (
                <p className={`text-xs ${MUTED}`}>
                  Alerts mentioning {activeField.id}
                </p>
              )}
            </div>
            {activeField === undefined ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                {rows.length === 0
                  ? 'No fields reported.'
                  : 'No field selected.'}
              </p>
            ) : lossLines.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No alerts mention {activeField.id}.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {lossLines.map((line, index) => (
                  <li
                    key={`${line}-${index}`}
                    className="rounded border px-2 py-1"
                  >
                    {line}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-medium">Bins &amp; dryer</h3>
              <p className={`text-xs ${MUTED}`}>
                Storage lots and holding risk.
              </p>
            </div>
            {bins.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No storage lots reported.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {bins.map((bin) => (
                  <li
                    key={bin.lotId}
                    className="rounded border px-2 py-1 text-[11px]"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono">{bin.lotId}</span>
                      <span>{bin.productId}</span>
                      {bin.structureId === undefined ? null : (
                        <span className={MUTED}>{bin.structureId}</span>
                      )}
                      {bin.moisturePct === undefined ? null : (
                        <span className="tabular-nums">
                          {round(bin.moisturePct)}%
                        </span>
                      )}
                      {bin.holdingWindowExceeded === true ? (
                        <Badge variant="destructive">holding window</Badge>
                      ) : null}
                      {bin.siloHeatingRisk === true ? (
                        <Badge variant="destructive">heating</Badge>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <CropInputsCard
        context={context}
        rows={rows}
        selected={selected}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h3 className="font-medium">Enterprise records</h3>
            <Input
              aria-label="Search crop enterprise records"
              placeholder="Search crops, stands, varieties, zones…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No crop enterprise records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h4 className={HEAD}>
                      {titleCase(kind)} ({entries.length})
                    </h4>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={isActive(record)}
                            onClick={() => setSelected(record)}
                            className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${isActive(record) ? 'bg-muted' : ''}`}
                          >
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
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
            <h3 className="font-medium">Selected record</h3>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a crop, stand, variety, or zone record on the left to see
                its details.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy id ${selected.id}`}
                    onClick={() =>
                      void navigator.clipboard?.writeText(selected.id)
                    }
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <Facts entries={recordFields} />
                <div>
                  <h4 className={HEAD}>Live status</h4>
                  {live.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No live values reported for this record.
                    </p>
                  ) : (
                    <Facts entries={live} />
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-1.5">
          <h3 className="w-full font-medium">Quick actions</h3>
          {quickActions.map((action) => (
            <div key={action.id} className="flex flex-col gap-0.5">
              <Button
                size="sm"
                variant="outline"
                disabled={!action.available}
                title={action.reason ?? action.description}
                onClick={() =>
                  onOpenAction(action.id, prefillFor(action, selected))
                }
              >
                {action.label}
              </Button>
              {action.available || action.reason === undefined ? null : (
                <span className="max-w-56 text-[10px] text-muted-foreground">
                  {action.reason}
                </span>
              )}
            </div>
          ))}
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No crop actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
