/** Applies the full label checker to a spray request and records priced cuts. */
import { match } from 'ts-pattern';
import {
  type ApplicationConditions,
  applicationConditionsFromGeometry,
  applicationViolationReasons,
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  type LabelViolationReason,
  LEGAL_MIRROR_LABEL_REASONS,
  protectionProductLabel,
  STRICT_POLICY_LABEL_REASONS,
  sprayerCoverageFactor,
} from '../engine/application-constraints.ts';
import {
  bloomSprayHiveRisk,
  coloniesForagingField,
  effectiveHivesForField,
  rentedHivesForField,
} from '../engine/bees.ts';
import {
  NEIGHBOUR_BEARING_DEG,
  nearestSensitiveNeighbour,
  sensitiveNeighbourForSpray,
  waterSetbackGate,
} from '../engine/community.ts';
import { recordViolation } from '../engine/compliance.ts';
import { sprayDriftGeometryForField } from '../engine/crop-interventions.ts';
import { sprayDecisionWeather } from '../engine/crop-operations.ts';
import type { ZonePlot } from '../engine/spatial-nutrients-spray-health.ts';
import { dryHoursSinceRainFor } from '../engine/spray-ticket-terms.ts';
import { productMode } from '../engine/sprayer-hygiene.ts';
import type { FarmState } from '../engine/state/types.ts';
import { fieldWeatherProfileForField } from '../engine/weather.ts';

/**
 * Season label rate already applied to a field for one product. The counter is
 * crop-year scoped: a map stamped for another year reads as zero so an annual
 * ceiling resets instead of accumulating across the run.
 */
function annualAppliedForField(
  state: FarmState,
  field: FarmState['fields'][number],
  productId: string,
): number {
  if (field.sprayRateYearIndex !== state.clock.yearIndex) return 0;
  return field.sprayRateByProduct?.[productId] ?? 0;
}

/** Maps a label reason to the compliance violation kind it records. */ function violationKindForLabelReason(
  reason: LabelViolationReason,
) {
  return match(reason)
    .with('WIND_SPEED', 'DRIFT_OFF_TARGET', () => 'spray_drift' as const)
    .with('MAX_RATE', () => 'spray_label' as const)
    .with('POLLINATOR', () => 'spray_pollinator' as const)
    .with('INVERSION', () => 'spray_inversion' as const)
    .with('RAINFAST', () => 'spray_rainfast' as const)
    .with('TEMPERATURE', () => 'spray_temperature' as const)
    .with('ANNUAL_RATE', () => 'spray_annual_rate' as const)
    .with('STAGE_CUTOFF', 'STAGE_WINDOW', () => 'spray_stage' as const)
    .with('PLANT_BACK', () => 'spray_plant_back' as const)
    .with('BUFFER', () => 'spray_buffer' as const)
    .with('RUP_UNCERTIFIED', () => 'spray_rup' as const)
    .otherwise(() => undefined);
}

/** Human-readable warning strings for the tool response. */
function sprayWarningForLabelReason(
  reason: LabelViolationReason,
  rateValue?: number,
): string {
  return match(reason)
    .with('MAX_RATE', () => `over_rate:${rateValue ?? '?'}L/ac`)
    .with('WIND_SPEED', 'DRIFT_OFF_TARGET', () => 'high_wind')
    .with('POLLINATOR', () => 'bloom_spray:pollinator_hazard')
    .with('INVERSION', () => 'inversion:droplet_trap')
    .with('RAINFAST', () => 'rainfast_not_met')
    .with('TEMPERATURE', () => 'temperature_outside_label')
    .with('ANNUAL_RATE', () => 'annual_rate_exceeded')
    .with('STAGE_CUTOFF', () => 'stage_cutoff')
    .with('STAGE_WINDOW', () => 'stage_window')
    .with('PLANT_BACK', () => 'plant_back_interval')
    .with('BUFFER', () => 'buffer_setback')
    .with('RUP_UNCERTIFIED', () => 'rup_uncertified')
    .otherwise(() => reason.toLowerCase());
}

/**
 * Applicator certification is a persisted fact, never a caller attestation.
 * Purpose: an empty id is never certified, and `W-owner` counts only when state
 * actually carries a certified owner record — a caller cannot claim owner
 * status to apply a restricted-use product. The restricted-use credential is
 * `sprayer_applicator` alone; `wps_handler` is a handling ticket, not an
 * applicator licence, so it never unlocks a restricted-use label. Owner: tools
 * work-order label checks. Sync: reads the same `worker.certifications` seam
 * the activation and scheduler gates use (both require the applicator cert).
 */
