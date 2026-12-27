import { isDefined } from 'remeda';
import type { TurnContext } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  fieldEntityLabel,
  toolCapabilityLabel,
} from '@/game/entity-label';
import { asRecord } from '@/game/format.ts';
import {
  growthBand,
  growthBarClass,
  growthLabel,
  growthProgress,
} from '@/game/growth-stage';
import type { GameActionView } from '@/game/types';

// @lat: [[web-client#Web client#Components#Stand and replant card]]
const MUTED = 'text-muted-foreground';

type ValueBand = {
  readonly low: number;
  readonly high: number;
};

type StandOutlook = {
  readonly lowC?: ValueBand;
  readonly highC?: ValueBand;
  readonly precipMm?: ValueBand;
  readonly uncertaintyLabel?: string;
  /** Seeded convective-cell intensity and field correlation for the day's rain. */
  readonly convectiveCellIntensity?: number;
  readonly convectiveCorrelation?: number;
};

type StandFlowerCutting = {
  readonly cutsThisYear: number;
  readonly expectedCutsPerYear: number;
  readonly gddToNextCut: number;
  readonly enablingTool?: string;
};

type StandPest = {
  readonly profileName: string;
  readonly kind: string;
  readonly pressure: number;
  readonly actionThreshold: number;
  readonly provisional: boolean;
};

type StandDisease = {
  readonly pressurePct: number;
  readonly yieldFactor: number;
  readonly maxYieldLossPct?: number;
  readonly provisional: boolean;
};

type StandRow = {
  readonly fieldId: string;
  readonly acres?: number;
  readonly cropId?: string;
  readonly variety?: string;
  /** Engine stage words for the standing crop, when the observation carries them. */
  readonly cropStage?: string;
  readonly emergedPlantsPerAcre?: number;
  readonly targetPlantsPerAcre?: number;
  /** Pre-emergence forecast the engine publishes before planting. */
  readonly establishment?: {
    readonly populationFactor?: number;
    readonly seedQuality?: number;
    readonly yieldPotentialPerAcre?: number;
  };
  readonly standGddAccrued?: number;
  readonly gddFraction?: number;
  readonly crustLossPct?: number;
  readonly crustIncident?: {
    readonly lastLossDay?: number;
    readonly lastLossYearIndex?: number;
    readonly lossCount?: number;
    readonly lossPct?: number;
    readonly rain48hMm?: number;
  };
  readonly replantRecommended?: boolean;
  readonly strawFate?: string;
  readonly outlook?: StandOutlook;
  readonly flowerCutting?: StandFlowerCutting;
  readonly ph?: number;
  readonly limeStale?: boolean;
  readonly soilWaterMm?: number;
  readonly fieldCapacityMm?: number;
  readonly wiltingPointMm?: number;
  readonly wfps?: number;
  readonly trafficable?: boolean;
  readonly trafficabilityReason?: string;
  readonly tileInstalled?: boolean;
  readonly tileConditionPct?: number;
  readonly outletBlocked?: boolean;
  readonly drainageMmPerDay?: number;
  readonly pest?: StandPest;
  readonly disease?: StandDisease;
  /** False only when the observation publishes a null scouting record. */
  readonly scouted?: boolean;
  readonly compaction?: number;
  readonly weedStage?: string;
  readonly weedPressure?: number;
  readonly populationBonusSplit?: {
    readonly population: number;
    readonly target: number | null;
    readonly establishmentBonusPct: number;
    readonly basis: string;
    readonly enablingTool: string;
  };
};

function textIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function numberIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function bandOf(raw: unknown): ValueBand | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return { low: raw, high: raw };
  }
  const record = asRecord(raw);
  const low = numberIn(record, ['p10', 'low', 'min']);
  const high = numberIn(record, ['p90', 'high', 'max']);
  if (low !== undefined && high !== undefined) return { low, high };
  const single = numberIn(record, ['p50', 'median', 'value']) ?? low ?? high;
  return single === undefined ? undefined : { low: single, high: single };
}

