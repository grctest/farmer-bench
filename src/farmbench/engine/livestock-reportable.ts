/** Reportable livestock disease standstill and depopulation decisions. */

export {
  ANTIBIOTIC_WITHDRAWAL_DAYS,
  CALIBRATED_DISEASE_RESPONSE,
  injectableWithdrawalDays,
  medicatedFeedWithdrawalDays,
  milkDiscardHours,
} from './calibrated-livestock.ts';

import { PHASES_PER_DAY } from '../core/calendar.ts';
import { CALIBRATED_DISEASE_RESPONSE } from './calibrated-livestock.ts';
import { arrivalStandstill } from './livestock-husbandry.ts';
import { removeHeadAndValue } from './livestock-value.ts';
import {
  type DiseaseControlZoneState,
  MAX_DISEASE_CONTROL_ZONES,
} from './state/foundation-seams.ts';
import type { FarmState, HerdDiseaseState, HerdState } from './state/types.ts';

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables]]
/** Shared reportable pathogens constant used across livestock reportable calculations. */
export const REPORTABLE_PATHOGENS = [
  'foot_and_mouth',
  'tuberculosis',
  'brucellosis',
  'anthrax',
  'scrapie',
  'bse',
  'high_path_ai',
  'asf',
  'prrs',
  'respiratory',
] as const;

/** Named reportable pathogen variant used across livestock reportable. */
export type ReportablePathogen = (typeof REPORTABLE_PATHOGENS)[number];

export const NATURAL_NOTIFIABLE_PATHOGENS = [
  'respiratory',
  'enteric',
  'mastitis',
  'lameness',
] as const;

/** Natural herd pathogens mapped to their reportable classification. */
export const NATURAL_NOTIFIABLE_CLASSIFICATIONS = {
  respiratory: 'respiratory',
} as const;

export const SWINE_REPORTABLE_PATHOGENS = ['asf', 'prrs'] as const;

/** Shared reportable standstill days constant used across livestock reportable calculations. */
export const REPORTABLE_STANDSTILL_DAYS = 30;
/** Shared depopulation indemnity rate constant used across livestock reportable calculations. */
export const DEPOPULATION_INDEMNITY_RATE = 0.5;

/** Is reportable pathogen. */
export function isReportablePathogen(
  value: string,
): value is ReportablePathogen {
  return (REPORTABLE_PATHOGENS as readonly string[]).includes(value);
}

export function isNotifiablePathogen(value: string): boolean {
  return (
    isReportablePathogen(value) ||
    Object.hasOwn(NATURAL_NOTIFIABLE_CLASSIFICATIONS, value) ||
    (NATURAL_NOTIFIABLE_PATHOGENS as readonly string[]).includes(value)
  );
}

/** Notifiable classification of a live outbreak pathogen, or null. */
export function notifiableClassificationFor(herd: HerdState): string | null {
  const pathogen = herd.disease?.pathogen;
  if (pathogen === undefined || !isNotifiablePathogen(pathogen)) return null;
  return (
    NATURAL_NOTIFIABLE_CLASSIFICATIONS[
      pathogen as keyof typeof NATURAL_NOTIFIABLE_CLASSIFICATIONS
    ] ?? pathogen
  );
}

function standstillDaysFor(pathogen: string): number {
  return (SWINE_REPORTABLE_PATHOGENS as readonly string[]).includes(pathogen)
    ? CALIBRATED_DISEASE_RESPONSE.asfSwine.traceBackLockDays
    : REPORTABLE_STANDSTILL_DAYS;
}

/** Structured standstill order input exchanged between livestock reportable callers. */
export interface StandstillOrderInput {
  readonly pathogen: string;
  readonly standstillDays?: number;
  readonly severity?: number;
  /** Current clock tick, used only to date a calibrated dairy HPAI milk hold. */
  readonly currentTick?: number;
}

/** Structured standstill order result exchanged between livestock reportable callers. */
export interface StandstillOrderResult {
  readonly herd: HerdState;
  readonly reportable: boolean;
  readonly standstillDays: number;
  readonly movementBlocked: boolean;
  readonly reason: string;
  /** Caller clear-flags ignored in favour of the state-owned calibrated response. */
  readonly ignoredArgs: readonly string[];
  /** HPAI poultry surveillance radius, published only for a poultry flock. */
  readonly controlZoneMiles?: number;
  /** Swine trace-back radius, published only for ASF/PRRS orders. */
  readonly standstillRadiusMiles?: number;
}