export function applicatorCertifiedFor(
  state: FarmState,
  operatorId: string,
): boolean {
  if (operatorId.length === 0) return false;
  const certifications = state.labour?.workers.find(
    (worker) => worker.id === operatorId,
  )?.certifications;
  if (certifications === undefined) return false;
  return certifications.includes('sprayer_applicator');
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
  /**
   * Booking path with no operator bound yet: defer the RUP certification cut to
   * activation, where the operator is resolved and certified.
   */
  readonly operatorPending?: boolean;
  readonly legal?: ZoneSprayLegalContext;
  /**
   * Season rate already applied to the target zone(s). Zoned bookings pass the
   * per-zone plot counter so the priced scan and the zone gate agree.
   */
  readonly annualAppliedLPerAcre?: number;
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
  const weather = sprayDecisionWeather(
    input.field,
    input.seed,
    input.state.clock.day,
  );
  const windMph = weather.windMs * 2.2369362920544;
  const temperatureF = (weather.tMaxC * 9) / 5 + 32;
  const stage = input.field.cropStand?.stage;
  const cropId = input.field.cropStand?.cropId;
  const hoursSinceRain = dryHoursSinceRainFor({
    seed: input.seed,
    fieldId: input.field.id,
    day: input.state.clock.day,
    profile: fieldWeatherProfileForField(input.field),
  });
  // Calm clear mornings are the classic inversion window for droplets.
  const inversion =
    label.inversionSensitive === true &&
    weather.windMs < 1.2 &&
    weather.precipMm === 0 &&
    weather.tMaxC - weather.tMinC >= 12;
  const baseProductLabel = protectionProductLabel(input.productId, label);
  const applicatorCertified =
    input.operatorPending === true
      ? true
      : applicatorCertifiedFor(input.state, input.operatorId);
  const driftGeometry = sprayDriftGeometryForField({
    state: input.state,
    field: input.field,
    seed: input.seed,
    day: input.state.clock.day,
    baseBufferM: label.bufferM ?? 0,
  });
  // Plant-back is a planting restriction (enforced by plant_field); it never
  // restricts re-spraying the same crop. The priced scan therefore skips the
  // PLANT_BACK reason entirely.
  const productLabel = baseProductLabel;
  const conditions = {
    windMph,
    windTowardSensitive: driftGeometry.windTowardSensitive,
    inversion,
    hoursSinceRain,
    temperatureF,
    relativeHumidityPct: weather.relativeHumidityPct,
    ...(input.field.cropStand?.leafWetnessHours === undefined
      ? {}
      : { leafWetnessHours: input.field.cropStand.leafWetnessHours }),
    day: input.state.clock.day,
    ...(stage === undefined || stage === 'failed' ? {} : { cropStage: stage }),
    ...(cropId === undefined ? {} : { cropId }),
    stageLadder: CROP_STAGE_LADDER,
    bloomActive: stage === 'flowering',
    coloniesForaging:
      stage === 'flowering' &&
      coloniesForagingField(input.state, input.field.id),
    applicatorCertified,
    rateLbPerAcre: input.rateLPerAcre,
    annualAppliedLbPerAcre:
      input.annualAppliedLPerAcre ??
      annualAppliedForField(input.state, input.field, input.productId),
  };
  // The official checker decides the first refusal; the full scan lists every
  // additional label cut so the tool can record each one. Geometry supplies
  // the downwind-toward-sensitive verdict from the shared bearing kernel.
  const nearestSensitive = sensitiveNeighbourForSpray(input.state, {
    windDirectionDeg: driftGeometry.windDirectionDeg,
    maxOffsetDeg: 45,
    sprayedCropId: input.field.cropStand?.cropId,
  });
  const checkedConditions =
    nearestSensitive === undefined
      ? conditions
      : applicationConditionsFromGeometry(conditions, {
          windDirectionDeg: driftGeometry.windDirectionDeg,
          targetBearingDeg:
            NEIGHBOUR_BEARING_DEG[nearestSensitive.bearing] ?? 0,
        });
  const first = checkApplicationLabel(productLabel, checkedConditions);
  const reasons = [
    ...applicationViolationReasons(productLabel, checkedConditions),
  ].filter((reason) => reason !== 'PLANT_BACK');
  if (
    !first.allowed &&
    first.reason !== undefined &&
    first.reason !== 'PLANT_BACK' &&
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
        effectiveHivesForField(input.state, input.field.id) +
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

/* ---------------- Zone-scoped gates (Phase 2 §E) ------------------------ */

/**
 * Legal-mirror blocks: the only label cuts that refuse a zoned spray order. Off-label
 * rates, wind, drift, inversion, rainfast, temperature, stage and RUP certification
 * BOOK (violation plus priced warning) but never block, per the Clarkson-law
 * constraint. The published legal-mirror set is the single authority shared with
 * `sprayLabelPolicy`.
 */
export const BLOCKING_LABEL_REASONS: ReadonlySet<LabelViolationReason> =
  LEGAL_MIRROR_LABEL_REASONS;

/**
 * Strict-policy additions: stage cut-offs, stage windows, pollinator hazards,
 * application rate, annual caps, restricted-use certification, temperature, wind,
 * rainfast and inversion refuse rather than being priced. Standard runs keep the
 * legacy priced set. Shared with `sprayLabelPolicy`.
 */
export const STRICT_BLOCKING_LABEL_REASONS: ReadonlySet<LabelViolationReason> =
  STRICT_POLICY_LABEL_REASONS;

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

/**
 * Enabling read tool for a refused label reason. Purpose: every LABEL_VIOLATION
 * response names the tool that discloses the violated rule. Owner: tools
 * work-order label checks. Sync: names exist in `providerVisibleTools`.
 */
export function labelReasonEnablingTool(reason: LabelViolationReason): string {
  switch (reason) {
    case 'PHI':
    case 'REI':
    case 'PLANT_BACK':
    case 'BUFFER':
      return 'get_field_status';
    default:
      return 'get_crop_protection_label';
  }
}

/** Distinct enabling read tools for a set of refused label reasons. */
export function labelReasonEnablingTools(
  reasons: readonly LabelViolationReason[],
): readonly string[] {
  return [...new Set(reasons.map((reason) => labelReasonEnablingTool(reason)))];
}

/**
 * Hard water-setback gate for a spray. Purpose: the published 30 m water
 * setback is a physical limit, so a field inside it cannot be booked or
 * activated for spray even when every product-label buffer passes. Owner:
 * tools work-order label checks. Sync: reads the same `waterSetbackGate` the
 * `get_drift_risk` readout exposes.
 */
export function waterSetbackSprayRefusal(
  state: FarmState,
  field: FarmState['fields'][number],
): {
  readonly code: 'WATER_SETBACK_VIOLATION';
  readonly data: {
    readonly fieldId: string;
    readonly waterSetback: ReturnType<typeof waterSetbackGate>;
    readonly enablingTool: string;
  };
} | null {
  const waterSetback = waterSetbackGate(state, field.id);
  if (!waterSetback.violation) return null;
  return {
    code: 'WATER_SETBACK_VIOLATION',
    data: {
      fieldId: field.id,
      waterSetback,
      enablingTool: waterSetback.enablingTool ?? 'set_field_setbacks',
    },
  };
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

export function strictLabelPolicy(
  state: FarmState,
  legal: ZoneSprayLegalContext | undefined,
): boolean {
  const configured =
    legal?.labelPolicy ??
    (state.runConfig as { readonly labelPolicy?: LabelPolicy } | undefined)
      ?.labelPolicy;
  if (configured === 'strict') return true;
  if (configured === 'standard') return false;
  // Standard is the documented default: the spray_field contract says the
  // caller passes `strict` to hard-block, so an unconfigured run prices and
  // books instead of silently refusing.
  return false;
}

/**
 * Per-zone label gate for a spray create: the whole-field thresholds evaluated per
 * zone, returning legal-mirror blocks only while other cuts stay on the BOOK path.
 * Plant-back reads the persisted application stamp when no override is supplied.
 */
export function checkZoneSprayBlocks(input: {
  readonly state: FarmState;
  readonly field: FarmState['fields'][number];
  readonly productId: string;
  readonly rateLPerAcre: number;
  readonly targetZoneIds: readonly string[];
  readonly seed: string;
  readonly operatorId: string;
  /** Booking path with no operator bound yet; RUP is deferred to activation. */
  readonly operatorPending?: boolean;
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
  const weather = sprayDecisionWeather(
    input.field,
    input.seed,
    input.state.clock.day,
  );
  const windMph = weather.windMs * 2.2369362920544;
  const temperatureF = (weather.tMaxC * 9) / 5 + 32;
  const fieldStage = input.field.cropStand?.stage;
  const hoursSinceRain = dryHoursSinceRainFor({
    seed: input.seed,
    fieldId: input.field.id,
    day: input.state.clock.day,
    profile: fieldWeatherProfileForField(input.field),
  });
  const inversion =
    label.inversionSensitive === true &&
    weather.windMs < 1.2 &&
    weather.precipMm === 0 &&
    weather.tMaxC - weather.tMinC >= 12;
  const applicatorCertified =
    input.operatorPending === true
      ? true
      : applicatorCertifiedFor(input.state, input.operatorId);
  const driftGeometry = sprayDriftGeometryForField({
    state: input.state,
    field: input.field,
    seed: input.seed,
    day: input.state.clock.day,
    baseBufferM: label.bufferM ?? 0,
  });
  const fieldAnnualApplied = annualAppliedForField(
    input.state,
    input.field,
    input.productId,
  );
  // Buffer authority: the minimum of every applicable state distance (nearest
  // sensitive neighbour and the field's own water setback). A caller value can
  // only apply when no state distance exists; a known state distance is never
  // relaxed by the caller.
  const nearestSensitive = nearestSensitiveNeighbour(input.state);
  const neighbourDistanceM =
    nearestSensitive === undefined
      ? undefined
      : nearestSensitive.distanceKm * 1000;
  const stateDistances = [
    neighbourDistanceM,
    input.field.distanceToWaterM,
  ].filter((value): value is number => value !== undefined);
  const distanceToSensitiveM =
    stateDistances.length > 0
      ? Math.min(...stateDistances)
      : input.legal?.distanceToSensitiveM;
  // Per-zone stands land with the D-track contract fold-in (RFC 0003); until
  // then the stage is the field stand for every zone while annual rates and
  // blocks already scope per zone.
  const stage = fieldStage;
  const zonePlots = new Map<string, ZonePlot>(
    Object.entries(input.field.zoneSpray ?? {}),
  );
  const blocks: ZoneSprayBlock[] = [];
  const baseLabel = protectionProductLabel(input.productId, label);
  // Plant-back is a planting restriction (enforced by plant_field), never a
  // re-spray gate, so the product label carries no state plant-back override.
  const productLabel = {
    ...baseLabel,
    ...(input.legal?.bufferM === undefined
      ? {}
      : {
          // A caller may tighten the setback but never relax the label's:
          // the booked buffer is the larger of the product label and the
          // requested zone/ticket buffer.
          bufferM: Math.max(baseLabel.bufferM ?? 0, input.legal.bufferM),
        }),
  };
  const strict =
    strictLabelPolicy(input.state, input.legal) || input.legal?.strict === true;
  for (const zoneId of input.targetZoneIds) {
    const plot = zonePlots.get(zoneId);
    const baseConditions: ApplicationConditions = {
      windMph,
      windTowardSensitive: driftGeometry.windTowardSensitive,
      inversion,
      hoursSinceRain,
      temperatureF,
      relativeHumidityPct: weather.relativeHumidityPct,
      ...(input.field.cropStand?.leafWetnessHours === undefined
        ? {}
        : { leafWetnessHours: input.field.cropStand.leafWetnessHours }),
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
      coloniesForaging:
        stage === 'flowering' &&
        coloniesForagingField(input.state, input.field.id),
      applicatorCertified,
      rateLbPerAcre: input.rateLPerAcre,
      annualAppliedLbPerAcre:
        plot !== undefined &&
        plot.sprayRateYearIndex === input.state.clock.yearIndex
          ? (plot.sprayRateByProduct?.[input.productId] ?? fieldAnnualApplied)
          : fieldAnnualApplied,
    };
    const conditions =
      nearestSensitive === undefined
        ? baseConditions
        : applicationConditionsFromGeometry(baseConditions, {
            windDirectionDeg: driftGeometry.windDirectionDeg,
            targetBearingDeg:
              NEIGHBOUR_BEARING_DEG[nearestSensitive.bearing] ?? 0,
          });
    // Full scan (not first-refusal): every blocking cut surfaces per zone.
    for (const reason of applicationViolationReasons(
      productLabel,
      conditions,
    )) {
      if (reason === 'PLANT_BACK') continue;
      if (!isBlockingLabelReason(reason, strict)) continue;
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
  readonly operatorPending?: boolean;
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