function outlookOf(raw: unknown): StandOutlook | undefined {
  const outlook = asRecord(raw);
  if (Object.keys(outlook).length === 0) return undefined;
  const forecast = asRecord(outlook['forecast']);
  const band = asRecord(forecast['band']);
  const lowC =
    bandOf(band['tMinC'] ?? band['minC']) ??
    bandOf(forecast['tMinC'] ?? forecast['minC']);
  const highC =
    bandOf(band['tMaxC'] ?? band['maxC']) ??
    bandOf(forecast['tMaxC'] ?? forecast['maxC']);
  const precipMm =
    bandOf(band['precipMm'] ?? band['precip']) ??
    bandOf(forecast['precipMm'] ?? forecast['precip']);
  const uncertaintyLabel =
    textIn(band, ['uncertaintyLabel']) ??
    textIn(forecast, ['uncertaintyLabel']);
  const convectiveCellIntensity = numberIn(outlook, [
    'convectiveCellIntensity',
  ]);
  const convectiveCorrelation = numberIn(outlook, ['convectiveCorrelation']);
  if (
    lowC === undefined &&
    highC === undefined &&
    precipMm === undefined &&
    convectiveCellIntensity === undefined &&
    convectiveCorrelation === undefined
  ) {
    return undefined;
  }
  return {
    ...(lowC === undefined ? {} : { lowC }),
    ...(highC === undefined ? {} : { highC }),
    ...(precipMm === undefined ? {} : { precipMm }),
    ...(uncertaintyLabel === undefined ? {} : { uncertaintyLabel }),
    ...(convectiveCellIntensity === undefined
      ? {}
      : { convectiveCellIntensity }),
    ...(convectiveCorrelation === undefined ? {} : { convectiveCorrelation }),
  };
}

