/** Applies the full label checker to a spray request and records priced cuts. */
import {
  type ApplicationConditions,
  applicationViolationReasons,
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  type LabelViolationReason,
  protectionProductLabel,
  sprayerCoverageFactor,
} from '../engine/application-constraints.ts';
import {
  bloomSprayHiveRisk,
  effectiveHives,
  rentedHivesForField,
} from '../engine/bees.ts';
import { nearestSensitiveNeighbour } from '../engine/community.ts';
import { recordViolation } from '../engine/compliance.ts';
import type { ZonePlot } from '../engine/spatial-nutrients-spray-health.ts';
import { productMode } from '../engine/sprayer-hygiene.ts';
import type { FarmState } from '../engine/state/types.ts';
import { dailyWeather } from '../engine/weather.ts';

/** Maps a label reason to the compliance violation kind it records. */
function violationKindForLabelReason(reason: LabelViolationReason) {
  switch (reason) {
    case 'WIND_SPEED':
    case 'DRIFT_OFF_TARGET':
      return 'spray_drift' as const;
    case 'MAX_RATE':
      return 'spray_label' as const;
    case 'POLLINATOR':
      return 'spray_pollinator' as const;
    case 'INVERSION':
      return 'spray_inversion' as const;
    case 'RAINFAST':
      return 'spray_rainfast' as const;
    case 'TEMPERATURE':
      return 'spray_temperature' as const;
    case 'ANNUAL_RATE':
      return 'spray_annual_rate' as const;
    case 'STAGE_CUTOFF':
      return 'spray_stage' as const;
    case 'PLANT_BACK':
      return 'spray_plant_back' as const;
    case 'BUFFER':
      return 'spray_buffer' as const;
    case 'RUP_UNCERTIFIED':
      return 'spray_rup' as const;
    default:
      return undefined;
  }
}

/** Human-readable warning strings for the tool response. */
function sprayWarningForLabelReason(
  reason: LabelViolationReason,
  rateValue?: number,
): string {
  switch (reason) {
    case 'MAX_RATE':
      return `over_rate:${rateValue ?? '?'}L/ac`;
    case 'WIND_SPEED':
    case 'DRIFT_OFF_TARGET':
      return 'high_wind';
    case 'POLLINATOR':
      return 'bloom_spray:pollinator_hazard';
    case 'INVERSION':
      return 'inversion:droplet_trap';
    case 'RAINFAST':
      return 'rainfast_not_met';
    case 'TEMPERATURE':
      return 'temperature_outside_label';
    case 'ANNUAL_RATE':
      return 'annual_rate_exceeded';
    case 'STAGE_CUTOFF':
      return 'stage_cutoff';
    case 'PLANT_BACK':
      return 'plant_back_interval';
    case 'BUFFER':
      return 'buffer_setback';
    case 'RUP_UNCERTIFIED':
      return 'rup_uncertified';
    default:
      return reason.toLowerCase();
  }
}

