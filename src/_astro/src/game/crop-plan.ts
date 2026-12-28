import { isDefined, isString } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { titleCase } from '@/lib/format';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Crop plan]]
export type CropTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface StressChip {
  readonly label: string;
  readonly value: string;
  readonly tone: CropTone;
}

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

function waterBand(record: Record<string, unknown>): {
  readonly low?: number;
  readonly high?: number;
} {
  for (const key of ['soilWaterBand', 'soilWaterBandMm', 'waterBand']) {
    const band = asRecord(record[key]);
    const low = numberIn(band, ['low', 'min', 'lowMm']);
    const high = numberIn(band, ['high', 'max', 'highMm']);
    if (low !== undefined || high !== undefined) return { low, high };
  }
  const low = numberIn(record, [
    'wiltingPointMm',
    'soilWaterLowMm',
    'waterLowMm',
    'waterLow',
  ]);
  const high = numberIn(record, [
    'fieldCapacityMm',
    'soilWaterHighMm',
    'waterHighMm',
    'waterHigh',
  ]);
  return { low, high };
}

/** The field card stays compact: at most this many chips are rendered. */
const MAX_STRESS_CHIPS = 7;

/**
 * Field-card stress chips, acute weather and stand loss first, then the
 * agronomic readings. Bounded so a busy field never overflows the card.
 */
export function fieldStress(field: unknown): StressChip[] {
  const record = asRecord(field);
  const stand = asRecord(record['crop']);
  const chips: StressChip[] = [];

  const rainMmLast24h = numberIn(record, ['rainMmLast24h']);
  const rainMmLast48h = numberIn(record, ['rainMmLast48h']);
  if (
    (rainMmLast24h !== undefined && rainMmLast24h > 0) ||
    (rainMmLast48h !== undefined && rainMmLast48h > 0)
  ) {
    const rainParts = [
      rainMmLast24h === undefined
        ? undefined
        : `${round(rainMmLast24h)} mm 24h`,
      rainMmLast48h === undefined
        ? undefined
        : `${round(rainMmLast48h)} mm 48h`,
    ].filter(isDefined);
    chips.push({
      label: 'Rain',
      value: rainParts.join(' · '),
      tone: 'info',
    });
  }

  const crustLossPct = numberIn(record, ['crustLossPct']);
  const replantRecommended =
    record['replantRecommended'] === true ||
    stand['replantRecommended'] === true;
  if (crustLossPct !== undefined && crustLossPct > 0) {
    chips.push({
      label: 'Crust loss',
      value: `${round(crustLossPct)}% stand${
        replantRecommended ? ' · replant recommended' : ''
      }`,
      // The verdict is the engine's; no client-side percent threshold.
      tone: replantRecommended ? 'danger' : 'info',
    });
  }

  if (record['trafficable'] === false) {
    const reason = textIn(record, ['trafficabilityReason'])?.trim();
    chips.push({
      label: 'Field access',
      value:
        reason === undefined || reason.length === 0
          ? 'blocked until dry'
          : reason,
      tone: 'danger',
    });
  }

  const frostDamagePct = numberIn(record, ['frostDamagePct']);
  if (frostDamagePct !== undefined && frostDamagePct > 0) {
    chips.push({
      label: 'Frost damage',
      value: `${round(frostDamagePct)}%${
        record['hailReplantRecommended'] === true ? ' · replant advised' : ''
      }`,
      tone: 'danger',
    });
  }

  const hailDamagePct = numberIn(record, ['hailDamagePct']);
  if (hailDamagePct !== undefined && hailDamagePct > 0) {
    chips.push({
      label: 'Hail damage',
      value: `${round(hailDamagePct)}%`,
      tone: 'danger',
    });
  }

  const predictedFloweringDay = numberIn(record, ['predictedFloweringDay']);
  const floweringHotDays = numberIn(record, ['floweringHotDays']);
  if (predictedFloweringDay !== undefined) {
    chips.push({
      label: 'Flowering',
      value: `day ${predictedFloweringDay}${
        floweringHotDays === undefined
          ? ''
          : ` · ${Math.round(floweringHotDays)} hot day(s)`
      }`,
      tone: (floweringHotDays ?? 0) > 0 ? 'warning' : 'info',
    });
  }

  const gddFraction =
    numberIn(record, ['gddFraction']) ?? numberIn(stand, ['gddFraction']);
  if (gddFraction !== undefined) {
    chips.push({
      label: 'Season GDD',
      value: `${Math.round(gddFraction * 100)}%`,
      tone: 'info',
    });
  }

  const soilTemperatureC = numberIn(record, [
    'soilTemperatureC',
    'soil_temperature_c',
  ]);
  const minSoilTempC =
    numberIn(record, ['minSoilTempC', 'seedbedMinTempC']) ??
    numberIn(stand, ['minSoilTempC', 'seedbedMinTempC']);
  if (soilTemperatureC !== undefined) {
    const frozen = soilTemperatureC <= 0;
    chips.push({
      label: 'Soil temp',
      value: `${round(soilTemperatureC)} °C${
        frozen
          ? ' · frozen ground'
          : minSoilTempC === undefined
            ? ' · seedbed gate not published'
            : ` · gate ${minSoilTempC} °C`
      }`,
      tone: frozen
        ? 'warning'
        : minSoilTempC === undefined
          ? 'info'
          : soilTemperatureC < minSoilTempC
            ? 'warning'
            : 'success',
    });
  }

  const soilWaterMm = numberIn(record, ['soilWaterMm']);
  if (soilWaterMm !== undefined) {
    const band = waterBand(record);
    const status =
      band.low !== undefined && soilWaterMm < band.low
        ? 'low'
        : band.high !== undefined && soilWaterMm > band.high
          ? 'high'
          : undefined;
    chips.push({
      label: 'Soil water',
      value: `${round(soilWaterMm)} mm${status === undefined ? '' : ` · ${status}`}`,
      tone: status === undefined ? 'info' : 'warning',
    });
  }

  const etDeficitMm = numberIn(record, ['etDeficitMm']);
  const etDemandMm = numberIn(record, ['etDemandMm']);
  const waterStressKy = numberIn(record, ['waterStressKy']);
  if (etDeficitMm !== undefined || etDemandMm !== undefined) {
    const share =
      etDeficitMm === undefined || etDemandMm === undefined || etDemandMm <= 0
        ? undefined
        : etDeficitMm / etDemandMm;
    chips.push({
      label: 'ET deficit',
      value: [
        etDeficitMm === undefined ? undefined : `${round(etDeficitMm)} mm`,
        etDemandMm === undefined ? undefined : `of ${round(etDemandMm)} mm demand`,
        waterStressKy === undefined ? undefined : `Ky ${round(waterStressKy)}`,
      ]
        .filter(isDefined)
        .join(' · '),
      tone:
        share === undefined
          ? 'info'
          : share >= 0.5
            ? 'danger'
            : share >= 0.25
              ? 'warning'
              : 'info',
    });
  }

  const compactionProjection = asRecord(record['compactionProjection']);
  const compaction = numberIn(record, ['compaction']);
  if (compaction !== undefined) {
    const band =
      textIn(compactionProjection, ['band']) ??
      (compaction >= 0.67 ? 'high' : compaction >= 0.34 ? 'moderate' : 'low');
    const yieldFactor = numberIn(compactionProjection, ['yieldFactor']);
    const lastTillageYearIndex = numberIn(compactionProjection, [
      'lastTillageYearIndex',
    ]);
    const lastTillageDay = numberIn(compactionProjection, ['lastTillageDay']);
    chips.push({
      label: 'Compaction',
      value: [
        compaction <= 1
          ? `${Math.round(compaction * 100)}%`
          : String(round(compaction)),
        `${band} band`,
        yieldFactor === undefined
          ? undefined
          : `×${round(yieldFactor)} yield`,
      ]
        .filter(isDefined)
        .join(' · '),
      tone:
        band === 'high'
          ? 'danger'
          : band === 'moderate'
            ? 'warning'
            : 'info',
      ...(lastTillageYearIndex === undefined && lastTillageDay === undefined
        ? {}
        : {
            detail: [
              'compaction projection',
              lastTillageDay === undefined
                ? undefined
                : `last tillage Y${(lastTillageYearIndex ?? 0) + 1} d${lastTillageDay}`,
            ]
              .filter(isDefined)
              .join(' · '),
          }),
    });
  }

  const tillageSystem = textIn(record, ['tillageSystem', 'tillage_system']);
  if (tillageSystem !== undefined) {
    chips.push({ label: 'Tillage', value: tillageSystem, tone: 'muted' });
  }

  const stage =
    textIn(record, ['stage', 'growthStage', 'status']) ??
    textIn(stand, ['stage', 'growthStage']);
  if (stage !== undefined) {
    chips.push({ label: 'Stage', value: stage, tone: 'info' });
  }

  return chips.slice(0, MAX_STRESS_CHIPS);
}