function standRow(entry: unknown, index: number): StandRow | undefined {
  const field = asRecord(entry);
  const crop = asRecord(field['crop']);
  const cropId =
    textIn(crop, ['id', 'cropId', 'crop_id', 'name']) ??
    textIn(field, ['cropId', 'crop_id']);
  const variety =
    textIn(crop, ['variety', 'cultivar']) ??
    textIn(field, ['variety', 'cultivar']);
  const cropStage =
    textIn(crop, ['stage', 'growthStage', 'cropStage']) ??
    textIn(field, ['cropStage', 'growthStage']);
  const ph = numberIn(field, ['ph']);
  const limeStale = field['limeStale'] === true ? true : undefined;
  const soilWaterMm = numberIn(field, ['soilWaterMm']);
  const fieldCapacityMm = numberIn(field, ['fieldCapacityMm']);
  const wiltingPointMm = numberIn(field, ['wiltingPointMm']);
  const wfps = numberIn(field, ['waterFilledPoreSpace']);
  const trafficable =
    typeof field['trafficable'] === 'boolean'
      ? field['trafficable']
      : undefined;
  const trafficabilityReason = textIn(field, ['trafficabilityReason']);
  const tileInstalled =
    typeof field['tileInstalled'] === 'boolean'
      ? field['tileInstalled']
      : undefined;
  const tileConditionPct = numberIn(field, ['tileConditionPct']);
  const outletBlocked =
    typeof field['outletBlocked'] === 'boolean'
      ? field['outletBlocked']
      : undefined;
  const drainageMmPerDay = numberIn(field, ['effectiveDrainageMmPerDay']);
  const bonusSplit = asRecord(field['populationBonusSplit']);
  const bonusPopulation = numberIn(bonusSplit, ['population']);
  const bonusCredit = numberIn(bonusSplit, ['establishmentBonusPct']);
  const bonusTarget =
    bonusSplit['target'] === null ? null : numberIn(bonusSplit, ['target']);
  const bonusBasis = textIn(bonusSplit, ['basis']);
  const bonusTool = textIn(bonusSplit, ['enablingTool']);
  const populationBonusSplit =
    bonusPopulation === undefined || bonusCredit === undefined
      ? undefined
      : {
          population: bonusPopulation,
          target: bonusTarget ?? null,
          establishmentBonusPct: bonusCredit,
          basis: bonusBasis ?? '',
          enablingTool: bonusTool ?? '',
        };
  const pestRecord = asRecord(field['pestPressure']);
  const pestName = textIn(pestRecord, ['profileName', 'name']);
  const pestPressure = numberIn(pestRecord, ['pressure']);
  const pestThreshold = numberIn(pestRecord, ['actionThreshold']);
  const pestKind = textIn(pestRecord, ['kind']);
  const pest =
    pestName === undefined || pestPressure === undefined
      ? undefined
      : {
          profileName: pestName,
          kind: pestKind ?? 'pest',
          pressure: pestPressure,
          actionThreshold: pestThreshold ?? 0,
          provisional: pestRecord['provisional'] === true,
        };
  const diseaseRecord = asRecord(asRecord(field['explain'])['disease']);
  const diseasePressurePct = numberIn(diseaseRecord, ['pressurePct']);
  const diseaseYieldFactor = numberIn(diseaseRecord, ['yieldFactor']);
  const diseaseMaxYieldLossPct = numberIn(diseaseRecord, ['maxYieldLossPct']);
  const disease =
    diseasePressurePct === undefined || diseaseYieldFactor === undefined
      ? undefined
      : {
          pressurePct: diseasePressurePct,
          yieldFactor: diseaseYieldFactor,
          ...(diseaseMaxYieldLossPct === undefined
            ? {}
            : { maxYieldLossPct: diseaseMaxYieldLossPct }),
          provisional: diseaseRecord['provisional'] === true,
        };
  const rawScouting = field['lastScouting'];
  const scouted =
    rawScouting === null
      ? false
      : typeof rawScouting === 'object' && rawScouting !== null
        ? true
        : undefined;
  const compaction = numberIn(field, ['compaction']);
  const weedStage = textIn(field, ['weedStage']);
  const weedPressure = numberIn(field, ['weedPressure']);
  const publishesCondition =
    ph !== undefined ||
    soilWaterMm !== undefined ||
    wfps !== undefined ||
    trafficable !== undefined ||
    tileInstalled !== undefined ||
    pest !== undefined ||
    disease !== undefined ||
    scouted === false ||
    compaction !== undefined ||
    weedStage !== undefined ||
    weedPressure !== undefined ||
    Object.values(asRecord(field['establishment'])).some(
      (value) => typeof value === 'number',
    );
  if (
    cropId === undefined &&
    Object.keys(crop).length === 0 &&
    !publishesCondition
  ) {
    return undefined;
  }
  const fieldId =
    textIn(field, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
  const acres = numberIn(field, ['acres']);
  const emergedPlantsPerAcre = numberIn(field, [
    'emergedPlantsPerAcre',
    'emerged_plants_per_acre',
  ]);
  const targetPlantsPerAcre = numberIn(field, [
    'targetPlantsPerAcre',
    'target_plants_per_acre',
  ]);
  const establishmentRecord = asRecord(field['establishment']);
  const establishmentPopulationFactor = numberIn(establishmentRecord, [
    'populationFactor',
  ]);
  const establishmentSeedQuality = numberIn(establishmentRecord, [
    'seedQuality',
  ]);
  const establishmentYieldPotential = numberIn(establishmentRecord, [
    'yieldPotentialPerAcre',
  ]);
  const establishment =
    establishmentPopulationFactor === undefined &&
    establishmentSeedQuality === undefined &&
    establishmentYieldPotential === undefined
      ? undefined
      : {
          ...(establishmentPopulationFactor === undefined
            ? {}
            : { populationFactor: establishmentPopulationFactor }),
          ...(establishmentSeedQuality === undefined
            ? {}
            : { seedQuality: establishmentSeedQuality }),
          ...(establishmentYieldPotential === undefined
            ? {}
            : { yieldPotentialPerAcre: establishmentYieldPotential }),
        };
  const standGddAccrued = numberIn(field, ['standGddAccrued']);
  const gddFraction = numberIn(field, ['gddFraction']);
  const crustLossPct = numberIn(field, ['crustLossPct', 'crust_loss_pct']);
  const crustIncidentRecord = asRecord(field['crustIncident']);
  const crustIncidentLastDay = numberIn(crustIncidentRecord, ['lastLossDay']);
  const crustIncidentCount = numberIn(crustIncidentRecord, ['lossCount']);
  const crustIncidentLossPct = numberIn(crustIncidentRecord, ['lossPct']);
  const crustIncidentRain = numberIn(crustIncidentRecord, ['rain48hMm']);
  const crustIncident =
    crustIncidentLossPct === undefined &&
    crustIncidentCount === undefined &&
    crustIncidentLastDay === undefined
      ? undefined
      : {
          ...(crustIncidentLastDay === undefined
            ? {}
            : { lastLossDay: crustIncidentLastDay }),
          ...(crustIncidentCount === undefined
            ? {}
            : { lossCount: crustIncidentCount }),
          ...(crustIncidentLossPct === undefined
            ? {}
            : { lossPct: crustIncidentLossPct }),
          ...(crustIncidentRain === undefined
            ? {}
            : { rain48hMm: crustIncidentRain }),
        };
  const replantRecommended =
    field['replantRecommended'] === true ||
    field['replant_recommended'] === true
      ? true
      : undefined;
  const strawFate =
    typeof field['strawFate'] === 'string'
      ? (field['strawFate'] as string)
      : undefined;
  const outlook = outlookOf(field['weatherOutlook']);
  const cutting = asRecord(field['flowerCutting']);
  const cutsThisYear = numberIn(cutting, ['cutsThisYear']);
  const expectedCutsPerYear = numberIn(cutting, ['expectedCutsPerYear']);
  const gddToNextCut = numberIn(cutting, ['gddToNextCut']);
  const cutTool = textIn(cutting, ['enablingTool']);
  const flowerCutting =
    cutsThisYear === undefined ||
    expectedCutsPerYear === undefined ||
    gddToNextCut === undefined
      ? undefined
      : {
          cutsThisYear,
          expectedCutsPerYear,
          gddToNextCut,
          ...(cutTool === undefined ? {} : { enablingTool: cutTool }),
        };
  return {
    fieldId,
    ...(acres === undefined ? {} : { acres }),
    ...(cropId === undefined ? {} : { cropId }),
    ...(variety === undefined ? {} : { variety }),
    ...(cropStage === undefined ? {} : { cropStage }),
    ...(emergedPlantsPerAcre === undefined ? {} : { emergedPlantsPerAcre }),
    ...(targetPlantsPerAcre === undefined ? {} : { targetPlantsPerAcre }),
    ...(establishment === undefined ? {} : { establishment }),
    ...(standGddAccrued === undefined ? {} : { standGddAccrued }),
    ...(gddFraction === undefined ? {} : { gddFraction }),
    ...(crustLossPct === undefined ? {} : { crustLossPct }),
    ...(crustIncident === undefined ? {} : { crustIncident }),
    ...(replantRecommended === undefined ? {} : { replantRecommended }),
    ...(strawFate === undefined ? {} : { strawFate }),
    ...(outlook === undefined ? {} : { outlook }),
    ...(flowerCutting === undefined ? {} : { flowerCutting }),
    ...(ph === undefined ? {} : { ph }),
    ...(limeStale === undefined ? {} : { limeStale }),
    ...(soilWaterMm === undefined ? {} : { soilWaterMm }),
    ...(fieldCapacityMm === undefined ? {} : { fieldCapacityMm }),
    ...(wiltingPointMm === undefined ? {} : { wiltingPointMm }),
    ...(wfps === undefined ? {} : { wfps }),
    ...(trafficable === undefined ? {} : { trafficable }),
    ...(trafficabilityReason === undefined ? {} : { trafficabilityReason }),
    ...(tileInstalled === undefined ? {} : { tileInstalled }),
    ...(tileConditionPct === undefined ? {} : { tileConditionPct }),
    ...(outletBlocked === undefined ? {} : { outletBlocked }),
    ...(drainageMmPerDay === undefined ? {} : { drainageMmPerDay }),
    ...(pest === undefined ? {} : { pest }),
    ...(disease === undefined ? {} : { disease }),
    ...(scouted === undefined ? {} : { scouted }),
    ...(compaction === undefined ? {} : { compaction }),
    ...(weedStage === undefined ? {} : { weedStage }),
    ...(weedPressure === undefined ? {} : { weedPressure }),
    ...(populationBonusSplit === undefined ? {} : { populationBonusSplit }),
  };
}

function rangeText(band: ValueBand, unit: string): string {
  return band.low === band.high
    ? `${round(band.low)} ${unit}`
    : `${round(band.low)}–${round(band.high)} ${unit}`;
}

/** Coarse growth ribbon over the engine's own stage words, when published. */
function StageRibbon({ stage }: { stage: string }) {
  const band = growthBand(stage);
  if (band === undefined) {
    return (
      <span className={`text-[11px] ${MUTED}`}>Stage: {stage}</span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <span className="uppercase tracking-wide">{growthLabel(band)}</span>
      <span
        className="inline-block h-1 w-16 overflow-hidden rounded bg-muted"
        aria-hidden="true"
      >
        <span
          className={`block h-full ${growthBarClass(band)}`}
          style={{ width: `${growthProgress(band)}%` }}
        />
      </span>
      <span>{stage}</span>
    </span>
  );
}

function OutlookLine({ outlook }: { outlook: StandOutlook }) {
  const parts: string[] = [];
  if (outlook.lowC !== undefined) {
    parts.push(`low ${rangeText(outlook.lowC, '°C')}`);
  }
  if (outlook.highC !== undefined) {
    parts.push(`high ${rangeText(outlook.highC, '°C')}`);
  }
  if (outlook.precipMm !== undefined) {
    parts.push(`rain ${rangeText(outlook.precipMm, 'mm')}`);
  }
  if (outlook.convectiveCellIntensity !== undefined) {
    parts.push(
      `cell ${Math.round(outlook.convectiveCellIntensity * 100)}%`,
    );
  }
  if (outlook.convectiveCorrelation !== undefined) {
    parts.push(
      `cell corr ${Math.round(outlook.convectiveCorrelation * 100)}%`,
    );
  }
  return (
    <p className={`text-[10px] ${MUTED}`}>
      <span className="font-medium uppercase tracking-wide">Forecast</span>{' '}
      (estimate
      {outlook.uncertaintyLabel === undefined
        ? ''
        : ` · ${outlook.uncertaintyLabel}`}
      ): <span className="tabular-nums">{parts.join(' · ')}</span>
    </p>
  );
}

/**
 * Stand emergence against the engine's replant trigger after crusting.
 * Purpose: the desk shows the engine's stand verdict and forecast band; it
 * never derives a replant call from a UI-side threshold. Owner: this file.
 */
const CONDITION_KEYS = [
  'ph',
  'soilWaterMm',
  'wfps',
  'trafficable',
  'tileInstalled',
  'pest',
  'disease',
  'scouted',
  'compaction',
  'weedStage',
  'weedPressure',
] as const;

function hasCondition(row: StandRow): boolean {
  return CONDITION_KEYS.some((key) => row[key] !== undefined);
}

/**
 * The published field-condition rows (pH and lime age, soil water against
 * capacity and wilting point, WFPS, trafficability, drainage and pest
 * pressure). One primitive, fed by FieldObservation, reused by the Crop,
 * Water and Pest desks; a value the observation omits stays absent.
 */
function ConditionList({ row }: { row: StandRow }) {
  if (!hasCondition(row)) return null;
  return (
    <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
      {row.ph === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>pH</dt>
          <dd className="tabular-nums">
            {round(row.ph)}
            {row.limeStale === true ? ' · lime stale' : ''}
          </dd>
        </div>
      )}
      {row.soilWaterMm === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>Soil water</dt>
          <dd className="tabular-nums">
            {round(row.soilWaterMm)} mm
            {row.fieldCapacityMm === undefined
              ? ''
              : ` of ${round(row.fieldCapacityMm)} mm capacity`}
            {row.wiltingPointMm === undefined
              ? ''
              : ` · wilting at ${round(row.wiltingPointMm)} mm`}
          </dd>
        </div>
      )}
      {row.wfps === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>WFPS</dt>
          <dd className="tabular-nums">{round(row.wfps)}%</dd>
        </div>
      )}
      {row.trafficable === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>Trafficable</dt>
          <dd
            className={`tabular-nums ${row.trafficable ? '' : 'text-warning'}`}
          >
            {row.trafficable ? 'yes' : 'no'}
            {row.trafficabilityReason === undefined
              ? ''
              : ` · ${row.trafficabilityReason}`}
          </dd>
        </div>
      )}
      {row.tileInstalled === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>Drainage</dt>
          <dd className="tabular-nums">
            {row.tileInstalled ? 'tile installed' : 'no tile'}
            {row.tileConditionPct === undefined
              ? ''
              : ` · ${round(row.tileConditionPct)}% condition`}
            {row.outletBlocked === true ? ' · outlet blocked' : ''}
            {row.drainageMmPerDay === undefined
              ? ''
              : ` · ${round(row.drainageMmPerDay)} mm/day`}
          </dd>
        </div>
      )}
      {row.pest === undefined ? (
        row.scouted === false ? (
          <div className="flex gap-1">
            <dt className={MUTED}>Pest</dt>
            <dd className={MUTED}>Not scouted yet</dd>
          </div>
        ) : null
      ) : (
        <div className="flex gap-1">
          <dt className={MUTED}>Pest</dt>
          <dd className="tabular-nums">
            {row.pest.profileName} ({row.pest.kind}) ·{' '}
            {round(row.pest.pressure)} vs threshold{' '}
            {round(row.pest.actionThreshold)}
            {row.pest.provisional ? ' · provisional' : ''}
          </dd>
        </div>
      )}
      {row.disease === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>Disease</dt>
          <dd className="tabular-nums">
            {Math.round(row.disease.pressurePct)}% pressure · ×
            {row.disease.yieldFactor} yield
            {row.disease.maxYieldLossPct === undefined
              ? ''
              : ` (${Math.round(row.disease.maxYieldLossPct)}% max loss)`}
            {row.disease.provisional ? ' · provisional' : ''}
          </dd>
        </div>
      )}
      {row.compaction === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>Compaction</dt>
          <dd className="tabular-nums">
            {row.compaction <= 1
              ? `${Math.round(row.compaction * 100)}%`
              : round(row.compaction)}
          </dd>
        </div>
      )}
      {row.weedStage === undefined && row.weedPressure === undefined ? null : (
        <div className="flex gap-1">
          <dt className={MUTED}>Weed band</dt>
          <dd className="tabular-nums">
            {[
              row.weedStage === undefined ? undefined : row.weedStage,
              row.weedPressure === undefined
                ? undefined
                : `${Math.round(row.weedPressure * 100)}%`,
            ]
              .filter((part): part is string => part !== undefined)
              .join(' · ')}
          </dd>
        </div>
      )}
    </dl>
  );
}