// @lat: [[tool-domains#Tool domains#Work-order tools]]
/** Evaluates every spray label cut and returns the flagged state plus warnings. */
export function applySprayLabelChecks(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly productId: string;
  readonly rateLPerAcre: number;
  readonly seed: string;
  readonly operatorId: string;
  readonly setup?: {
    readonly nozzleId?: string;
    readonly pressurePsi?: number;
    readonly boomHeightM?: number;
    readonly waterVolumeLPerAc?: number;
    readonly tankMixIds?: readonly string[];
    readonly expiredStockOverride?: boolean;
  };
}): {
  readonly state: FarmState;
  readonly warnings: string[];
  /** Persisted on the spray effect so the resistance gate reads one mode. */
  readonly modeOfAction: string;
} {
  const label = CROP_PROTECTION_LABELS[input.productId];
  if (label === undefined) {
    return {
      state: input.state,
      warnings: [
        `UNLABELLED_PRODUCT:${input.productId};enablingTool=spray_field`,
      ],
      modeOfAction: productMode(input.productId) ?? input.productId,
    };
  }
  const weather = dailyWeather(input.seed, input.state.clock.day);
  const windMph = weather.windMs * 2.2369362920544;
  const temperatureF = (weather.tMaxC * 9) / 5 + 32;
  const stage = input.field.cropStand?.stage;
  const cropId = input.field.cropStand?.cropId;
  const hoursSinceRain = weather.precipMm > 0 ? 0 : 48;
  // Calm clear mornings are the classic inversion window for droplets.
  const inversion =
    label.inversionSensitive === true &&
    weather.windMs < 1.2 &&
    weather.precipMm === 0 &&
    weather.tMaxC - weather.tMinC >= 12;
  const productLabel = protectionProductLabel(input.productId, label);
  const operatorWorker =
    input.operatorId.length === 0
      ? undefined
      : input.state.labour?.workers.find(
          (worker) => worker.id === input.operatorId,
        );
  const applicatorCertified =
    input.operatorId.length === 0 || input.operatorId === 'W-owner'
      ? true
      : operatorWorker?.certifications?.includes('sprayer_applicator') === true;
  const towards = nearestSensitiveNeighbour(input.state);
  const bearingDeg =
    towards === undefined
      ? null
      : towards.bearing === 'north'
        ? 0
        : towards.bearing === 'east'
          ? 90
          : towards.bearing === 'south'
            ? 180
            : 270;
  const directionDelta =
    bearingDeg === null
      ? 180
      : Math.abs(
          ((((weather.windDirectionDeg - bearingDeg + 540) % 360) + 360) %
            360) -
            180,
        );
  const conditions = {
    windMph,
    windTowardSensitive: directionDelta <= 45,
    inversion,
    hoursSinceRain,
    temperatureF,
    day: input.state.clock.day,
    ...(stage === undefined || stage === 'failed' ? {} : { cropStage: stage }),
    ...(cropId === undefined ? {} : { cropId }),
    stageLadder: CROP_STAGE_LADDER,
    bloomActive: stage === 'flowering',
    coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering',
    applicatorCertified,
    rateLbPerAcre: input.rateLPerAcre,
    annualAppliedLbPerAcre:
      input.field.sprayRateByProduct?.[input.productId] ?? 0,
  };
  // The official checker decides the first refusal; the full scan lists every
  // additional label cut so the tool can record each one.
  const first = checkApplicationLabel(productLabel, conditions);
  const reasons = [...applicationViolationReasons(productLabel, conditions)];
  if (
    !first.allowed &&
    first.reason !== undefined &&
    !reasons.includes(first.reason)
  ) {
    reasons.push(first.reason);
  }
  let flagged = input.state;
  const warnings: string[] = [];
  for (const reason of reasons) {
    const kind = violationKindForLabelReason(reason);
    if (kind === undefined) continue;
    warnings.push(
      sprayWarningForLabelReason(
        reason,
        reason === 'MAX_RATE' ? input.rateLPerAcre : undefined,
      ),
    );
    flagged = recordViolation(flagged, { kind, fieldId: input.field.id });
  }
  // Sub-label dosing: shaving the rate trains resistance and forces retreatment.
  const maxRate = label.maxRateLPerAcre;
  if (input.rateLPerAcre < maxRate * 0.85) {
    warnings.push(`under_rate:${input.rateLPerAcre}L/ac`);
    flagged = recordViolation(flagged, {
      kind: 'spray_label',
      fieldId: input.field.id,
    });
  }
  // SB-04: pollinator adjacency is advisory, never a BLOCKING label reason.
  // Name the active apiary contract so an agent can relocate hives (or accept
  // the priced bloom hazard) through manage_bees / spray_field.
  const activeApiaryContracts = (input.state.apiaryContracts ?? []).filter(
    (contract) =>
      contract.status === 'accepted' &&
      contract.yearIndex === input.state.clock.yearIndex &&
      input.state.clock.day >= contract.startDay &&
      input.state.clock.day <= contract.endDay,
  );
  if (
    cropId !== undefined &&
    bloomSprayHiveRisk({
      cropId,
      effectiveHives:
        effectiveHives(input.state.apiary) +
        rentedHivesForField(
          input.state,
          input.field.id,
          input.state.clock.yearIndex,
          input.state.clock.day,
        ),
      sprayedAtBloom: stage === 'flowering',
    })
  ) {
    warnings.push(
      `POLLINATOR_ADJACENCY:foraging_hives_near_bloom_spray;apiary_contracts=${activeApiaryContracts.map((contract) => contract.id).join(',') || 'none'};enabling_tools=manage_bees,spray_field`,
    );
  }
  // Streaky coverage from an uncalibrated sprayer: misses and burns in one pass.
  if (input.setup !== undefined) {
    const coverage = sprayerCoverageFactor({
      nozzleId: input.setup.nozzleId,
      pressurePsi: input.setup.pressurePsi,
      boomHeightM: input.setup.boomHeightM,
      waterVolumeLPerAc: input.setup.waterVolumeLPerAc,
    });
    if (coverage < 1) {
      warnings.push(`streaky_coverage:${coverage}`);
    }
    if (input.setup.expiredStockOverride === true) {
      warnings.push('expired_stock_override:supervisor_consent_logged');
    }
  }
  return {
    state: flagged,
    warnings,
    modeOfAction: productMode(input.productId) ?? input.productId,
  };
}