/**
 * True when a premises at `distanceMiles` falls inside the herd's persisted
 * reportable standstill radius. Purpose: give sale and movement gates a
 * state-derived geographic block for the calibrated ASF/PRRS radius. Owner:
 * this module; Sync: distances are statute miles, matching standstillMiles.
 */
export function insideStandstillRadius(
  herd: HerdState,
  distanceMiles: number,
): boolean {
  const radius = herd.disease?.standstillRadiusMiles;
  return (
    radius !== undefined &&
    Number.isFinite(distanceMiles) &&
    distanceMiles >= 0 &&
    distanceMiles < radius
  );
}

/**
 * True when a premises at `distanceMiles` (statute miles) falls inside the
 * herd's persisted HPAI control zone, so a neighbouring flock cannot sell
 * through any outlet while inside it. The zone is enforced whenever a real
 * order has persisted `controlZoneMiles`.
 */
export function insideControlZone(
  herd: HerdState,
  distanceMiles: number,
): boolean {
  const radius = herd.disease?.controlZoneMiles;
  return (
    radius !== undefined &&
    Number.isFinite(distanceMiles) &&
    distanceMiles >= 0 &&
    distanceMiles < radius
  );
}

/** Stable farm-level zone id for one pathogen and order year. */
export function diseaseControlZoneId(
  pathogen: string,
  yearIndex: number,
): string {
  return `DZONE-${pathogen}-${yearIndex}`;
}

/**
 * Persists the zone a standstill order created on the farm itself, so
 * depopulating the infected herd cannot lift a zone that still restricts
 * every other premises. Keeps the newest bounded records.
 */
export function recordDiseaseControlZone(
  state: FarmState,
  herd: HerdState,
): FarmState {
  const disease = herd.disease;
  if (
    disease === undefined ||
    disease.daysRemaining <= 0 ||
    (disease.controlZoneMiles === undefined &&
      disease.standstillRadiusMiles === undefined)
  ) {
    return state;
  }
  const id = diseaseControlZoneId(disease.pathogen, state.clock.yearIndex);
  const record: DiseaseControlZoneState = {
    id,
    pathogen: disease.pathogen,
    ...(disease.controlZoneMiles === undefined
      ? {}
      : { controlZoneMiles: disease.controlZoneMiles }),
    ...(disease.standstillRadiusMiles === undefined
      ? {}
      : { standstillRadiusMiles: disease.standstillRadiusMiles }),
    daysRemaining: disease.daysRemaining,
    orderedYearIndex: state.clock.yearIndex,
    orderedDay: state.clock.day,
  };
  const existing = state.extendedSystems?.diseaseControlZones ?? [];
  const next = [...existing.filter((entry) => entry.id !== id), record].slice(
    -MAX_DISEASE_CONTROL_ZONES,
  );
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, diseaseControlZones: next },
  };
}

/**
 * Ages farm-level disease zones one Night and drops expired ones. Returns the
 * same array when nothing changed, so default state hashes stay stable.
 */
export function advanceDiseaseControlZonesNight(
  zones: readonly DiseaseControlZoneState[] | undefined,
): readonly DiseaseControlZoneState[] | undefined {
  if (zones === undefined || zones.length === 0) return zones;
  const next = zones
    .map((zone) => ({
      ...zone,
      daysRemaining: Math.max(0, zone.daysRemaining - 1),
    }))
    .filter((zone) => zone.daysRemaining > 0);
  if (
    next.length === zones.length &&
    next.every(
      (zone, index) => zone.daysRemaining === zones[index]?.daysRemaining,
    )
  ) {
    return zones;
  }
  return next;
}

/**
 * Calibrated dairy HPAI milk-hold length in ticks. Purpose: the advertised
 * 14-day hold is wired from the calibrated response and converted at the
 * phase boundary instead of being stored as raw days on a tick field. Owner:
 * reportable disease; Sync: `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays`
 * times `PHASES_PER_DAY`; a caller cannot shorten the hold because it is never
 * taken from tool arguments.
 */
export function dairyHpaiMilkHoldTicks(): number {
  return CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays * PHASES_PER_DAY;
}

/** Dates a dairy HPAI milk hold from `currentTick`; other species are unchanged. */
export function applyDairyHpaiMilkHold(
  herd: HerdState,
  currentTick: number,
): HerdState {
  if (herd.speciesId !== 'dairy_cow') return herd;
  return {
    ...herd,
    milkHoldUntilTick: currentTick + dairyHpaiMilkHoldTicks(),
  };
}