/**
 * Field-condition card for desks that are not about the stand: the same rows
 * as the stand card without emergence or replant advice. Renders nothing when
 * no field publishes a condition.
 */
export function FieldConditionCard({ context }: { context: TurnContext }) {
  const rows = context.fields
    .map((entry, index) => standRow(entry, index))
    .filter((row): row is StandRow => row !== undefined && hasCondition(row));
  if (rows.length === 0) return null;
  return (
    <section
      aria-label="Field conditions"
      className="space-y-2 rounded border p-2"
    >
      <h3 className="font-medium">Field conditions</h3>
      <ul className="space-y-1">
        {rows.map((row) => (
          <li key={row.fieldId} className="rounded border p-2 text-[11px]">
            <span className="font-medium">
              {fieldEntityLabel({
                fieldId: row.fieldId,
                acres: row.acres,
                crop: row.cropId,
              })}
            </span>
            <ConditionList row={row} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FieldStandCard({
  context,
  actions,
  onOpenAction,
}: {
  context: TurnContext;
  /** Catalog actions, so the replant verb carries its availability and reason. */
  actions?: readonly GameActionView[];
  onOpenAction?: (id: string, prefill?: Record<string, unknown>) => void;
}) {
  const rows = context.fields
    .map((entry, index) => standRow(entry, index))
    .filter(isDefined);
  const replantAction = actions?.find((action) => action.id === 'plant');
  const replantVerb = replantAction?.label ?? 'Replant this field';
  const replantUnavailable =
    replantAction !== undefined && !replantAction.available
      ? (replantAction.reason ?? 'Replanting is not available yet.')
      : undefined;
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Stand &amp; replant</h3>
          <p className={`text-xs ${MUTED}`}>
            Emergence, crust loss, and the engine&apos;s replant trigger.
          </p>
        </div>
        {rows.length === 0 ? (
          <p className={`py-2 text-center text-sm ${MUTED}`}>
            No crop stand reported yet.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {rows.map((row, index) => {
              const standLabel = fieldEntityLabel({
                fieldId: row.fieldId,
                acres: row.acres,
                crop: row.cropId,
              });
              return (
                <li
                  key={`${row.fieldId}-${index}`}
                  aria-label={`Crop stand for ${standLabel}`}
                  className="rounded border p-2"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium">{standLabel}</span>
                    {row.variety === undefined ? null : (
                      <span className={`text-xs ${MUTED}`}>{row.variety}</span>
                    )}
                    {row.cropStage === undefined ? null : (
                      <StageRibbon stage={row.cropStage} />
                    )}
                    {row.replantRecommended === true ? (
                      <Badge variant="destructive" className="ml-auto">
                        Replant recommended
                      </Badge>
                    ) : null}
                  </div>
                  <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
                    <div className="flex gap-1">
                      <dt className={MUTED}>Emerged</dt>
                      <dd
                        className="tabular-nums"
                        aria-valuetext={
                          row.emergedPlantsPerAcre === undefined
                            ? 'Emerged plants not published'
                            : `Emerged ${Math.round(
                                row.emergedPlantsPerAcre,
                              ).toLocaleString('en-US')} plants per acre`
                        }
                      >
                        {row.emergedPlantsPerAcre === undefined
                          ? 'not published'
                          : `${Math.round(
                              row.emergedPlantsPerAcre,
                            ).toLocaleString('en-US')} plants/ac`}
                      </dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className={MUTED}>Crust loss</dt>
                      <dd
                        className="tabular-nums"
                        aria-valuetext={
                          row.crustLossPct === undefined
                            ? 'Crust loss not published'
                            : `Crust loss ${round(
                                row.crustLossPct,
                              )} percent of emergence`
                        }
                      >
                        {row.crustLossPct === undefined
                          ? 'not published'
                          : `${round(row.crustLossPct)}% of emergence`}
                      </dd>
                    </div>
                    {row.crustIncident === undefined ? null : (
                      <div className="flex gap-1">
                        <dt className={MUTED}>Crust event</dt>
                        <dd className="tabular-nums">
                          {row.crustIncident.lossCount ?? 0} event
                          {(row.crustIncident.lossCount ?? 0) === 1 ? '' : 's'}
                          {row.crustIncident.lastLossDay === undefined
                            ? ''
                            : ` · last day ${row.crustIncident.lastLossDay}`}
                          {row.crustIncident.rain48hMm === undefined
                            ? ''
                            : ` · ${round(row.crustIncident.rain48hMm)} mm rain/48h`}
                        </dd>
                      </div>
                    )}
                    {row.strawFate === undefined ? null : (
                      <div className="flex gap-1">
                        <dt className={MUTED}>Straw fate</dt>
                        <dd>{row.strawFate}</dd>
                      </div>
                    )}
                  </dl>
                  {row.gddFraction === undefined &&
                  row.standGddAccrued === undefined ? null : (
                    <p className={`mt-1 text-[11px] ${MUTED}`}>
                      <span className="font-medium text-foreground">
                        GDD progress
                      </span>{' '}
                      <span className="tabular-nums">
                        {row.gddFraction === undefined
                          ? 'not published'
                          : `${Math.round(row.gddFraction * 100)}%`}
                        {row.standGddAccrued === undefined
                          ? ''
                          : ` · ${Math.round(
                              row.standGddAccrued,
                            ).toLocaleString('en-US')} GDD`}
                      </span>{' '}
                      to maturity — progress, not a stage.
                    </p>
                  )}
                  <ConditionList row={row} />
                  {row.emergedPlantsPerAcre === undefined ? null : (
                    <div className="mt-1 space-y-0.5">
                      <MetricGauge
                        label="Population vs target"
                        value={Math.round(row.emergedPlantsPerAcre)}
                        max={Math.max(
                          1,
                          Math.round(row.emergedPlantsPerAcre),
                          Math.round(row.targetPlantsPerAcre ?? 0),
                        )}
                        unit=" plants/ac"
                        tone={
                          row.replantRecommended === true
                            ? 'warning'
                            : 'default'
                        }
                        {...(row.targetPlantsPerAcre === undefined
                          ? {}
                          : { target: Math.round(row.targetPlantsPerAcre) })}
                      />
                      <p className={`text-[11px] ${MUTED}`}>
                        {row.targetPlantsPerAcre === undefined ||
                        row.targetPlantsPerAcre <= 0
                          ? 'Target population not published.'
                          : `Emerged ${Math.round(
                              row.emergedPlantsPerAcre,
                            ).toLocaleString('en-US')} of ${Math.round(
                              row.targetPlantsPerAcre,
                            ).toLocaleString('en-US')} target (${Math.round(
                              (row.emergedPlantsPerAcre /
                                row.targetPlantsPerAcre) *
                                100,
                            )}%).`}
                        {row.replantRecommended === true
                          ? ' Engine verdict: replant recommended.'
                          : ' Engine verdict: no replant call.'}
                      </p>
                    </div>
                  )}
                  {row.establishment === undefined ? null : (
                    <div className={`mt-1 space-y-0.5 text-[11px] ${MUTED}`}>
                      <p>
                        <span className="font-medium text-foreground">
                          Establishment forecast
                        </span>{' '}
                        <span className="tabular-nums">
                          {[
                            row.establishment.populationFactor === undefined
                              ? 'population factor not published'
                              : `population factor ×${round(row.establishment.populationFactor)}`,
                            row.establishment.seedQuality === undefined
                              ? 'seed quality not published'
                              : `seed quality ${round(row.establishment.seedQuality)}`,
                            row.establishment.yieldPotentialPerAcre ===
                            undefined
                              ? 'yield potential not published'
                              : `yield potential ${Math.round(
                                  row.establishment.yieldPotentialPerAcre,
                                ).toLocaleString('en-US')}/ac`,
                          ].join(' · ')}
                        </span>
                      </p>
                      {row.emergedPlantsPerAcre === undefined ? (
                        <p>
                          Published before emergence: the engine's stand
                          forecast, not a measured plant count.
                        </p>
                      ) : null}
                    </div>
                  )}
                  {row.populationBonusSplit === undefined ||
                  row.populationBonusSplit.establishmentBonusPct <= 0 ? null : (
                    <p className={`mt-1 text-[11px] ${MUTED}`}>
                      <span className="font-medium text-foreground">
                        Establishment credit
                      </span>{' '}
                      <span className="tabular-nums">
                        {row.populationBonusSplit.establishmentBonusPct}%
                        {row.emergedPlantsPerAcre === undefined
                          ? ''
                          : ` · stand ${Math.round(
                              row.emergedPlantsPerAcre,
                            ).toLocaleString('en-US')}${
                              row.targetPlantsPerAcre === undefined ||
                              row.targetPlantsPerAcre <= 0
                                ? ''
                                : ` of ${Math.round(
                                    row.targetPlantsPerAcre,
                                  ).toLocaleString('en-US')} target`
                            }`}
                      </span>
                      {row.populationBonusSplit.basis === ''
                        ? ''
                        : ` · ${row.populationBonusSplit.basis}`}
                      {row.populationBonusSplit.enablingTool === ''
                        ? ''
                        : ` · next step: ${toolCapabilityLabel(
                            row.populationBonusSplit.enablingTool,
                          )}`}
                    </p>
                  )}
                  {row.outlook === undefined ? null : (
                    <OutlookLine outlook={row.outlook} />
                  )}
                  {row.flowerCutting === undefined ? null : (
                    <div className={`mt-1 space-y-0.5 text-[11px] ${MUTED}`}>
                      <p>
                        <span className="font-medium text-foreground">
                          Flower cuts
                        </span>{' '}
                        <span className="tabular-nums">
                          {row.flowerCutting.cutsThisYear} of{' '}
                          {row.flowerCutting.expectedCutsPerYear} this year ·
                          next cut after {round(row.flowerCutting.gddToNextCut)}{' '}
                          GDD
                        </span>
                        {row.flowerCutting.enablingTool === undefined
                          ? ''
                          : ` · cut with ${toolCapabilityLabel(
                              row.flowerCutting.enablingTool,
                            )}`}
                      </p>
                      <p>
                        Bloom stage: Not published - the engine reports cuts
                        taken and GDD to the next cut instead.
                      </p>
                    </div>
                  )}
                  {onOpenAction === undefined ? null : (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Button
                        size="xs"
                        variant="outline"
                        aria-label={`${replantVerb} for ${standLabel}`}
                        disabled={replantUnavailable !== undefined}
                        onClick={() =>
                          onOpenAction('plant', {
                            field_id: row.fieldId,
                            replant: true,
                          })
                        }
                      >
                        Replant this field
                      </Button>
                      <span className={`text-[10px] ${MUTED}`}>
                        {replantUnavailable ??
                          'Costs a second planting pass.'}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