/* ---------------- Zone-scoped gates (realism_v1, Phase 2 §E) ------------ */

/**
 * Legal-mirror blocks: the only label cuts that refuse a zoned spray order in
 * `realism_v1`. Off-label rates (MAX_RATE/ANNUAL_RATE/under-rate), wind,
 * drift, inversion, rainfast, temperature, pollinator, stage cut-off and RUP
 * certification BOOK (violation + warning, priced per zone at commit) but
 * never block — per the Clarkson-law constraint. Drift geometry stays
 * provisional: this gate reuses the label thresholds untouched (`zoneLabelCheck`
 * warns on the same cuts in-module) and retunes nothing.
 */
export const BLOCKING_LABEL_REASONS: ReadonlySet<LabelViolationReason> =
  new Set<LabelViolationReason>([
    'PHI',
    'REI',
    'PLANT_BACK',
    'BUFFER',
    'CROP_UNLABELED',
  ]);

/**
 * Strict-policy additions: stage cut-offs, pollinator hazards, application
 * rate, annual caps, restricted-use certification, wind, rainfast and
 * inversion refuse rather than being priced. Standard runs keep the legacy
 * priced set.
 */
export const STRICT_BLOCKING_LABEL_REASONS: ReadonlySet<LabelViolationReason> =
  new Set<LabelViolationReason>([
    'STAGE_CUTOFF',
    'POLLINATOR',
    'MAX_RATE',
    'ANNUAL_RATE',
    'RUP_UNCERTIFIED',
    'WIND_SPEED',
    'DRIFT_OFF_TARGET',
    'RAINFAST',
    'INVERSION',
  ]);

/** True when a label cut refuses a zoned order instead of booking. */
export function isBlockingLabelReason(
  reason: LabelViolationReason,
  strict = false,
): boolean {
  return (
    BLOCKING_LABEL_REASONS.has(reason) ||
    (strict && STRICT_BLOCKING_LABEL_REASONS.has(reason))
  );
}

/** One zone refused on a legal-mirror cut. */
export interface ZoneSprayBlock {
  readonly zoneId: string;
  readonly reason: LabelViolationReason;
  readonly detail?: string;
}

export type LabelPolicy = 'strict' | 'standard';

