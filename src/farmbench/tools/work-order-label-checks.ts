/** Applies the full label checker to a spray request and records priced cuts. */
import {
  applicationViolationReasons,
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  type LabelViolationReason,
  protectionProductLabel,
  sprayerCoverageFactor,
} from '../engine/application-constraints.ts';
import { nearestSensitiveNeighbour } from '../engine/community.ts';
import { recordViolation } from '../engine/compliance.ts';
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
}): { readonly state: FarmState; readonly warnings: string[] } {
  const label = CROP_PROTECTION_LABELS[input.productId];
  if (label === undefined) {
    return { state: input.state, warnings: [] };
  }
  const weather = dailyWeather(input.seed, input.state.clock.day);
  const windMph = weather.windMs * 2.2369362920544;
  const temperatureF = (weather.tMaxC * 9) / 5 + 32;
  const stage = input.field.cropStand?.stage;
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
  return { state: flagged, warnings };
}