/** State-derived milk-hold readout for a dairy herd at the current tick. */ export function milkHoldStatus(
  herd: HerdState,
  currentTick: number,
): {
  readonly active: boolean;
  readonly untilTick: number | null;
  readonly remainingTicks: number;
} {
  const until = herd.milkHoldUntilTick;
  if (
    herd.speciesId !== 'dairy_cow' ||
    until === undefined ||
    !Number.isFinite(until) ||
    until <= currentTick
  ) {
    return { active: false, untilTick: until ?? null, remainingTicks: 0 };
  }
  return {
    active: true,
    untilTick: until,
    remainingTicks: Math.ceil(until - currentTick),
  };
}

/** Order standstill. */
export function orderStandstill(
  herd: HerdState,
  input: StandstillOrderInput,
): StandstillOrderResult {
  const ignoredArgs = (['standstillDays'] as const).filter(
    (key) => input[key] !== undefined,
  );
  if (!isNotifiablePathogen(input.pathogen)) {
    return {
      herd,
      reportable: false,
      standstillDays: 0,
      movementBlocked: false,
      reason: `${input.pathogen} is not a reportable pathogen`,
      ignoredArgs,
    };
  }
  // A calibrated reportable response is state-owned: neither an HPAI nor an
  // ASF/PRRS standstill can be shortened by a caller clear-flag. Only natural,
  // non-reportable notifiable pathogens keep caller-supplied defaults.
  const calibratedReportable = isReportablePathogen(input.pathogen);
  const standstillDays = calibratedReportable
    ? standstillDaysFor(input.pathogen)
    : Math.max(
        1,
        Math.floor(input.standstillDays ?? standstillDaysFor(input.pathogen)),
      );
  const severity =
    input.pathogen === 'high_path_ai'
      ? CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate
        ? 1
        : 0.6
      : Math.max(0.1, Math.min(1, input.severity ?? 0.6));
  const poultryHpai =
    input.pathogen === 'high_path_ai' &&
    (herd.speciesId === 'broiler' || herd.speciesId === 'layer');
  const controlZoneMiles = poultryHpai
    ? CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles
    : undefined;
  const standstillRadiusMiles = (
    SWINE_REPORTABLE_PATHOGENS as readonly string[]
  ).includes(input.pathogen)
    ? CALIBRATED_DISEASE_RESPONSE.asfSwine.standstillMiles
    : undefined;
  const disease: HerdDiseaseState = {
    pathogen: input.pathogen,
    severity,
    daysRemaining: standstillDays,
    quarantined: true,
    ...(controlZoneMiles === undefined ? {} : { controlZoneMiles }),
    ...(standstillRadiusMiles === undefined ? {} : { standstillRadiusMiles }),
  };
  const ordered: HerdState = { ...herd, disease };
  return {
    // A dairy HPAI order dates a milk-specific hold from the same authoritative
    // calibrated constant; cow movement stays on the 30-day standstill above.
    herd:
      input.pathogen === 'high_path_ai' && herd.speciesId === 'dairy_cow'
        ? applyDairyHpaiMilkHold(ordered, input.currentTick ?? 0)
        : ordered,
    reportable: true,
    standstillDays,
    movementBlocked: true,
    reason: `standstill order issued for ${input.pathogen}`,
    ignoredArgs: calibratedReportable ? ignoredArgs : [],
    ...(controlZoneMiles === undefined ? {} : { controlZoneMiles }),
    ...(standstillRadiusMiles === undefined ? {} : { standstillRadiusMiles }),
  };
}

/** Structured standstill status exchanged between livestock reportable callers. */
export interface StandstillStatus {
  readonly active: boolean;
  readonly pathogen: string | null;
  readonly daysRemaining: number;
  readonly reportable: boolean;
  readonly movementBlocked: boolean;
  /** Published surveillance radius; absent for non-HPAI orders. */
  readonly controlZoneMiles?: number;
  /** Published ASF/PRRS trace-back radius; absent for other orders. */
  readonly standstillRadiusMiles?: number;
  /** True while the six-day arrival standstill is in effect. */
  readonly arrivalStandstill?: boolean;
  /** Bought-in quarantine expiry ordinal when still in force. */
  readonly quarantineUntilDay?: number;
}