/** Optional legal-mirror context a create path can pass through. */
export interface ZoneSprayLegalContext {
  readonly harvestDay?: number;
  readonly hoursSinceApplication?: number;
  readonly plantBackElapsedDays?: number;
  readonly distanceToSensitiveM?: number;
  /** Required zone/ticket setback; overrides the product label's buffer. */
  readonly bufferM?: number;
  readonly labelPolicy?: LabelPolicy;
  /** Refuse stage/pollinator/rate/annual-cap cuts instead of pricing them. */
  readonly strict?: boolean;
}

function strictLabelPolicy(
  state: FarmState,
  legal: ZoneSprayLegalContext | undefined,
): boolean {
  const configured =
    legal?.labelPolicy ??
    (state.runConfig as { readonly labelPolicy?: LabelPolicy } | undefined)
      ?.labelPolicy;
  if (configured === 'strict') return true;
  if (configured === 'standard') return false;
  return state.runConfig?.rulesetId === 'realism_v1';
}

/**
 * Per-zone label gate for a spray create: same thresholds as the whole-field
 * checker (full `applicationViolationReasons` scan over the same
 * `checkApplicationLabel` cuts `zoneLabelCheck` delegates to), evaluated
 * independently per target zone. Returns the legal-mirror blocks only; every
 * other cut stays on the legacy BOOK path (`applySprayLabelChecks`, unchanged)
 * so off-label rates keep pricing damage per zone instead of refusing.
 *
 * Plant-back uses the field's persisted application stamp and required days
 * when the caller supplies no elapsed-days override, so an active interval no
 * longer self-skips. A field with no stamp still skips the unevaluable cut.
 * Drift geometry is the provisional kernel — no retune here.
 */