/** Where a risk chip's number comes from, so the card can label it. */
export type RiskAuthority = 'advisory' | 'scout' | 'settled' | 'persisted';

export interface RiskChip extends StressChip {
  readonly id: string;
  /** Short "why" line behind the chip, e.g. the profile name. */
  readonly detail?: string;
  readonly authority?: RiskAuthority;
  /** Pressure as a share of its threshold, for the bar and notch. */
  readonly ratio?: number;
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/**
 * Field risk strip: the decision readouts already published on the field
 * observation - pest pressure against its threshold, same-mode spray
 * resistance, pollination shortfall and bloom-spray hive hazard, weed band,
 * wildlife pressure, residue, active amendments, soil water against field
 * capacity, irrigation stage weight and the water gate's next refusal. Every
 * number is read, never re-derived; a missing value stays absent instead of
 * becoming a plausible default.
 */
export function fieldRisk(field: unknown): RiskChip[] {
  const record = asRecord(field);
  const chips: RiskChip[] = [];
  const heatQualityPct = numberIn(record, ['heatQualityPct']);
  if (heatQualityPct !== undefined && heatQualityPct < 100) {
    chips.push({
      id: 'heat-quality',
      label: 'Heat quality',
      value: `${Math.round(heatQualityPct * 10) / 10}%`,
      tone: heatQualityPct < 80 ? 'danger' : 'warning',
      authority: 'persisted',
      detail: 'thermal quality factor from the field quality history',
    });
  }
  const frostGuard = asRecord(record['frostGuard']);
  if (typeof frostGuard['survivalFactor'] === 'number') {
    const armed = frostGuard['armed'] === true;
    chips.push({
      id: 'frost-guard',
      label: 'Frost guard',
      value: `${Math.round(frostGuard['survivalFactor'] * 100)}% survival`,
      tone: armed ? 'success' : 'info',
      authority: 'persisted',
      detail: `armed for day ${String(frostGuard['day'] ?? '?')}${armed ? '' : ' (last armed)'}`,
    });
  }

  const pest = asRecord(record['pestPressure']);
  const pestPressure = numberIn(pest, ['pressure']);
  const actionThreshold = numberIn(pest, ['actionThreshold']);
  if (pestPressure !== undefined) {
    const ratio =
      actionThreshold === undefined || actionThreshold <= 0
        ? undefined
        : Math.round((pestPressure / actionThreshold) * 100) / 100;
    const state =
      ratio === undefined
        ? 'threshold not reported'
        : ratio >= 1
          ? 'above threshold'
          : ratio >= 0.8
            ? 'near threshold'
            : 'below threshold';
    const profileName = textIn(pest, ['profileName', 'profileId']);
    const kind = textIn(pest, ['kind']);
    const provisional = pest['provisional'] === true;
    const degreeDayShare = numberIn(pest, ['degreeDayShare']);
    const scoutingAgeDays = numberIn(pest, ['scoutingAgeDays']);
    chips.push({
      id: 'pest-pressure',
      label: 'Pest pressure',
      value: `${Math.round(pestPressure * 100) / 100}${actionThreshold === undefined ? '' : ` / ${actionThreshold}`} · ${state}`,
      tone:
        ratio === undefined
          ? 'info'
          : ratio >= 1
            ? 'danger'
            : ratio >= 0.8
              ? 'warning'
              : 'success',
      ...(ratio === undefined ? {} : { ratio }),
      authority: 'advisory',
      ...(profileName === undefined &&
      kind === undefined &&
      degreeDayShare === undefined &&
      scoutingAgeDays === undefined &&
      !provisional
        ? {}
        : {
            detail: [
              profileName,
              kind,
              provisional
                ? 'provisional - loss band is estimate/low'
                : undefined,
              degreeDayShare === undefined
                ? undefined
                : `${Math.round(degreeDayShare * 100)}% of degree days`,
              scoutingAgeDays === undefined
                ? undefined
                : scoutingAgeDays === 0
                  ? 'checked today'
                  : `checked ${Math.round(scoutingAgeDays)} day(s) ago`,
            ]
              .filter(isDefined)
              .join(' · '),
          }),
    });
  }

  const resistance = asRecord(record['sprayResistance']);
  const sameMode = numberIn(resistance, ['sameModeResistance']);
  if (sameMode !== undefined && sameMode > 0) {
    const lastSpray = asRecord(resistance['lastSpray']);
    const mode = textIn(lastSpray, ['modeOfAction']);
    const product = textIn(lastSpray, ['productId']);
    const day = numberIn(lastSpray, ['day']);
    chips.push({
      id: 'spray-resistance',
      label: 'Resistance',
      value: `${percent(sameMode)} same-mode`,
      tone: sameMode >= 0.5 ? 'danger' : sameMode >= 0.2 ? 'warning' : 'info',
      authority: 'persisted',
      detail: [
        mode === undefined ? undefined : `mode ${mode}`,
        product,
        day === undefined ? undefined : `day ${day}`,
      ]
        .filter(isDefined)
        .join(' · '),
    });
  }

  const pollination = asRecord(record['pollination']);
  const pollinationFactor = numberIn(pollination, ['factor']);
  const hiveRisk = pollination['bloomSprayHiveRisk'] === true;
  const shortfallPct = numberIn(pollination, ['shortfallPct']);
  if (pollinationFactor !== undefined || hiveRisk) {
    chips.push({
      id: 'pollination',
      label: 'Pollination',
      value:
        pollinationFactor === undefined
          ? 'bee hazard at bloom'
          : `${percent(pollinationFactor)} set${hiveRisk ? ' · bee hazard' : ''}`,
      tone: hiveRisk
        ? 'danger'
        : (shortfallPct ?? 0) >= 10
          ? 'warning'
          : 'info',
      // Modelled until the lot is harvested; never present it as settled.
      authority: 'advisory',
      detail: [
        shortfallPct === undefined
          ? undefined
          : `${round(shortfallPct)}% shortfall`,
        hiveRisk ? 'do not spray beside foraging hives at bloom' : undefined,
      ]
        .filter(isDefined)
        .join(' · '),
    });
  }

  const sclerotiniaPct = numberIn(record, ['sclerotiniaPressurePct']);
  if (sclerotiniaPct !== undefined) {
    chips.push({
      id: 'sclerotinia',
      label: 'Sclerotinia',
      value: `${Math.round(sclerotiniaPct)}% pressure`,
      tone:
        sclerotiniaPct >= 50
          ? 'danger'
          : sclerotiniaPct >= 20
            ? 'warning'
            : 'info',
      authority: 'advisory',
      detail: 'wetness-shaped soilborne pressure before harvest',
    });
  }

  const weedStage = textIn(record, ['weedStage']);
  const weedPressure = numberIn(record, ['weedPressure']);
  if (weedStage !== undefined || weedPressure !== undefined) {
    chips.push({
      id: 'weed-band',
      label: 'Weed band',
      value: [
        weedStage === undefined ? undefined : titleCase(weedStage),
        weedPressure === undefined ? undefined : percent(weedPressure),
      ]
        .filter(isDefined)
        .join(' · '),
      tone:
        weedStage === 'large'
          ? 'danger'
          : weedStage === 'medium'
            ? 'warning'
            : 'info',
      authority: 'advisory',
      detail: 'seedbank stage band; the raw seedbank stays hidden',
    });
  }

  const herbicide = numberIn(record, ['herbicideCarryover']);
  if (herbicide !== undefined) {
    const band = textIn(record, ['herbicideCarryoverBand']);
    const daysToSafe = numberIn(record, ['herbicideDaysToSafe']);
    const plantBack = numberIn(record, ['herbicidePlantBackDays']);
    const lastSprayDay = numberIn(record, ['herbicideLastSprayDay']);
    const daysSinceSpray = numberIn(record, ['herbicideDaysSinceSpray']);
    chips.push({
      id: 'herbicide-carryover',
      label: 'Herbicide carryover',
      value: [
        band === undefined ? undefined : titleCase(band),
        `${percent(herbicide)} residue`,
        daysToSafe === undefined ? undefined : `safe in ${daysToSafe}d`,
      ]
        .filter(isDefined)
        .join(' · '),
      tone:
        band === 'restricted'
          ? 'danger'
          : band === 'caution'
            ? 'warning'
            : 'info',
      authority: 'persisted',
      detail: [
        plantBack === undefined
          ? undefined
          : `plant-back ${plantBack} day(s)`,
        lastSprayDay === undefined
          ? undefined
          : `last spray day ${lastSprayDay}${daysSinceSpray === undefined ? '' : ` (${daysSinceSpray}d ago)`}`,
        'check the following crop before planting',
      ]
        .filter(isDefined)
        .join(' · '),
    });
  }

  const wildlife = asRecord(record['wildlifeObservation']);
  if (Object.keys(wildlife).length > 0) {
    const pressure = wildlife['pressure'];
    const stale = wildlife['stale'] === true;
    const ageDays = numberIn(wildlife, ['observationAgeDays']);
    chips.push({
      id: 'wildlife',
      label: 'Wildlife',
      value: `${typeof pressure === 'number' ? Math.round(pressure * 100) / 100 : 'not published'}${stale ? ' · stale' : ''}`,
      tone: stale ? 'warning' : 'info',
      authority: 'scout',
      detail:
        ageDays === undefined ? undefined : `scouted ${ageDays} day(s) ago`,
    });
  }

  const residueKgHa = numberIn(record, ['residueKgHa']);
  if (residueKgHa !== undefined) {
    chips.push({
      id: 'residue',
      label: 'Residue',
      value: `${Math.round(residueKgHa)} kg/ha`,
      tone: 'muted',
      authority: 'persisted',
    });
  }

  const amendmentCount = numberIn(record, ['amendmentCount']);
  if (amendmentCount !== undefined && amendmentCount > 0) {
    chips.push({
      id: 'amendments',
      label: 'Amended',
      value: `${amendmentCount} active`,
      tone: 'info',
      authority: 'persisted',
      detail: 'slow-release effects persist through the season',
    });
  }

  const soilWaterMm = numberIn(record, ['soilWaterMm']);
  const fieldCapacityMm = numberIn(record, ['fieldCapacityMm']);
  const wiltingPointMm = numberIn(record, ['wiltingPointMm']);
  if (soilWaterMm !== undefined) {
    const fraction =
      fieldCapacityMm === undefined || fieldCapacityMm <= 0
        ? undefined
        : soilWaterMm / fieldCapacityMm;
    chips.push({
      id: 'soil-water',
      label: 'Soil water',
      value:
        fieldCapacityMm === undefined
          ? `${round(soilWaterMm)} mm`
          : `${round(soilWaterMm)} / ${round(fieldCapacityMm)} mm`,
      tone:
        fraction === undefined
          ? 'info'
          : fraction < 0.15
            ? 'danger'
            : fraction < 0.35
              ? 'warning'
              : 'info',
      authority: 'advisory',
      ...(wiltingPointMm === undefined
        ? {}
        : { detail: `wilting point ${round(wiltingPointMm)} mm` }),
    });
  }

  const infiltrationMmPerHour = numberIn(record, [
    'infiltrationCapacityMmPerHour',
    'infiltration_capacity_mm_per_hour',
  ]);
  if (infiltrationMmPerHour !== undefined) {
    chips.push({
      id: 'infiltration',
      label: 'Infiltration',
      value: `${round(infiltrationMmPerHour)} mm/h`,
      tone: 'info',
      authority: 'persisted',
      detail: 'rain soaks in at this rate; a faster storm ponds or runs off',
    });
  }

  const windowAdvice = asRecord(
    asRecord(record['waterBudget'])['irrigationWindowAdvice'],
  );
  const stageWeight = numberIn(windowAdvice, ['weight']);
  if (stageWeight !== undefined) {
    const peakStages = Array.isArray(windowAdvice['peakStages'])
      ? windowAdvice['peakStages'].filter(
          (entry): entry is string => typeof entry === 'string',
        )
      : [];
    const inPeak = windowAdvice['inPeakWindow'] === true;
    chips.push({
      id: 'water-stage',
      label: 'Water stage',
      value: `×${stageWeight}${inPeak ? ' · peak window' : ''}`,
      tone: inPeak ? 'warning' : 'muted',
      authority: 'advisory',
      ...(peakStages.length === 0
        ? {}
        : { detail: `peak: ${peakStages.join(', ')}` }),
    });
  }

  const waterService = asRecord(record['waterService']);
  const gateCode = textIn(waterService, ['nextRejectionCode']);
  if (gateCode !== undefined) {
    const gateReason = textIn(waterService, ['nextRejectionReason']);
    chips.push({
      id: 'water-gate',
      label: 'Water gate',
      value: gateCode.replace(/_/g, ' ').toLowerCase(),
      tone: 'danger',
      authority: 'advisory',
      ...(gateReason === undefined ? {} : { detail: gateReason }),
    });
  }

  const pendingSoilTest = asRecord(record['pendingSoilTest']);
  if (typeof pendingSoilTest['testId'] === 'string') {
    const daysUntil = numberIn(pendingSoilTest, ['daysUntilAvailable']);
    const availableDay = numberIn(pendingSoilTest, ['availableDay']);
    const zoneId = textIn(pendingSoilTest, ['zoneId']);
    chips.push({
      id: 'soil-test-pending',
      label: 'Soil test',
      value:
        daysUntil === undefined
          ? 'results pending'
          : daysUntil === 0
            ? 'results due today'
            : `results in ${daysUntil}d`,
      tone: 'info',
      authority: 'persisted',
      detail: [
        availableDay === undefined ? undefined : `available day ${availableDay}`,
        zoneId === undefined ? 'field-wide' : `zone ${zoneId}`,
      ]
        .filter(isDefined)
        .join(' · '),
    });
  }

  return chips;
}

export interface RotationHint {
  readonly after: string;
  readonly note?: string;
}

const PREVIOUS_KEYS = [
  'previousCropId',
  'previousCrop',
  'lastCropId',
  'lastCrop',
  'priorCropId',
  'priorCrop',
] as const;

const LEGUMES = new Set(['soybean', 'alfalfa', 'drybean', 'covermix']);

function cropIdOf(value: unknown): string | undefined {
  if (typeof value === 'string' && value.length > 0) return value;
  const record = asRecord(value);
  return textIn(record, ['cropId', 'crop_id', 'id', 'name']);
}

function previousCrop(record: Record<string, unknown>): string | undefined {
  for (const key of PREVIOUS_KEYS) {
    const crop = cropIdOf(record[key]);
    if (crop !== undefined) return crop;
  }
  return undefined;
}

function currentCrop(record: Record<string, unknown>): string | undefined {
  return (
    textIn(record, ['cropId', 'crop_id', 'crop']) ?? cropIdOf(record['crop'])
  );
}

function normalizeCrop(cropId: string): string {
  return cropId.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function guideFor(
  crops: readonly unknown[] | undefined,
  cropId: string | undefined,
): CropGuide | undefined {
  if (crops === undefined || cropId === undefined) return undefined;
  const wanted = normalizeCrop(cropId);
  for (const crop of crops) {
    const record = asRecord(crop);
    const id = textIn(record, ['cropId', 'crop_id', 'id']);
    if (id !== undefined && normalizeCrop(id) === wanted)
      return cropGuide(crop);
    const guide = cropGuide(crop);
    if (normalizeCrop(guide.name) === wanted) return guide;
  }
  return undefined;
}

export function rotationHint(
  field: unknown,
  records: readonly EntityRecordView[],
  crops?: readonly unknown[],
): RotationHint | undefined {
  const record = asRecord(field);
  const fieldId = textIn(record, ['fieldId', 'field_id', 'id']);
  let previous = previousCrop(record);
  if (previous === undefined && fieldId !== undefined) {
    for (const entry of records) {
      const fields = asRecord(entry.fields);
      const linked =
        entry.id === fieldId ||
        entry.links?.includes(fieldId) === true ||
        fields['fieldId'] === fieldId ||
        fields['field_id'] === fieldId;
      if (!linked) continue;
      previous = previousCrop(fields);
      if (previous !== undefined) break;
    }
  }
  if (previous === undefined) return undefined;

  const current = currentCrop(record);
  const normalized = normalizeCrop(previous);
  const sameCrop =
    current !== undefined && normalizeCrop(current) === normalized;
  const currentGuide = guideFor(crops, current);
  const previousGuide = guideFor(crops, previous);
  const previousLegumeCredit = previousGuide?.legumeNCreditLbAc;
  const creditSuffix =
    previousLegumeCredit !== undefined && previousLegumeCredit > 0
      ? ` (${previousLegumeCredit} lb N/ac)`
      : '';
  const isOilseed = currentGuide?.category === 'oilseed';
  const currentName = currentGuide?.name ?? 'this crop';
  let note: string | undefined;
  if (sameCrop) {
    note = 'continuous-crop penalty risk';
  } else if (normalized === 'soybean') {
    // The soybean harvest banks legume N in the soil and the next crop reads
    // it; never imply the credit belongs to the next crop's own biology.
    note = `soybean banked legume N in the soil${creditSuffix}`;
    if (isOilseed) note += `; ${currentName} fixes no nitrogen of its own`;
  } else if (LEGUMES.has(normalized)) {
    // The engine excludes canola from the preceding-legume rotation quality
    // credit, so the hint must not promise it to the one successor that is
    // explicitly ineligible.
    note =
      current !== undefined && normalizeCrop(current) === 'canola'
        ? 'canola gets no +2% legume rotation quality credit'
        : `legume N credit possible${creditSuffix}`;
  }
  const previousHostsSclerotinia =
    normalized === 'sunflower' ||
    normalized === 'drybean' ||
    normalized === 'canola' ||
    normalized === 'sunflowerflowers' ||
    normalized === 'cutflowers';
  const currentHostsSclerotinia =
    current !== undefined &&
    (normalizeCrop(current) === 'sunflower' ||
      normalizeCrop(current) === 'drybean' ||
      normalizeCrop(current) === 'canola' ||
      normalizeCrop(current) === 'sunflowerflowers' ||
      normalizeCrop(current) === 'cutflowers');
  if (previousHostsSclerotinia && currentHostsSclerotinia) {
    const sclerotinia =
      'sclerotinia host follows a sclerotinia host - rotate away for 2 years';
    note = note === undefined ? sclerotinia : `${note}; ${sclerotinia}`;
  }
  return { after: previous, ...(note === undefined ? {} : { note }) };
}

export interface CropGuide {
  readonly name: string;
  readonly category?: string;
  readonly daysToMaturity?: number;
  readonly seedRate?: string;
  readonly standLifeYears?: number;
  /** Catalog crop flags (e.g. pollination_dependent, root_crop). */
  readonly flags?: readonly string[];
  /** Catalog pollination effect strength: strong, light or fs25_boosted. */
  readonly pollinationEffect?: string;
  /** Legume N credit (lb/ac) this crop leaves the following crop. */
  readonly legumeNCreditLbAc?: number;
  /** Catalog yield ceiling with its unit, when the crop publishes one. */
  readonly yieldCeiling?: {
    readonly quantity: number;
    readonly unit: string;
  };
}

export function cropGuide(crop: unknown): CropGuide {
  const record = asRecord(crop);
  const cropId = textIn(record, ['cropId', 'crop_id', 'id']);
  const name =
    textIn(record, ['name']) ??
    (cropId === undefined ? 'Crop' : titleCase(cropId));
  const category = textIn(record, ['category']);
  const daysToMaturity = numberIn(record, [
    'daysToMaturity',
    'days_to_maturity',
  ]);
  const quantity = numberIn(record, ['seedRateQuantity', 'seed_rate_quantity']);
  const unit = textIn(record, ['seedRateUnit', 'seed_rate_unit']);
  const standLifeYears = numberIn(record, [
    'standLifeYears',
    'stand_life_years',
  ]);
  const rawFlags = record['flags'];
  const flags = Array.isArray(rawFlags) ? rawFlags.filter(isString) : undefined;
  const pollinationEffect = textIn(record, [
    'pollinationEffect',
    'pollination_effect',
  ]);
  const legumeNCreditLbAc = numberIn(record, ['legumeNCreditLbAc']);
  const yieldCeilingRecord = asRecord(record['yieldCeiling']);
  const yieldCeilingQuantity = numberIn(yieldCeilingRecord, ['quantity']);
  const yieldCeilingUnit = textIn(yieldCeilingRecord, ['unit']);
  const yieldCeiling =
    yieldCeilingQuantity === undefined || yieldCeilingUnit === undefined
      ? undefined
      : { quantity: yieldCeilingQuantity, unit: yieldCeilingUnit };
  return {
    name,
    ...(category === undefined ? {} : { category }),
    ...(daysToMaturity === undefined ? {} : { daysToMaturity }),
    ...(quantity === undefined
      ? {}
      : {
          seedRate: unit === undefined ? `${quantity}` : `${quantity} ${unit}`,
        }),
    ...(standLifeYears === undefined ? {} : { standLifeYears }),
    ...(flags === undefined || flags.length === 0 ? {} : { flags }),
    ...(pollinationEffect === undefined ? {} : { pollinationEffect }),
    ...(legumeNCreditLbAc === undefined ? {} : { legumeNCreditLbAc }),
    ...(yieldCeiling === undefined ? {} : { yieldCeiling }),
  };
}

export interface PlantingCalendarWindow {
  readonly startMonth: number;
  readonly startDay: number;
  readonly endMonth: number;
  readonly endDay: number;
}

export interface PlantingWindows {
  readonly window?: PlantingCalendarWindow;
  readonly optimal?: PlantingCalendarWindow;
}

function calendarWindow(value: unknown): PlantingCalendarWindow | undefined {
  const record = asRecord(value);
  const start = asRecord(record['start']);
  const end = asRecord(record['end']);
  const startMonth = numberIn(start, ['month']);
  const startDay = numberIn(start, ['day']);
  const endMonth = numberIn(end, ['month']);
  const endDay = numberIn(end, ['day']);
  if (
    startMonth === undefined ||
    startDay === undefined ||
    endMonth === undefined ||
    endDay === undefined
  ) {
    return undefined;
  }
  return { startMonth, startDay, endMonth, endDay };
}

/** Catalog planting window and optimum window, when the crop publishes them. */
export function plantingWindows(crop: unknown): PlantingWindows {
  const record = asRecord(crop);
  const planting = asRecord(record['planting']);
  const window =
    calendarWindow(record['plantingWindow']) ??
    calendarWindow(planting['window']);
  const optimal =
    calendarWindow(record['optimalPlantingWindow']) ??
    calendarWindow(planting['optimal_window']);
  return {
    ...(window === undefined ? {} : { window }),
    ...(optimal === undefined ? {} : { optimal }),
  };
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Converts a catalog month/day window into run days for a 365-day strip. */
export function calendarWindowRunDays(
  window: PlantingCalendarWindow | undefined,
): { readonly startDay: number; readonly endDay: number } | undefined {
  if (window === undefined) return undefined;
  const dayOfYear = (month: number, day: number): number => {
    let total = 0;
    for (
      let index = 0;
      index < month - 1 && index < MONTH_DAYS.length;
      index += 1
    ) {
      total += MONTH_DAYS[index] ?? 0;
    }
    return Math.min(365, Math.max(1, total + day));
  };
  return {
    startDay: dayOfYear(window.startMonth, window.startDay),
    endDay: dayOfYear(window.endMonth, window.endDay),
  };
}

export interface Band {
  readonly min: number;
  readonly max: number;
}

/** Handling bands a crop publishes for harvest, storage and drying. */
export interface CropHandlingProfile {
  readonly handlingClass?: string;
  readonly moistureKind?: string;
  readonly idealHarvest?: Band;
  readonly safeStorage?: Band;
  readonly severeMoisturePct?: number;
  readonly dryingGatePct?: number;
  readonly drydownPctPerDay?: number;
  readonly testWeightLbPerBu?: Band;
  readonly shortTermHoldingHours?: Band;
}

function bandIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): Band | undefined {
  for (const key of keys) {
    const raw = record[key];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return { min: raw, max: raw };
    }
    const range = asRecord(raw);
    const min = numberIn(range, ['min']);
    const max = numberIn(range, ['max']);
    if (min !== undefined && max !== undefined) return { min, max };
    if (min !== undefined) return { min, max: min };
  }
  return undefined;
}

/**
 * Crop handling profile: the market band, safe-storage band, severe gate,
 * drying gate, field drydown, test weight and holding hours the catalog
 * publishes. Reads the projected `handling` block, or the same keys flat.
 */
export function cropHandlingProfile(
  crop: unknown,
): CropHandlingProfile | undefined {
  const record = asRecord(crop);
  const handling = asRecord(record['handling']);
  const source = Object.keys(handling).length === 0 ? record : handling;
  const idealHarvest = bandIn(source, [
    'idealHarvestMoisturePct',
    'idealHarvest',
    'ideal_harvest_moisture_pct',
  ]);
  const safeStorage = bandIn(source, [
    'safeStorageMoisturePct',
    'safeStorage',
    'safe_storage_moisture_pct',
  ]);
  const severeMoisturePct = numberIn(source, [
    'severeMoisturePct',
    'elevatorSevereMoisturePct',
    'elevator_severe_moisture_pct',
  ]);
  const dryingGatePct = numberIn(source, [
    'dryingGatePct',
    'elevatorDryingGatePct',
    'elevator_drying_gate_pct',
  ]);
  const drydownPctPerDay = numberIn(source, [
    'drydownPctPerDay',
    'fieldDrydownRatePctPerDay',
    'field_drydown_rate_pct_per_day',
  ]);
  const testWeightLbPerBu = bandIn(source, [
    'testWeightLbPerBu',
    'test_weight_lb_per_bu',
  ]);
  const shortTermHoldingHours = bandIn(source, [
    'shortTermHoldingHours',
    'short_term_holding_hours',
  ]);
  const handlingClass = textIn(source, ['handlingClass', 'handling_class']);
  const moistureKind = textIn(source, ['moistureKind', 'moisture_kind']);
  if (
    idealHarvest === undefined &&
    safeStorage === undefined &&
    severeMoisturePct === undefined &&
    dryingGatePct === undefined &&
    drydownPctPerDay === undefined &&
    testWeightLbPerBu === undefined &&
    shortTermHoldingHours === undefined &&
    handlingClass === undefined &&
    moistureKind === undefined
  ) {
    return undefined;
  }
  return {
    ...(handlingClass === undefined ? {} : { handlingClass }),
    ...(moistureKind === undefined ? {} : { moistureKind }),
    ...(idealHarvest === undefined ? {} : { idealHarvest }),
    ...(safeStorage === undefined ? {} : { safeStorage }),
    ...(severeMoisturePct === undefined ? {} : { severeMoisturePct }),
    ...(dryingGatePct === undefined ? {} : { dryingGatePct }),
    ...(drydownPctPerDay === undefined ? {} : { drydownPctPerDay }),
    ...(testWeightLbPerBu === undefined ? {} : { testWeightLbPerBu }),
    ...(shortTermHoldingHours === undefined ? {} : { shortTermHoldingHours }),
  };
}

export interface HarvestMoistureReadout {
  readonly valuePct: number;
  readonly estimate: boolean;
  readonly idealHarvest?: Band;
  readonly safeStorage?: Band;
  readonly severeMoisturePct?: number;
  readonly dryingGatePct?: number;
}

export interface HarvestReadiness {
  readonly ready: boolean;
  readonly reasons: readonly string[];
  readonly moisture?: HarvestMoistureReadout;
  /** Engine harvest quality haircut and the weather/moisture inputs behind it. */
  readonly harvestHaircut?: {
    readonly valueFactor: number;
    readonly quantityFactor: number;
    readonly haircutPct: number;
    readonly grade?: string;
    readonly moisturePct?: number | null;
    readonly daysDelayed: number;
    readonly rainDamagePct?: number;
  };
  /** Field-side Fusarium/DON risk percent for barley, when published. */
  readonly donRiskPct?: number;
  /** Settlement shatter-loss share (percent) from the harvest explain block. */
  readonly shatterLossPct?: number;
}

export function harvestReadiness(
  field: unknown,
  crop?: unknown,
): HarvestReadiness {
  const record = asRecord(field);
  const stand = asRecord(record['crop']);
  const guide = crop === undefined ? undefined : cropGuide(crop);
  const subject = guide?.name ?? 'Crop';
  const stage =
    textIn(record, ['stage', 'growthStage', 'status']) ??
    textIn(stand, ['stage', 'growthStage']);
  const gddFraction =
    numberIn(record, ['gddFraction']) ?? numberIn(stand, ['gddFraction']);
  const directMoisture =
    numberIn(record, [
      'moisturePct',
      'grainMoisturePct',
      'harvestMoisturePct',
      'moisture',
    ]) ??
    numberIn(stand, [
      'moisturePct',
      'grainMoisturePct',
      'harvestMoisturePct',
      'moisture',
    ]);
  // The engine publishes the harvest moisture estimate inside the explain
  // block; a top-level search alone reports "no moisture" while an estimate
  // exists. Keep the source so the card can label it as an estimate.
  const explain = asRecord(record['explain']);
  const qualitySplit = asRecord(explain['qualitySplit']);
  const explainMoisture = numberIn(qualitySplit, ['moisturePct']);
  const explainTestWeight = numberIn(qualitySplit, ['testWeight']);
  const haircutRecord = asRecord(explain['harvestHaircut']);
  const haircutValueFactor = numberIn(haircutRecord, ['valueFactor']);
  const haircutQuantityFactor = numberIn(haircutRecord, ['quantityFactor']);
  const haircutPct = numberIn(haircutRecord, ['haircutPct']);
  const haircutDaysDelayed = numberIn(haircutRecord, ['daysDelayed']);
  const haircutGrade = textIn(haircutRecord, ['grade']);
  const haircutRain = numberIn(haircutRecord, ['rainDamagePct']);
  const donRiskPct = numberIn(explain, ['donRiskPct']);
  const shatterLimiter = (Array.isArray(explain['yieldLimiters'])
    ? explain['yieldLimiters']
    : []
  )
    .map(asRecord)
    .find((entry) => entry['factor'] === 'shatter-loss');
  const shatterLossPct =
    shatterLimiter === undefined
      ? undefined
      : numberIn(shatterLimiter, ['magnitudePct']);
  const harvestHaircut =
    haircutValueFactor === undefined ||
    haircutQuantityFactor === undefined ||
    haircutPct === undefined ||
    haircutDaysDelayed === undefined
      ? undefined
      : {
          valueFactor: haircutValueFactor,
          quantityFactor: haircutQuantityFactor,
          haircutPct,
          ...(haircutGrade === undefined ? {} : { grade: haircutGrade }),
          daysDelayed: haircutDaysDelayed,
          ...(haircutRain === undefined ? {} : { rainDamagePct: haircutRain }),
        };
  const moisturePct = directMoisture ?? explainMoisture;
  const moistureIsEstimate =
    directMoisture === undefined && explainMoisture !== undefined;

  const reasons: string[] = [];
  let ready = false;
  if (stage !== undefined && /mature|ready|harvest/i.test(stage)) {
    ready = true;
    reasons.push(`${subject} stage ${stage} is harvest-ready.`);
  } else if (stage !== undefined) {
    reasons.push(`${subject} stage ${stage} is not mature yet.`);
  }

  if (gddFraction !== undefined) {
    const pct = Math.round(gddFraction * 100);
    if (gddFraction >= 1) {
      ready = true;
      reasons.push(`GDD target reached (${pct}%).`);
    } else {
      reasons.push(`GDD at ${pct}% of target.`);
    }
  }

  if (explainTestWeight !== undefined) {
    reasons.push(
      `Test weight ${round(explainTestWeight)} lb/bu from the engine quality split.`,
    );
  }
  const handling = crop === undefined ? undefined : cropHandlingProfile(crop);
  const market = handling?.idealHarvest;
  const storage = handling?.safeStorage;
  const severe = handling?.severeMoisturePct;
  const produce = handling?.handlingClass === 'produce';
  if (moisturePct !== undefined) {
    const label = moistureIsEstimate
      ? `Estimated moisture ${round(moisturePct)}%`
      : `Moisture ${round(moisturePct)}%`;
    if (produce) {
      // Fruit water is maturity, not grain moisture: never a drying charge.
      if (market !== undefined && moisturePct > market.max) {
        reasons.push(
          `${label} fruit water is above the ${market.min}-${market.max}% mature band; immature fruit is graded down, not dried.`,
        );
      } else if (market !== undefined && moisturePct < market.min) {
        reasons.push(
          `${label} fruit water is below the ${market.min}-${market.max}% mature band; check the fruit before hand-harvest.`,
        );
      } else if (market !== undefined) {
        reasons.push(
          `${label} fruit water is inside the ${market.min}-${market.max}% mature band.`,
        );
      } else {
        reasons.push(
          `${label} is fruit water, not grain moisture; no elevator drying gate applies.`,
        );
      }
    } else if (
      market !== undefined ||
      storage !== undefined ||
      severe !== undefined
    ) {
      if (severe !== undefined && moisturePct > severe) {
        reasons.push(
          `${label} is above the ${severe}% severe gate; the elevator may reject it.`,
        );
      } else if (storage !== undefined && moisturePct <= storage.max) {
        reasons.push(
          `${label} is inside the ${storage.min}-${storage.max}% safe-storage band.`,
        );
      } else if (
        market !== undefined &&
        moisturePct >= market.min &&
        moisturePct <= market.max
      ) {
        reasons.push(
          `${label} is inside the ${market.min}-${market.max}% market band; dry before binning.`,
        );
      } else if (market !== undefined && moisturePct > market.max) {
        reasons.push(
          `${label} is above the ${market.min}-${market.max}% market band; dry before storage or expect a drying charge.`,
        );
      } else {
        const floor = market?.min ?? storage?.min;
        reasons.push(
          `${label} is below the ${floor ?? 0}% band; harvest losses rise when the crop is too dry.`,
        );
      }
      const rate = handling?.drydownPctPerDay;
      if (
        rate !== undefined &&
        rate > 0 &&
        market !== undefined &&
        moisturePct > market.max
      ) {
        const days = Math.ceil((moisturePct - market.max) / rate);
        reasons.push(
          `At the published ${rate}%/day drydown, about ${days} more day(s) to the ${market.max}% market band (estimate).`,
        );
      }
    } else {
      reasons.push(
        moisturePct > 15
          ? `${label} is above 15%; dry before storage or expect a drying charge.`
          : `${label} is inside the 15% harvest window.`,
      );
    }
  }

  if (donRiskPct !== undefined) {
    reasons.push(
      `Fusarium/DON risk ${round(donRiskPct)}% at harvest; a high reading rejects malting barley to sample.`,
    );
  }
  if (shatterLossPct !== undefined && shatterLossPct > 0) {
    reasons.push(
      `Grain-set shatter loss ${round(shatterLossPct)}% of yield from the engine harvest explain block.`,
    );
  }

  if (stage === undefined && gddFraction === undefined) {
    reasons.push('No stage or GDD reported for this field.');
  }

  return {
    ready,
    reasons,
    ...(harvestHaircut === undefined ? {} : { harvestHaircut }),
    ...(donRiskPct === undefined ? {} : { donRiskPct }),
    ...(shatterLossPct === undefined ? {} : { shatterLossPct }),
    ...(moisturePct === undefined
      ? {}
      : {
          moisture: {
            valuePct: round(moisturePct),
            estimate: moistureIsEstimate,
            ...(market === undefined ? {} : { idealHarvest: market }),
            ...(storage === undefined ? {} : { safeStorage: storage }),
            ...(severe === undefined ? {} : { severeMoisturePct: severe }),
            ...(handling?.dryingGatePct === undefined
              ? {}
              : { dryingGatePct: handling.dryingGatePct }),
          },
        }),
  };
}

const MAX_LOSS_LINES = 8;

function mentionsId(record: Record<string, unknown>, id: string): boolean {
  if (record['fieldId'] === id || record['field_id'] === id) return true;
  const affected = record['affectedIds'];
  if (Array.isArray(affected) && affected.includes(id)) return true;
  const data = asRecord(record['data']);
  return Object.values(data).some(
    (value) => value === id || (Array.isArray(value) && value.includes(id)),
  );
}

export function lossExplanations(
  alerts: readonly unknown[],
  fieldId: string,
): string[] {
  const id = fieldId.trim();
  if (id === '') return [];
  const needle = id.toLowerCase();
  const lines: string[] = [];
  for (const raw of alerts) {
    if (lines.length >= MAX_LOSS_LINES) break;
    const alert = asRecord(raw);
    const texts = ['message', 'title', 'summary', 'text', 'label']
      .map((key) => alert[key])
      .filter(
        (value): value is string =>
          typeof value === 'string' && value.length > 0,
      );
    const mentioned =
      texts.some((text) => text.toLowerCase().includes(needle)) ||
      mentionsId(alert, id);
    if (!mentioned) continue;
    lines.push(texts[0] ?? id);
  }
  return lines;
}

export interface BinRow {
  readonly lotId: string;
  readonly productId: string;
  readonly structureId?: string;
  readonly moisturePct?: number;
  readonly holdingWindowExceeded?: boolean;
  readonly siloHeatingRisk?: boolean;
}

export function binStrip(storageLots: readonly unknown[]): BinRow[] {
  const rows: BinRow[] = [];
  for (const raw of storageLots) {
    const lot = asRecord(raw);
    const lotId = textIn(lot, ['lotId', 'lot_id', 'id']);
    if (lotId === undefined) continue;
    const productId = textIn(lot, ['productId', 'product_id']) ?? 'unknown';
    const structureId = textIn(lot, [
      'storageStructureId',
      'structureId',
      'storage_structure_id',
    ]);
    const moisturePct = numberIn(lot, ['moisturePct', 'moisture_pct']);
    rows.push({
      lotId,
      productId,
      ...(structureId === undefined ? {} : { structureId }),
      ...(moisturePct === undefined ? {} : { moisturePct }),
      ...(lot['holdingWindowExceeded'] === true
        ? { holdingWindowExceeded: true }
        : {}),
      ...(lot['siloHeatingRisk'] === true ? { siloHeatingRisk: true } : {}),
    });
  }
  return rows;
}

export interface FieldRotationRow {
  readonly cropId: string;
  readonly accepted: boolean;
  readonly rejected: boolean;
  readonly penaltyFactor?: number;
  readonly requiredIntervalYears?: number;
  readonly consecutiveYears?: number;
  readonly reasons: readonly string[];
  readonly advice?: string;
  readonly waitUntilYearIndex?: number;
  readonly alternativeCropId?: string;
}

export interface FieldSeasonRow {
  readonly cropId: string;
  readonly yearIndex?: number;
  readonly yieldPerAcre?: number;
}

export interface FieldHistoryRow {
  readonly fieldId: string;
  readonly seasons: readonly string[];
  /** The same seasons with the year and settled yield the engine reports. */
  readonly seasonRows?: readonly FieldSeasonRow[];
  readonly distinctCrops: number;
  readonly diversityIndex?: number;
  /** Crop-years with no recorded crop between the earliest and latest season. */
  readonly gapYears?: readonly number[];
  readonly rotation?: FieldRotationRow;
}

/** Reads the bounded crop-history desk projection for one field. */
export function fieldHistoryRow(
  fieldHistory: readonly unknown[] | undefined,
  fieldId: string,
): FieldHistoryRow | undefined {
  for (const raw of fieldHistory ?? []) {
    const record = asRecord(raw);
    if (record['fieldId'] !== fieldId) continue;
    const seasonRows = (
      Array.isArray(record['seasons']) ? record['seasons'] : []
    ).flatMap((season): FieldSeasonRow[] => {
      if (typeof season === 'string') return [{ cropId: season }];
      const entry = asRecord(season);
      const cropId = entry['cropId'];
      if (typeof cropId !== 'string') return [];
      return [
        {
          cropId,
          ...(typeof entry['yearIndex'] === 'number'
            ? { yearIndex: entry['yearIndex'] }
            : {}),
          ...(typeof entry['yieldPerAcre'] === 'number'
            ? { yieldPerAcre: entry['yieldPerAcre'] }
            : {}),
        },
      ];
    });
    const seasons = seasonRows.map((season) => season.cropId);
    const distinctCrops =
      typeof record['distinctCrops'] === 'number'
        ? record['distinctCrops']
        : new Set(seasons).size;
    const rawRotation = asRecord(record['rotation']);
    const rotation =
      typeof rawRotation['cropId'] !== 'string'
        ? undefined
        : {
            cropId: rawRotation['cropId'] as string,
            accepted: rawRotation['accepted'] === true,
            rejected: rawRotation['rejected'] === true,
            ...(typeof rawRotation['penaltyFactor'] === 'number'
              ? { penaltyFactor: rawRotation['penaltyFactor'] }
              : {}),
            ...(typeof rawRotation['requiredIntervalYears'] === 'number'
              ? { requiredIntervalYears: rawRotation['requiredIntervalYears'] }
              : {}),
            ...(typeof rawRotation['consecutiveYears'] === 'number'
              ? { consecutiveYears: rawRotation['consecutiveYears'] }
              : {}),
            reasons: (Array.isArray(rawRotation['reasons'])
              ? rawRotation['reasons']
              : []
            ).filter(isString),
            ...(typeof rawRotation['advice'] === 'string'
              ? { advice: rawRotation['advice'] }
              : {}),
            ...(typeof rawRotation['waitUntilYearIndex'] === 'number'
              ? { waitUntilYearIndex: rawRotation['waitUntilYearIndex'] }
              : {}),
            ...(typeof rawRotation['alternativeCropId'] === 'string'
              ? { alternativeCropId: rawRotation['alternativeCropId'] }
              : {}),
          };
    const rawGapYears = (
      Array.isArray(record['gapYears']) ? record['gapYears'] : []
    ).filter((value): value is number => typeof value === 'number');
    const reportedYears = seasonRows
      .map((season) => season.yearIndex)
      .filter((year): year is number => year !== undefined);
    const derivedGapYears =
      reportedYears.length < 2
        ? []
        : Array.from(
            {
              length:
                Math.max(...reportedYears) - Math.min(...reportedYears) + 1,
            },
            (_, offset) => Math.min(...reportedYears) + offset,
          ).filter((year) => !reportedYears.includes(year));
    const gapYears = rawGapYears.length > 0 ? rawGapYears : derivedGapYears;
    return {
      fieldId,
      seasons,
      seasonRows,
      distinctCrops,
      ...(typeof record['diversityIndex'] === 'number'
        ? { diversityIndex: record['diversityIndex'] }
        : {}),
      ...(gapYears.length === 0 ? {} : { gapYears }),
      ...(rotation === undefined ? {} : { rotation }),
    };
  }
  return undefined;
}

export interface GddCurveStage {
  readonly stage: string;
  readonly fraction: number;
  readonly gdd: number;
}

export interface GddCurve {
  readonly targetGdd: number;
  readonly accruedGdd: number;
  readonly dailyDemandGdd?: number;
  readonly currentStage?: string;
  readonly stages: readonly GddCurveStage[];
}

/** Thermal-time demand curve published by the field observation. */
export function gddCurveOf(field: unknown): GddCurve | undefined {
  const record = asRecord(field);
  const curve = asRecord(record['gddCurve']);
  const targetGdd = numberIn(curve, ['targetGdd']);
  if (targetGdd === undefined || targetGdd <= 0) return undefined;
  const accruedGdd = numberIn(curve, ['accruedGdd']) ?? 0;
  const dailyDemandGdd = numberIn(curve, ['dailyDemandGdd']);
  const currentStage = textIn(curve, ['currentStage']);
  const stages = Array.isArray(curve['stages'])
    ? curve['stages'].flatMap((raw): GddCurveStage[] => {
        const stage = asRecord(raw);
        const name = textIn(stage, ['stage']);
        const fraction = numberIn(stage, ['fraction']);
        const gdd = numberIn(stage, ['gdd']);
        if (name === undefined || fraction === undefined || gdd === undefined) {
          return [];
        }
        return [{ stage: name, fraction, gdd }];
      })
    : [];
  return {
    targetGdd,
    accruedGdd,
    ...(dailyDemandGdd === undefined ? {} : { dailyDemandGdd }),
    ...(currentStage === undefined ? {} : { currentStage }),
    stages,
  };
}

export interface DrydownPoint {
  readonly dayOffset: number;
  readonly moisturePct: number;
}

export interface DrydownSeries {
  readonly todayMoisturePct: number;
  readonly equilibriumPct: number;
  readonly drydownPctPerDay?: number;
  readonly safeStorageMinPct?: number;
  readonly safeStorageMaxPct?: number;
  readonly series: readonly DrydownPoint[];
}

/** Per-field drydown series published inside the harvest explain block. */
export function drydownSeriesOf(field: unknown): DrydownSeries | undefined {
  const record = asRecord(field);
  const explain = asRecord(record['explain']);
  const drydown = asRecord(explain['drydown']);
  const todayMoisturePct = numberIn(drydown, ['todayMoisturePct']);
  const equilibriumPct = numberIn(drydown, ['equilibriumPct']);
  if (todayMoisturePct === undefined || equilibriumPct === undefined) {
    return undefined;
  }
  const drydownPctPerDay = numberIn(drydown, ['drydownPctPerDay']);
  const safeStorageMinPct = numberIn(drydown, ['safeStorageMinPct']);
  const safeStorageMaxPct = numberIn(drydown, ['safeStorageMaxPct']);
  const series = Array.isArray(drydown['series'])
    ? drydown['series'].flatMap((raw): DrydownPoint[] => {
        const point = asRecord(raw);
        const dayOffset = numberIn(point, ['dayOffset']);
        const moisturePct = numberIn(point, ['moisturePct']);
        if (dayOffset === undefined || moisturePct === undefined) return [];
        return [{ dayOffset, moisturePct }];
      })
    : [];
  return {
    todayMoisturePct,
    equilibriumPct,
    ...(drydownPctPerDay === undefined ? {} : { drydownPctPerDay }),
    ...(safeStorageMinPct === undefined ? {} : { safeStorageMinPct }),
    ...(safeStorageMaxPct === undefined ? {} : { safeStorageMaxPct }),
    series,
  };
}