/**
 * Standstill status: disease quarantine, the state-derived six-day arrival
 * standstill, and bought-in quarantine. Purpose: the dedicated status read
 * must not hide a persisted arrival block or quarantine. Owner: reportable
 * disease; Sync: the ordinal is the caller's calendar day and every predicate
 * reads persisted herd state only.
 */
export function standstillStatus(
  herd: HerdState,
  clockOrdinal?: number,
): StandstillStatus {
  const disease = herd.disease;
  const diseaseActive = disease !== undefined && disease.quarantined === true;
  const arrival =
    clockOrdinal === undefined
      ? undefined
      : arrivalStandstill(herd.movements, clockOrdinal, herd.purchaseOnFile);
  const arrivalBlocked = arrival?.blocked === true;
  const quarantineActive =
    clockOrdinal !== undefined &&
    Number.isSafeInteger(herd.quarantineUntilDay) &&
    (herd.quarantineUntilDay as number) > clockOrdinal;
  const quarantineDays = quarantineActive
    ? (herd.quarantineUntilDay as number) - (clockOrdinal ?? 0)
    : 0;
  if (!diseaseActive && !arrivalBlocked && !quarantineActive) {
    return {
      active: false,
      pathogen: null,
      daysRemaining: 0,
      reportable: false,
      movementBlocked: false,
    };
  }
  const daysRemaining = Math.max(
    diseaseActive ? (disease?.daysRemaining ?? 0) : 0,
    arrivalBlocked ? (arrival?.daysRemaining ?? 0) : 0,
    quarantineDays,
  );
  return {
    active: true,
    pathogen: diseaseActive ? (disease?.pathogen ?? null) : null,
    daysRemaining,
    reportable: diseaseActive
      ? isNotifiablePathogen(disease?.pathogen ?? '')
      : false,
    movementBlocked: true,
    ...(diseaseActive && disease?.controlZoneMiles !== undefined
      ? { controlZoneMiles: disease.controlZoneMiles }
      : {}),
    ...(diseaseActive && disease?.standstillRadiusMiles !== undefined
      ? { standstillRadiusMiles: disease.standstillRadiusMiles }
      : {}),
    ...(arrivalBlocked ? { arrivalStandstill: true } : {}),
    ...(quarantineActive
      ? { quarantineUntilDay: herd.quarantineUntilDay as number }
      : {}),
  };
}

/** Structured depopulation input exchanged between livestock reportable callers. */
export interface DepopulationInput {
  readonly headCount: number;
  readonly reason: string;
}

/** Structured depopulation plan exchanged between livestock reportable callers. */
export interface DepopulationPlan {
  readonly allowed: boolean;
  readonly headCount: number;
  readonly remainingHead: number;
  readonly valueRemovedCents: number;
  readonly remainingValueCents: number;
  readonly indemnityCents: number;
  readonly reason: string;
}

/** Depopulation plan. */
export function depopulationPlan(
  herd: HerdState,
  input: DepopulationInput,
): DepopulationPlan {
  const status = standstillStatus(herd);
  if (
    !status.active ||
    !status.reportable ||
    notifiableClassificationFor(herd) === null ||
    (status.pathogen === 'high_path_ai' &&
      (herd.speciesId === 'broiler' || herd.speciesId === 'layer') &&
      !CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate)
  ) {
    return {
      allowed: false,
      headCount: 0,
      remainingHead: herd.head,
      valueRemovedCents: 0,
      remainingValueCents: herd.valueCents,
      indemnityCents: 0,
      reason: 'depopulation requires an active reportable-disease standstill',
    };
  }
  if (input.reason.trim().length === 0) {
    return {
      allowed: false,
      headCount: 0,
      remainingHead: herd.head,
      valueRemovedCents: 0,
      remainingValueCents: herd.valueCents,
      indemnityCents: 0,
      reason: 'depopulation requires a recorded reason',
    };
  }
  const headCount = Math.min(
    herd.head,
    Number.isSafeInteger(input.headCount) && input.headCount > 0
      ? input.headCount
      : herd.head,
  );
  const removal = removeHeadAndValue(herd, headCount);
  const valueRemovedCents = removal.valueRemovedCents;
  return {
    allowed: headCount > 0,
    headCount,
    remainingHead: removal.herd.head,
    valueRemovedCents,
    remainingValueCents: removal.herd.valueCents,
    indemnityCents: Math.round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE),
    reason:
      headCount > 0 ? 'depopulation order accepted' : 'herd has no head left',
  };
}