export function checkZoneSprayBlocks(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly productId: string;
  readonly rateLPerAcre: number;
  readonly targetZoneIds: readonly string[];
  readonly seed: string;
  readonly operatorId: string;
  readonly legal?: ZoneSprayLegalContext;
}): { readonly blocks: readonly ZoneSprayBlock[] } {
  const label = CROP_PROTECTION_LABELS[input.productId];
  if (label === undefined) {
    return {
      blocks: input.targetZoneIds.map((zoneId) => ({
        zoneId,
        reason: 'CROP_UNLABELED' as const,
        detail: `no crop-protection label published for ${input.productId}`,
      })),
    };
  }
  const weather = dailyWeather(input.seed, input.state.clock.day);
  const windMph = weather.windMs * 2.2369362920544;
  const temperatureF = (weather.tMaxC * 9) / 5 + 32;
  const fieldStage = input.field.cropStand?.stage;
  const hoursSinceRain = weather.precipMm > 0 ? 0 : 48;
  const inversion =
    label.inversionSensitive === true &&
    weather.windMs < 1.2 &&
    weather.precipMm === 0 &&
    weather.tMaxC - weather.tMinC >= 12;
  const operatorWorker =
    input.operatorId.length === 0
      ? undefined
      : input.state.labour?.workers.find(
          (worker) => worker.id === input.operatorId,
        );
  const applicatorCertified =
    input.operatorId.length === 0 || input.operatorId === 'W-owner'
      ? true
      : operatorWorker?.certifications?.includes('sprayer_applicator') === true;
  const towards = nearestSensitiveNeighbour(input.state);
  const bearingDeg =
    towards === undefined
      ? null
      : towards.bearing === 'north'
        ? 0
        : towards.bearing === 'east'
          ? 90
          : towards.bearing === 'south'
            ? 180
            : 270;
  const directionDelta =
    bearingDeg === null
      ? 180
      : Math.abs(
          ((((weather.windDirectionDeg - bearingDeg + 540) % 360) + 360) %
            360) -
            180,
        );
  const fieldAnnualApplied =
    input.field.sprayRateByProduct?.[input.productId] ?? 0;
  // Provisional geometry: field-level water distance stands in for the
  // per-zone setback until the swath-aware kernel lands (§E E2).
  const distanceToSensitiveM =
    input.legal?.distanceToSensitiveM ?? input.field.distanceToWaterM;
  // Per-zone stands land with the D-track contract fold-in (RFC 0003); until
  // then the stage is the field stand for every zone while annual rates and
  // blocks already scope per zone.
  const stage = fieldStage;
  const zonePlots = new Map<string, ZonePlot>(
    Object.entries(input.field.zoneSpray ?? {}),
  );
  const blocks: ZoneSprayBlock[] = [];
  const baseLabel = protectionProductLabel(input.productId, label);
  // Plant-back is a state fact: the field carries the application day and the
  // longest published interval from that spray. A caller cannot make an active
  // interval disappear by omitting `plantBackElapsedDays`.
  const plantBackElapsedDays =
    input.legal?.plantBackElapsedDays ??
    (input.field.plantBackAppliedDay !== undefined &&
    input.field.plantBackAppliedYear !== undefined
      ? (input.state.clock.yearIndex - input.field.plantBackAppliedYear) * 365 +
        (input.state.clock.day - input.field.plantBackAppliedDay)
      : undefined);
  const plantBackKnown = plantBackElapsedDays !== undefined;
  const requiredPlantBackDays = input.field.plantBackRequiredDays;
  const productLabel = {
    ...baseLabel,
    ...(requiredPlantBackDays !== undefined && plantBackKnown
      ? {
          plantBackDays: Math.max(
            baseLabel.plantBackDays ?? 0,
            requiredPlantBackDays,
          ),
        }
      : {}),
    ...(input.legal?.bufferM === undefined
      ? {}
      : { bufferM: input.legal.bufferM }),
  };
  const strict =
    strictLabelPolicy(input.state, input.legal) || input.legal?.strict === true;
  for (const zoneId of input.targetZoneIds) {
    const plot = zonePlots.get(zoneId);
    const conditions: ApplicationConditions = {
      windMph,
      windTowardSensitive: directionDelta <= 45,
      inversion,
      hoursSinceRain,
      temperatureF,
      day: input.state.clock.day,
      ...(input.legal?.harvestDay === undefined
        ? {}
        : { harvestDay: input.legal.harvestDay }),
      ...(input.legal?.hoursSinceApplication === undefined
        ? {}
        : { hoursSinceApplication: input.legal.hoursSinceApplication }),
      ...(distanceToSensitiveM === undefined ? {} : { distanceToSensitiveM }),
      ...(stage === undefined || stage === 'failed'
        ? {}
        : { cropStage: stage }),
      stageLadder: [...CROP_STAGE_LADDER],
      bloomActive: stage === 'flowering',
      coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering',
      applicatorCertified,
      rateLbPerAcre: input.rateLPerAcre,
      annualAppliedLbPerAcre:
        plot?.sprayRateByProduct?.[input.productId] ?? fieldAnnualApplied,
      ...(plantBackElapsedDays === undefined ? {} : { plantBackElapsedDays }),
    };
    // Full scan (not first-refusal): a legal-mirror cut behind an unevaluable
    // PLANT_BACK must still surface per zone.
    for (const reason of applicationViolationReasons(
      productLabel,
      conditions,
    )) {
      if (!isBlockingLabelReason(reason, strict)) continue;
      if (reason === 'PLANT_BACK' && !plantBackKnown) continue;
      if (
        blocks.some(
          (block) => block.zoneId === zoneId && block.reason === reason,
        )
      ) {
        continue;
      }
      blocks.push({ zoneId, reason });
    }
  }
  return { blocks };
}

export function checkStandardSprayBlocks(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly productId: string;
  readonly rateLPerAcre: number;
  readonly seed: string;
  readonly operatorId: string;
  readonly legal?: ZoneSprayLegalContext;
}): { readonly blocks: readonly ZoneSprayBlock[] } {
  const blocks = checkZoneSprayBlocks({
    ...input,
    targetZoneIds: [input.field.id],
  }).blocks;
  return {
    blocks: blocks.map((block) => ({ ...block, zoneId: input.field.id })),
  };
}
