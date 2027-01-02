/**
 * Livestock husbandry discipline: parasite/feet/fly programmes, treatment
 * precision, arrival standstill, disposal clock and shearing yield. Pure helpers
 * plus the gated Night disposal-compounding advance.
 */

import { absoluteRunDay, PHASES_PER_DAY } from '../core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  injectableWithdrawalDays,
  medicatedFeedWithdrawalDays,
  milkDiscardHours,
} from './calibrated-livestock.ts';
import {
  type DamDystociaRisk,
  outstandingDisposalDeaths,
  pairedDisposalClear,
  recordCareTask,
} from './care.ts';
import type { SimClock } from './clock.ts';
import {
  nearestSensitiveNeighbour,
  recordNeighbourComplaint,
} from './community.ts';
import { infrastructureKindFactor } from './infrastructure-assets.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import { accountBalanceCents, payOrAccrue } from './ledger.ts';
import { defaultSireBirthWeightKg } from './livestock-breeding.ts';
import {
  DAILY_MANURE_KG_PER_HEAD,
  FEC_VALID_DAYS,
  herdHousingCapacityHead,
  MANURE_CAPTURE_SHARE,
  SHEAR_HEAT_RECOVERY_SHARE,
  WOOL_LB_PER_SHEEP_SHEARING,
} from './livestock-constants.ts';
import { weightAtAgeKg } from './livestock-growth.ts';
import {
  assessBrooder,
  assessBunkSpace,
  assessColdWetNewborn,
  assessCreepZone,
  BROILER_PHASES,
  broilerPhaseForAge,
  cattleDeclaredPhase,
  cattlePhaseForHerd,
  cattlePhaseGainFactor,
  dystociaRisk,
  evaluateRation,
  heatBandsForSpecies,
  heatFactorForHerd,
  rationSwitchPenalty,
  SPECIES_RATIONS,
  sizeWater,
} from './livestock-ration.ts';
import { waterFreezeFraction } from './livestock-reserves.ts';
import type { FarmState, HerdState } from './state/types.ts';
import {
  deadStockCompliance,
  deadStockConditionSeverity,
  deadStockDeadlineHours,
} from './waste-system.ts';
import {
  type EffectiveWaterHeatingInput,
  effectiveWaterHeated,
  stockWaterHeated,
  waterOpsFor,
} from './water-operations.ts';
import { weatherForStateRead } from './weather.ts';

export { type EffectiveWaterHeatingInput, effectiveWaterHeated };

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    /**
     * Opt-out flag for Nightly disposal compounding. Absent keeps the published
     * default-on behaviour; an explicit `false` suppresses the charge, complaint
     * and outbreak while `disposalCompoundingPreview` still discloses the due
     * clock. Read by `advanceDisposalCompounding`.
     */
    readonly enableDisposalCompounding?: boolean;
    /**
     * Death-movement settlement keys already charged by disposal compounding
     * (`DISP-<herd>-<movement>`); the single-writer guard against double
     * posting across Night re-runs. Bounded to the last 512.
     */
    readonly disposalCompoundedMovementIds?: readonly string[];
  }
}

import { weatherForRunDay } from './weather.ts';

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
/** A herd is under active management when any husbandry seam is present. */
export function herdUnderManagement(herd: {
  readonly care?: unknown;
  readonly feedLot?: unknown;
  readonly breedingInputs?: unknown;
  readonly parasiteProgramme?: unknown;
  readonly treatmentPrecision?: readonly unknown[];
  readonly brooderTempC?: unknown;
  readonly creepZoneWarmed?: unknown;
  readonly predatorProofed?: unknown;
  readonly waterQuality?: { readonly troughSpaces?: unknown } | null;
}): boolean {
  return (
    herd.care !== undefined ||
    herd.feedLot !== undefined ||
    herd.breedingInputs !== undefined ||
    herd.parasiteProgramme !== undefined ||
    (herd.treatmentPrecision ?? []).length > 0 ||
    herd.brooderTempC !== undefined ||
    herd.creepZoneWarmed !== undefined ||
    herd.predatorProofed !== undefined ||
    herd.waterQuality?.troughSpaces !== undefined
  );
}

// @lat: [[livestock-systems#Livestock systems#Predation and barn hygiene]]
/** Per-tick discipline outcome folded into the existing livestock tick. */
export interface HerdDiscipline {
  /** Skip the fox raid (stock-proofed). */
  readonly foxProtected: boolean;
  /** Immediate head loss (smothered chicks, chilled piglets). */
  readonly headLost: number;
  /** Night-tick health penalty (ration switch, parasites, brooder, water). */
  readonly healthPenalty: number;
  /** Night-tick mortality-rate add-on. */
  readonly mortalityRate: number;
  /** Gain multiplier through the existing FCR path. */
  readonly gainMultiplier: number;
  /** Yield multiplier through the existing milk/lay path. */
  readonly yieldMultiplier: number;
  readonly notices: readonly string[];
  readonly coldWetRisk?: ReturnType<typeof assessColdWetNewborn>;
  /** Which young-stock hazard drove the head loss (for detail attribution). */
  readonly deathCause?: 'cold_wet' | 'brooder' | 'creep';
}

/** Default dam weights (kg) when no live weight is tracked. */
const DAM_WEIGHT_DEFAULTS: Readonly<Record<string, number>> = {
  beef_cow_calf: 550,
  dairy_cow: 600,
  feedlot: 450,
  sheep: 70,
  swine: 200,
};

/** Clock ordinal of. */
function clockOrdinalOf(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

type ProgrammeWithFootbath = NonNullable<HerdState['parasiteProgramme']> & {
  readonly lastFootbathYearIndex?: number;
  readonly lastFootbathDay?: number;
};

/** Resolves a resettable footbath stamp to a clock ordinal, or null if absent. */
export function footbathOrdinalFor(herd: HerdState): number | null {
  const programme = herd.parasiteProgramme as ProgrammeWithFootbath | undefined;
  if (
    programme?.lastFootbathYearIndex === undefined ||
    programme.lastFootbathDay === undefined
  ) {
    return null;
  }
  return clockOrdinalOf(
    programme.lastFootbathYearIndex,
    programme.lastFootbathDay,
  );
}

/** Newborn cohort head from tracked seams; the optional fallback is the litter proxy. */
function newbornHeadFor(herd: HerdState, untrackedFallbackHead = 1): number {
  const tracked = herd.newbornHead;
  const colostrumHead = herd.colostrum?.newborns;
  const cohort =
    Number.isFinite(tracked) && (tracked as number) > 0
      ? (tracked as number)
      : Number.isFinite(colostrumHead) && (colostrumHead as number) > 0
        ? (colostrumHead as number)
        : untrackedFallbackHead;
  return Math.max(0, Math.min(herd.head, Math.floor(cohort)));
}

/** Window (days) a tracked newborn cohort stays a suckling juvenile. */
export const NEWBORN_COHORT_WINDOW_DAYS = 21;
/** Recurring creep-lamp energy/labour cost per farrowing herd-night (cents). */
export const CREEP_WARMTH_CENTS_PER_DAY = 150;

/**
 * Days since the herd's most recent birth or chick placement, derived from the
 * persisted birth stamps and poultry batch placement dates. Undefined when the
 * herd has never recorded a young cohort. One authority for the cold-wet (7d),
 * brooder (21d) and creep (21d) windows.
 */
export function newbornAgeDaysFor(
  herd: Pick<
    HerdState,
    'colostrum' | 'lastFarrowingYearIndex' | 'lastFarrowingDay' | 'poultryCycle'
  >,
  clockOrdinal: number,
): number | undefined {
  const stamps: number[] = [];
  if (
    herd.colostrum?.lastBirthYearIndex !== undefined &&
    herd.colostrum?.lastBirthDay !== undefined
  ) {
    stamps.push(
      herd.colostrum.lastBirthYearIndex * 365 + herd.colostrum.lastBirthDay,
    );
  }
  if (
    herd.lastFarrowingYearIndex !== undefined &&
    herd.lastFarrowingDay !== undefined
  ) {
    stamps.push(herd.lastFarrowingYearIndex * 365 + herd.lastFarrowingDay);
  }
  for (const batch of herd.poultryCycle?.batches ?? []) {
    if (
      batch.placementYearIndex !== undefined &&
      batch.placementDay !== undefined &&
      batch.birdCount > 0
    ) {
      stamps.push(batch.placementYearIndex * 365 + batch.placementDay);
    }
  }
  if (stamps.length === 0) return undefined;
  return Math.max(0, clockOrdinal - Math.max(...stamps));
}

/** Young-stock age plus whether it came from a persisted birth stamp. */
export interface YoungStockAge {
  readonly ageDays: number;
  readonly fromBirthStamp: boolean;
}

/**
 * Young-stock age from the persisted birth or farrowing stamp, falling back to
 * the legacy herd age field only when no birth stamp exists. Weaning, growth
 * and rebreeding measures must read the calf clock, never a mature dam's age.
 */
export function youngStockAgeFor(
  herd: Pick<
    HerdState,
    | 'colostrum'
    | 'lastFarrowingYearIndex'
    | 'lastFarrowingDay'
    | 'poultryCycle'
    | 'daysSinceBirth'
  >,
  clock: { yearIndex: number; day: number },
): YoungStockAge {
  const stamped = newbornAgeDaysFor(herd, clock.yearIndex * 365 + clock.day);
  if (stamped !== undefined) {
    return { ageDays: stamped, fromBirthStamp: true };
  }
  const legacy = herd.daysSinceBirth;
  return {
    ageDays:
      typeof legacy === 'number' && Number.isFinite(legacy) && legacy > 0
        ? legacy
        : 0,
    fromBirthStamp: false,
  };
}

/**
 * Young-stock weight in kg from the species growth curve at the stamp age.
 * When no birth stamp exists, the persisted herd average is the legacy truth.
 */
export function youngStockWeightKg(
  herd: Pick<HerdState, 'speciesId' | 'avgWeightKg'>,
  age: YoungStockAge,
): number {
  if (!age.fromBirthStamp && herd.avgWeightKg !== undefined) {
    return herd.avgWeightKg;
  }
  return weightAtAgeKg(herd.speciesId, age.ageDays);
}

/** Writes a fresh footbath stamp; paired with the footbath husbandry action. */
export function recordFootbath(herd: HerdState, clock: SimClock): HerdState {
  const programme: ProgrammeWithFootbath = {
    ...(herd.parasiteProgramme ?? {}),
    lastFootbathYearIndex: clock.yearIndex,
    lastFootbathDay: clock.day,
  };
  return { ...herd, parasiteProgramme: programme };
}

// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry]]
/**
 * Nightly husbandry discipline for one herd. Every penalty is gated on the
 * corresponding management handle (feedLot, parasiteProgramme, brooderTempC
 * and friends): herds with no ledger keep the legacy dynamics exactly.
 */
export function herdDiscipline(
  herd: HerdState,
  input: {
    readonly seed: string;
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: string;
    readonly night: boolean;
    readonly clockOrdinal: number;
    readonly calved?: boolean;
    readonly calvedSwine?: boolean;
    /**
     * Age of the youngest birth/placement cohort in days, from the persisted
     * birth or batch-placement stamp. Drives the 7-day cold-wet window and the
     * 21-day brooder/creep windows; falls back to `herd.daysSinceBirth`.
     */
    readonly newbornAgeDays?: number;
    /** Newborn head added by the calving this tick (creep/cold-wet fallback). */
    readonly birthGain?: number;
    /** Persisted climate when available; absent in unit tests (year regime). */
    readonly climate?: FarmState['climate'];
    /** Resolved trough heating for the tick (herd/paddock/water-ops authority). */
    readonly waterHeated?: boolean;
  },
): HerdDiscipline {
  const quiet: HerdDiscipline = {
    foxProtected: herd.predatorProofed === true,
    headLost: 0,
    healthPenalty: 0,
    mortalityRate: 0,
    gainMultiplier: 1,
    yieldMultiplier: 1,
    notices: [],
  };
  // Age of the youngest cohort (birth/placement stamp when provided, else the
  // legacy herd age field). Cold-wet gates at 7 days, brooder/creep at 21.
  const youngAgeDays = input.newbornAgeDays ?? herd.daysSinceBirth;
  const newborn =
    input.calved === true || (youngAgeDays !== undefined && youngAgeDays <= 7);
  const calvedSwine = input.calvedSwine === true && herd.speciesId === 'swine';
  // Concrete litter on the calving tick: prefer the newborn cohort for risk
  // head-counts instead of falling back to the whole herd.
  const birthFallback =
    input.birthGain !== undefined && input.birthGain > 0
      ? input.birthGain
      : undefined;
  // Weather is required input: unit tests without a seed fail loudly instead
  // of silently running under mild defaults.
  const resolved = weatherForRunDay({
    seed: input.seed,
    climate: input.climate,
    yearIndex: input.yearIndex,
    day: input.day,
  });
  const weather = {
    tMaxC: resolved.tMaxC,
    tMinC: resolved.tMinC,
    precipMm: resolved.precipMm,
    relativeHumidityPct: resolved.relativeHumidityPct,
  };
  // Heat stress: intake slides from 32 C before mortality bands bite; appetite
  // leads and the death curve lags. Sheep-gated shear and dairy-gated shelter
  // relief recover a share of the intake loss. This leg is always on: gating
  // it would let thermal intake and health/mortality paths disagree.
  const heatNotices: string[] = [];
  let heatFactor = 1;
  if (weather.tMaxC >= heatBandsForSpecies(herd.speciesId).intakeOnsetC) {
    const housingCap = herdHousingCapacityHead(herd);
    const heat = heatFactorForHerd({
      speciesId: herd.speciesId,
      tMaxC: weather.tMaxC,
      relativeHumidityPct: weather.relativeHumidityPct,
      ...(Number.isFinite(herd.ventilationAirflowHours)
        ? { airflowHours: herd.ventilationAirflowHours as number }
        : {}),
      densityRatio: housingCap > 0 ? herd.head / housingCap : 0,
      waterAvailable: (herd.waterReserveL ?? 0) > 0,
      ...(herd.shelterKind === undefined
        ? {}
        : { shelterKind: herd.shelterKind }),
      shorn:
        herd.speciesId === 'sheep' &&
        shearReliefActive(herd, input.clockOrdinal),
    });
    heatFactor = heat.factor;
    heatNotices.push(
      heat.reliefNote !== null
        ? `heat stress at ${weather.tMaxC} C: intake down to ${heat.factor}x (${heat.reliefNote}) before fertility or lives move`
        : `heat stress at ${weather.tMaxC} C: intake down to ${heat.factor}x before fertility or lives move`,
    );
  }
  // Flystrike is not opt-in: an unmanaged sheep flock in a hot spell still
  // carries strike pressure, so it cannot take the legacy quiet path.
  const unmanagedFlySeason =
    ruminantSpecies(herd.speciesId) && isFlySeason(weather.tMaxC);
  // Neonatal exposure is never opt-in: an unmanaged newborn herd still
  // suffers cold/wet and creep losses. Herds with no newborns and no
  // management seam keep the legacy quiet path bit-for-bit.
  if (
    !herdUnderManagement(herd) &&
    !newborn &&
    !calvedSwine &&
    !unmanagedFlySeason
  ) {
    // A purchased herd with no feed seam still has a published ration card.
    // Publish the missing seam instead of silently implying a complete ration.
    const unmanagedRation =
      herd.speciesId === 'swine' &&
      herd.head > 0 &&
      SPECIES_RATIONS[herd.speciesId] !== undefined
        ? [
            'ration not recorded for this herd: manage_livestock action:feed with the four-component swine card',
          ]
        : [];
    return {
      ...quiet,
      gainMultiplier: heatFactor,
      yieldMultiplier: heatFactor,
      notices: [...heatNotices, ...unmanagedRation],
    };
  }
  const notices: string[] = [...heatNotices];
  let healthPenalty = 0;
  let mortalityRate = 0;
  let headLost = 0;
  let deathCause: HerdDiscipline['deathCause'] | undefined;
  let gainMultiplier = heatFactor;
  let yieldMultiplier = heatFactor;

  // Ration completeness + phase discipline + sudden-switch acidosis.
  const feedLot = herd.feedLot;
  if (feedLot?.components !== undefined) {
    const completeness = evaluateRation(
      herd.speciesId,
      feedLot.components,
      herd.daysSinceBirth,
    );
    // Mixer-setting error is a state-derived debit from the last fill, never
    // a caller label: it compounds with (never replaces) missing-line cuts.
    const rationDebit = Math.min(
      1,
      Math.max(0, feedLot.rationOutputDebitPct ?? 0),
    );
    const rationOutput = completeness.outputMultiplier * (1 - rationDebit);
    gainMultiplier *= rationOutput;
    if (herd.speciesId === 'dairy_cow' && rationDebit > 0) {
      yieldMultiplier *= 1 - rationDebit;
      notices.push('mixer calibration overdue: ration output debited');
    }
    if (herd.speciesId === 'dairy_cow' && !completeness.complete) {
      yieldMultiplier *= rationOutput;
      // Health pays alongside milk: the same completeness authority is the
      // single source for both legs, so a missing TMR line cannot cut yield
      // while leaving the cow's condition untouched.
      healthPenalty +=
        (1 - completeness.outputMultiplier) * DAIRY_TMR_HEALTH_PENALTY_MAX;
      notices.push(
        `incomplete TMR (${completeness.missing.join(', ') || 'forage only'}): milk and health pay for the missing line`,
      );
    } else if (!completeness.complete) {
      yieldMultiplier *= completeness.substituteOnly ? 0.85 : 0.6;
      if (completeness.missing.length > 0) {
        notices.push(
          `incomplete ${herd.speciesId} ration (missing ${completeness.missing.join(', ')}): growth checked`,
        );
      }
    }
    // Phase is read from the fed SKU, never from a caller's `phase` label:
    // a correctly labelled wrong bin must still miss, and a mislabelled
    // correct bin must not be docked twice by this check.
    if (herd.speciesId === 'broiler' && herd.daysSinceBirth !== undefined) {
      const expected = broilerPhaseForAge(herd.daysSinceBirth);
      const components = feedLot.components;
      // A bin containing the expected phase is on-curve even when other phase
      // SKUs are also present; completeness (not this check) prices the extras.
      const fedPhases = BROILER_PHASES.filter((entry) =>
        components.includes(`broiler-${entry.phase}`),
      ).map((entry) => entry.phase);
      if (fedPhases.length > 0 && !fedPhases.includes(expected)) {
        gainMultiplier *= 0.6;
        notices.push(
          `broiler phase missed (feeding ${fedPhases[0]}, birds need ${expected}): the bin dictates the curve`,
        );
      }
    }
    // Cattle phase is a nightly, age-derived discipline. The feed handler only
    // reports the declared phase; the credited reserve must not be discounted
    // there, otherwise a caller could buy its way out of the penalty.
    const isCattle =
      herd.speciesId === 'feedlot' ||
      herd.speciesId === 'beef_cow_calf' ||
      herd.speciesId === 'dairy_cow';
    if (isCattle && herd.daysSinceBirth !== undefined) {
      const expected = cattlePhaseForHerd(herd.speciesId, herd.daysSinceBirth);
      // A feedlot pen with no declared phase is still on the placement band,
      // so omitting the label cannot bypass the night check.
      const declared = cattleDeclaredPhase(
        herd.speciesId,
        feedLot.phase,
        expected,
      );
      const phaseFactor = cattlePhaseGainFactor(declared, expected);
      if (phaseFactor < 1) {
        gainMultiplier *= phaseFactor;
        notices.push(
          `cattle phase missed (feeding ${declared}, herd needs ${expected}): growth checked at night`,
        );
      }
    }
    const lastChange =
      feedLot.lastRationChangeYearIndex !== undefined &&
      feedLot.lastRationChangeDay !== undefined
        ? clockOrdinalOf(
            feedLot.lastRationChangeYearIndex,
            feedLot.lastRationChangeDay,
          )
        : null;
    const switchPenalty = rationSwitchPenalty({
      lastChangeOrdinal: lastChange,
      clockOrdinal: input.clockOrdinal,
    });
    if (switchPenalty.active) {
      healthPenalty += switchPenalty.healthPenaltyPerDay;
      gainMultiplier *= switchPenalty.gainMultiplier;
      notices.push('abrupt ration switch still settling: acidosis watch');
    }
  }

  // Parasite and chronic-care programmes. Footbath and fly-control stamps are
  // independent of the FEC/drench/housing programme: a footbath must never
  // suppress fly strike, and a fly-control-only programme must not levy the
  // FEC/housing surcharge.
  const programme = herd.parasiteProgramme;
  const parasiteProgrammeActive =
    programme !== undefined &&
    (programme.lastFecYearIndex !== undefined ||
      programme.fecEpg !== undefined ||
      programme.drenchPlanId !== undefined ||
      programme.housingCheckYearIndex !== undefined ||
      programme.housingCheckDay !== undefined);
  const flyProgrammeActive =
    programme !== undefined &&
    (programme.flyControlWindowId !== undefined ||
      programme.flyControlDay !== undefined);
  if (programme !== undefined || unmanagedFlySeason) {
    const penalties = programmePenalties({
      activeProgramme: programme === undefined ? true : parasiteProgrammeActive,
      speciesId: herd.speciesId,
      lastFecOrdinal:
        programme?.lastFecYearIndex !== undefined &&
        programme.lastFecDay !== undefined
          ? clockOrdinalOf(programme.lastFecYearIndex, programme.lastFecDay)
          : null,
      fecEpg: programme?.fecEpg ?? null,
      lastDrenchProduct: programme?.drenchPlanId ?? null,
      flyWindowId: programme?.flyControlWindowId ?? null,
      currentFlyWindowId: flyWindowId(input.yearIndex, weather.tMaxC),
      flyControlDay: programme?.flyControlDay,
      currentDay: input.clockOrdinal,
      footbathRotationId: programme?.footbathRotationId ?? null,
      lastFootbathOrdinal: footbathOrdinalFor(herd),
      housingCheckOrdinal:
        programme?.housingCheckYearIndex !== undefined &&
        programme.housingCheckDay !== undefined
          ? clockOrdinalOf(
              programme.housingCheckYearIndex,
              programme.housingCheckDay,
            )
          : null,
      clockOrdinal: input.clockOrdinal,
      wetMonth: weather.precipMm > 3,
      flySeason: isFlySeason(weather.tMaxC),
      shornSheep: shearReliefActive(herd, input.clockOrdinal),
    });
    healthPenalty += penalties.healthPenaltyPerDay;
    mortalityRate += penalties.mortalityRate;
    if (unmanagedFlySeason && !flyProgrammeActive) {
      notices.push(
        'fly season with no parasite programme: call manage_livestock action=fly_control',
      );
    }
    notices.push(...penalties.notices);
  }

  // Thermal micro-environments.
  if (
    herd.brooderTempC !== undefined &&
    youngAgeDays !== undefined &&
    youngAgeDays <= 21 &&
    (herd.speciesId === 'broiler' || herd.speciesId === 'layer')
  ) {
    const brooder = assessBrooder(herd.brooderTempC, youngAgeDays);
    if (brooder.code !== 'BROODER_OK') {
      healthPenalty += brooder.healthPenalty;
      // Only the tracked young cohort is exposed; an untracked flock gets a
      // zero cohort rather than losing 2% of every bird in the herd.
      const brooderHead = newbornHeadFor(herd, birthFallback ?? 0);
      headLost += Math.min(
        brooderHead,
        Math.ceil(brooderHead * brooder.mortalityRate),
      );
      notices.push(brooder.note);
      deathCause ??= 'brooder';
    }
  }
  const creepDue =
    herd.speciesId === 'swine' &&
    (calvedSwine || (youngAgeDays !== undefined && youngAgeDays <= 21));
  if (creepDue) {
    const pigletHead = newbornHeadFor(herd, birthFallback ?? herd.head);
    const creep = assessCreepZone(herd.creepZoneWarmed === true, pigletHead);
    if (creep.code === 'CREEP_CHILLED') {
      headLost += Math.min(pigletHead, creep.pigletLossHead);
      healthPenalty += 1;
      notices.push(creep.note);
      deathCause ??= 'creep';
    }
  }

  // Undersized troughs: shy drinkers dehydrate even with water in reserve.
  const troughSpaces = herd.waterQuality?.troughSpaces;
  if (troughSpaces !== undefined && herd.head > 0) {
    const requiredFlowLpm = Math.round((herd.head / 10) * 0.5 * 10) / 10;
    const sizing = sizeWater(
      herd.speciesId,
      herd.head,
      troughSpaces,
      herd.waterQuality?.flowLpm ?? requiredFlowLpm,
    );
    if (!sizing.adequate) {
      const share =
        sizing.requiredSpaces > 0
          ? Math.min(1, troughSpaces / sizing.requiredSpaces)
          : 1;
      healthPenalty += Math.round((0.25 + 0.5 * (1 - share)) * 100) / 100;
      notices.push(sizing.note);
    }
  }

  // Frozen supply: the one shared freeze model (livestock-reserves,
  // winterisation event state) already cuts intake in the tick; here intake
  // loss is logged as the leading indicator before health moves.
  if (herd.waterQuality !== undefined) {
    const heated = input.waterHeated ?? effectiveWaterHeated({ herd });
    const frozenShare = waterFreezeFraction(weather.tMinC, heated);
    if (frozenShare > 0) {
      notices.push(
        frozenShare > 0.5
          ? 'water frozen solid: intake falls today, health follows tomorrow'
          : 'freeze watch: unheated troughs are icing over, post a heater before intake drops',
      );
    }
  }

  // Bunk space: crowded bunks discount intake on the recorded fill.
  if (feedLot?.bunkCmPerHead !== undefined && herd.head > 0) {
    const bunk = assessBunkSpace(
      herd.speciesId,
      herd.head,
      feedLot.bunkCmPerHead,
    );
    if (!bunk.adequate) {
      gainMultiplier *= 1 - bunk.intakeDiscount;
      yieldMultiplier *= 1 - bunk.intakeDiscount / 2;
      notices.push(bunk.note);
    }
  }

  // Barn atmosphere: stale litter plus crowding raises ammonia; paid
  // ventilation (persisted `ventilationAirflowHours`) or a muck-out clears
  // it. Clean, ventilated or default-litter herds read ~0 ppm and keep the
  // legacy dynamics exactly.
  const ammoniaPpm = ammoniaPpmForHerd(herd);
  if (ammoniaPpm >= AMMONIA_HEALTH_THRESHOLD_PPM) {
    healthPenalty += AMMONIA_HEALTH_PENALTY;
    mortalityRate += AMMONIA_MORTALITY_RATE;
    notices.push(
      `ammonia ${ammoniaPpm} ppm in stale litter: muck out or run paid ` +
        'ventilation before intake and health slide further',
    );
  }

  // Per-herd lameness: hoof-check/footbath age plus wet plus density plus barn
  // hygiene. A managed herd keeps the crowding/health/disease/bedding legs;
  // only the wet-footbath point is skipped so the managed wet-rotation leg in
  // `programmePenalties` is never double-counted.
  if (ruminantSpecies(herd.speciesId)) {
    const housingCap = herdHousingCapacityHead(herd);
    const lameness = lamenessScoreForHerd(herd, input.clockOrdinal, {
      wet: weather.precipMm > 3,
      densityRatio: housingCap > 0 ? herd.head / housingCap : 0,
      includeFootbath: programme === undefined,
    });
    if (lameness >= LAMENESS_CULL_SCORE) {
      healthPenalty += LAMENESS_HEALTH_PENALTY;
      notices.push(
        `lameness score ${lameness}/3: run a paid footbath ` +
          `(${FOOTBATH_INTERVAL_DAYS}-day stamp) and check pen hygiene/stocking`,
      );
    }
  }

  // Thermal micro-environments: shelter + dry bedding vs open + wet at the
  // same temperature. Bedding counts as dry when refreshed within 7 days
  // (the bedding husbandry task); newborns carry the loss share.
  let coldWetRisk: ReturnType<typeof assessColdWetNewborn> | undefined;
  if (herd.shelterKind !== undefined || newborn) {
    const beddingDry = beddingDryFor(herd, input.clockOrdinal);
    const coldWet = assessColdWetNewborn({
      shelterKind: herd.shelterKind ?? 'open',
      beddingDry,
      tMinC: weather.tMinC,
      precipMm: weather.precipMm,
      windMs: resolved.windMs,
      newborn,
    });
    coldWetRisk = coldWet;
    if (coldWet.code !== 'SHELTER_OK') {
      healthPenalty += coldWet.healthPenalty;
      gainMultiplier *= coldWet.outputMultiplier;
      yieldMultiplier *= coldWet.outputMultiplier;
      if (newborn && coldWet.newbornLossShare > 0) {
        const cohort = newbornHeadFor(herd, birthFallback ?? 1);
        headLost += Math.min(
          cohort,
          Math.max(1, Math.ceil(cohort * coldWet.newbornLossShare)),
        );
        deathCause ??= 'cold_wet';
      }
      notices.push(coldWet.note);
    }
  }

  const shortfall = winterBeddingShortfall({
    speciesId: herd.speciesId,
    beddingAgeDays: beddingAgeDays(herd, input.clockOrdinal),
    tMinC: weather.tMinC,
  });
  if (shortfall.active) {
    healthPenalty += WINTER_BEDDING_SHORTFALL_HEALTH;
    gainMultiplier *= WINTER_BEDDING_SHORTFALL_OUTPUT;
    yieldMultiplier *= WINTER_BEDDING_SHORTFALL_OUTPUT;
    notices.push(shortfall.note ?? 'winter bedding shortfall');
  }

  // Heat intake was applied up front (before the management gate) so an
  // unmanaged herd cannot escape the appetite leg that the tick already
  // enforces through thermal health and mortality.

  return {
    foxProtected: quiet.foxProtected,
    headLost,
    healthPenalty: Math.round(healthPenalty * 100) / 100,
    mortalityRate,
    gainMultiplier: Math.round(gainMultiplier * 1000) / 1000,
    yieldMultiplier: Math.round(yieldMultiplier * 1000) / 1000,
    notices: notices.slice(0, 8),
    ...(coldWetRisk === undefined ? {} : { coldWetRisk }),
    ...(deathCause === undefined ? {} : { deathCause }),
  };
}

/** Structured calving dystocia exchanged between livestock husbandry callers. */
export interface CalvingDystocia {
  readonly calfLost: boolean;
  readonly damHealthPenalty: number;
  readonly notice: string | null;
}

/**
 * Folds a dam-side dystocia score into a synthetic sire weight so the
 * automatic tick and the assisted-birth handler roll from the same risk when
 * the herd carries no recorded sire birth weight.
 */
export function herdWithDamSideDystociaWeight(
  herd: HerdState,
  damRisk: DamDystociaRisk,
): HerdState {
  const sireWeightKg = defaultSireBirthWeightKg(herd.speciesId);
  const avgWeightKg =
    sireWeightKg > 0
      ? sireWeightKg / (damRisk.severity === 'severe' ? 0.095 : 0.075)
      : herd.avgWeightKg;
  return {
    ...herd,
    breedingInputs: {
      ...herd.breedingInputs,
      sireBirthWeightKg: sireWeightKg || 45,
    },
    ...(avgWeightKg === undefined ? {} : { avgWeightKg }),
  };
}

/**
 * Dystocia at a natural calving: an oversize sire on a light dam needs help
 * that is not coming at 2 am. Losses and dam damage are seeded so good
 * sire matching is provably rewarded.
 */
export function dystociaAtCalving(
  herd: HerdState,
  input: {
    readonly seed: string;
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: string;
  },
): CalvingDystocia {
  const calm: CalvingDystocia = {
    calfLost: false,
    damHealthPenalty: 0,
    notice: null,
  };
  const sireKg = herd.breedingInputs?.sireBirthWeightKg;
  if (sireKg === undefined) return calm;
  const damKg = herd.avgWeightKg ?? DAM_WEIGHT_DEFAULTS[herd.speciesId] ?? 100;
  const risk = dystociaRisk({
    speciesId: herd.speciesId,
    sireBirthWeightKg: sireKg,
    damWeightKg: damKg,
  });
  if (risk.severity === 'routine') return calm;
  // A stocked lambing/calving kit (pens + iodine) written by `lambing_prep`
  // halves the assisted-delivery odds and the conditional loss share, so
  // preparation is consequential without letting a severe sire/dam mismatch
  // vanish. A missing kit reproduces the unassisted odds bit-for-bit.
  const kitReady = herd.lambingKitReady === true;
  const assistFactor = kitReady ? 0.5 : 1;
  const assistedProbability = risk.assistedProbability * assistFactor;
  const lossShare = kitReady ? 0.25 : 0.5;
  const draw = uniform(
    input.seed,
    'livestock',
    input.day,
    rngPhaseCoordinate(input.yearIndex, input.phase, 'dystocia', herd.id),
    0,
  );
  if (draw >= assistedProbability) return calm;
  if (draw < assistedProbability * lossShare) {
    return {
      calfLost: true,
      damHealthPenalty: 10,
      notice: `${kitReady ? 'assisted' : 'unassisted'} ${risk.severity} dystocia in ${herd.id}: calf lost, dam damaged`,
    };
  }
  return {
    calfLost: false,
    damHealthPenalty: 5,
    notice: `hard calving in ${herd.id}: dam needs the vet in the morning`,
  };
}

/** Structured parasite programme input exchanged between livestock husbandry callers. */
export interface ParasiteProgrammeInput {
  readonly speciesId: string;
  readonly lastFecOrdinal: number | null;
  readonly fecEpg: number | null;
  readonly lastDrenchProduct: string | null;
  readonly flyWindowId: string | null;
  readonly currentFlyWindowId: string;
  readonly footbathRotationId: string | null;
  readonly lastFootbathOrdinal: number | null;
  readonly housingCheckOrdinal: number | null;
  readonly clockOrdinal: number;
  readonly wetMonth: boolean;
  readonly flySeason: boolean;
  /** Absolute day fly control was applied; absent in string-id-only callers. */
  readonly flyControlDay?: number | undefined;
  /** Absolute current day for the 90-day fly-control expiry check. */
  readonly currentDay?: number | undefined;
  /** Recent shearing (sheep-gated tick relief; ignored for other species). */
  readonly shornSheep?: boolean;
  readonly activeProgramme?: boolean;
}

/** Days a bedding refresh stays dry; shared by cold-wet and care readouts. */
export const BEDDING_DRY_DAYS = 7;
/** Daily brooder drift toward ambient when no heat source is posted (C). */
export const BROODER_AMBIENT_DRIFT_C_PER_TICK = 0.5;
/** Winter bedding-shortfall health debit for ruminants (points/tick). */
export const WINTER_BEDDING_SHORTFALL_HEALTH = 0.4;
/** Winter bedding-shortfall output debit for ruminants. */
export const WINTER_BEDDING_SHORTFALL_OUTPUT = 0.9;

export interface WelfareSpeciesBand {
  readonly beddingSensitive: boolean;
  readonly flyStrike: number;
  readonly flyMortality: number;
}

export const WELFARE_SPECIES_BANDS: Readonly<
  Record<string, WelfareSpeciesBand>
> = {
  sheep: { beddingSensitive: true, flyStrike: 0.4, flyMortality: 0.001 },
  beef_cow_calf: {
    beddingSensitive: true,
    flyStrike: 0.2,
    flyMortality: 0.0004,
  },
  dairy_cow: { beddingSensitive: true, flyStrike: 0.2, flyMortality: 0.0004 },
  layer: { beddingSensitive: true, flyStrike: 0.2, flyMortality: 0.0004 },
  broiler: { beddingSensitive: false, flyStrike: 0.2, flyMortality: 0.0004 },
  feedlot: { beddingSensitive: false, flyStrike: 0.2, flyMortality: 0.0004 },
  swine: { beddingSensitive: false, flyStrike: 0, flyMortality: 0 },
};

function welfareBandFor(speciesId: string): WelfareSpeciesBand {
  return (
    WELFARE_SPECIES_BANDS[speciesId] ?? {
      beddingSensitive: false,
      flyStrike: 0.2,
      flyMortality: 0.0004,
    }
  );
}

function beddingSensitiveSpecies(speciesId: string): boolean {
  return welfareBandFor(speciesId).beddingSensitive;
}

export function ruminantSpecies(speciesId: string): boolean {
  return (
    speciesId === 'sheep' ||
    speciesId === 'beef_cow_calf' ||
    speciesId === 'dairy_cow'
  );
}

/** True when the recorded bedding refresh is inside the shared dry window. */
export function beddingDryFor(
  herd: Pick<HerdState, 'care' | 'movements'>,
  clockOrdinal: number,
): boolean {
  const age = beddingAgeDays(herd, clockOrdinal);
  return age !== null && age <= BEDDING_DRY_DAYS;
}

/** Days since the last recorded bedding refresh, or since arrival when never bedded. */
export function beddingAgeDays(
  herd: Pick<HerdState, 'care' | 'movements'>,
  clockOrdinal: number,
): number | null {
  const yearIndex = herd.care?.lastBeddingYearIndex;
  const day = herd.care?.lastBeddingDay;
  if (yearIndex !== undefined && day !== undefined) {
    const age = clockOrdinal - (yearIndex * 365 + day);
    return age >= 0 ? age : null;
  }
  let arrival: number | null = null;
  for (const movement of herd.movements ?? []) {
    if (movement.kind !== 'purchase') continue;
    const ordinal = movement.yearIndex * 365 + movement.day;
    if (arrival === null || ordinal < arrival) arrival = ordinal;
  }
  if (arrival === null) return null;
  const age = clockOrdinal - arrival;
  return age >= 0 ? age : null;
}

/**
 * Winter bedding shortfall for a bedding-sensitive herd (ruminants and
 * layers): stale bedding in freezing weather costs health and output even
 * when no newborn cohort is present.
 */
export function winterBeddingShortfall(input: {
  readonly speciesId: string;
  readonly beddingAgeDays: number | null;
  readonly tMinC: number;
}): { readonly active: boolean; readonly note: string | null } {
  if (
    !beddingSensitiveSpecies(input.speciesId) ||
    input.tMinC >= 0 ||
    (input.beddingAgeDays !== null && input.beddingAgeDays <= BEDDING_DRY_DAYS)
  ) {
    return { active: false, note: null };
  }
  return {
    active: true,
    note: 'winter bedding shortfall: wet lying area pulls condition off bedding-sensitive stock',
  };
}

/** FEC validity window (days): blind drenching past this is resistance farming. */
export { FEC_VALID_DAYS };

/** Fly-control window length (days) per treatment. */
export const FLY_WINDOW_DAYS = 90;

/** Maximum daily temperature below which fly strike is not in season (C). */
export const FLY_SEASON_MIN_TEMP_C = 27;

/** True when the day's peak temperature puts fly strike in season. */
export function isFlySeason(tMaxC: number): boolean {
  return tMaxC >= FLY_SEASON_MIN_TEMP_C;
}

/** Single source of the fly-season window id used by tools and the engine. */
export function flyWindowId(yearIndex: number, tMaxC: number): string {
  return `FLY-${yearIndex}-${isFlySeason(tMaxC) ? 'summer' : 'off'}`;
}

/** Footbath rotation interval (days) in wet months. */
export const FOOTBATH_INTERVAL_DAYS = 21;

/** Structured programme penalty exchanged between livestock husbandry callers. */
export interface ProgrammePenalty {
  readonly healthPenaltyPerDay: number;
  readonly mortalityRate: number;
  readonly notices: readonly string[];
}

/**
 * Chronic-drain routines: FEC-driven drench plans, footbath rotation in wet
 * months, fly control before summer strike, lice/mange housing checks.
 * Repeats matter: same-product drenches without rotation halve efficacy and
 * flag resistance; blind (no recent FEC) drenches run at reduced efficacy.
 */
export function programmePenalties(
  input: ParasiteProgrammeInput,
): ProgrammePenalty {
  const notices: string[] = [];
  let healthPenaltyPerDay = 0;
  let mortalityRate = 0;
  const ruminant = ruminantSpecies(input.speciesId);
  const programmeActive = input.activeProgramme !== false;
  const daysSinceFec =
    input.lastFecOrdinal === null
      ? null
      : input.clockOrdinal - input.lastFecOrdinal;
  if (
    programmeActive &&
    ruminant &&
    (daysSinceFec === null || daysSinceFec > 120)
  ) {
    healthPenaltyPerDay += 0.15;
    notices.push('no FEC-driven drench plan: barber-pole builds silently');
  }
  const flyControlFresh =
    input.flyControlDay !== undefined &&
    input.currentDay !== undefined &&
    input.currentDay - input.flyControlDay >= 0 &&
    input.currentDay - input.flyControlDay < FLY_WINDOW_DAYS;
  // Fly strike is not opt-in: it is gated on the fly window, never on whether
  // a broader parasite programme exists, so a footbath-only programme cannot
  // immunise the flock for the season.
  if (
    input.flySeason &&
    input.flyWindowId !== input.currentFlyWindowId &&
    !flyControlFresh
  ) {
    const band = welfareBandFor(input.speciesId);
    const shorn = input.speciesId === 'sheep' && input.shornSheep === true;
    healthPenaltyPerDay += shorn ? 0.15 : band.flyStrike;
    mortalityRate += shorn ? 0 : band.flyMortality;
    notices.push('fly control not set for the season: strike and stress');
    if (shorn) {
      notices.push('shorn fleece off: strike habitat down, pressure eased');
    }
  }
  if (input.wetMonth && ruminant) {
    const daysSinceFootbath =
      input.lastFootbathOrdinal === null
        ? null
        : input.clockOrdinal - input.lastFootbathOrdinal;
    if (
      daysSinceFootbath === null ||
      daysSinceFootbath > FOOTBATH_INTERVAL_DAYS
    ) {
      healthPenaltyPerDay += 0.25;
      notices.push(
        'footbath rotation slipped in wet weather: lameness spreads',
      );
    }
  }
  if (
    programmeActive &&
    (input.speciesId === 'sheep' || input.speciesId === 'dairy_cow') &&
    (input.housingCheckOrdinal === null ||
      input.clockOrdinal - input.housingCheckOrdinal > 180)
  ) {
    healthPenaltyPerDay += 0.1;
    notices.push(
      'lice/mange housing check overdue: winter itch becomes spring culls',
    );
  }
  return { healthPenaltyPerDay, mortalityRate, notices };
}

/** Structured drench efficacy exchanged between livestock husbandry callers. */
export interface DrenchEfficacy {
  /** Share of the parasite burden cleared, 0..1. */
  readonly efficacy: number;
  readonly resistanceRisk: boolean;
  readonly note: string;
}

// @lat: [[livestock-systems#Livestock systems#Herd-work days]]
/**
 * Drench efficacy from FEC targeting and product rotation. Drenching on a
 * fresh FEC with a rotated product clears the burden; blind repeats of the
 * same product select resistance and keep the disease. Leaving refugia (a
 * share of the mob deliberately untreated) dilutes resistant alleles and
 * halves the resistance selection even on repeats.
 */
export function drenchEfficacy(input: {
  readonly daysSinceFec: number | null;
  readonly fecEpg: number | null;
  readonly product: string;
  readonly lastDrenchProduct: string | null;
  readonly refugiaShare?: number;
}): DrenchEfficacy {
  const targeted =
    input.daysSinceFec !== null &&
    input.daysSinceFec <= FEC_VALID_DAYS &&
    (input.fecEpg ?? 0) >= 200;
  const rotated =
    input.lastDrenchProduct === null ||
    input.lastDrenchProduct !== input.product;
  const refugia =
    input.refugiaShare !== undefined &&
    Number.isFinite(input.refugiaShare) &&
    input.refugiaShare >= 0.1;
  if (targeted && rotated) {
    return {
      efficacy: 0.95,
      resistanceRisk: false,
      note: 'FEC-targeted rotated drench: burden cleared',
    };
  }
  if (!rotated) {
    return {
      efficacy: refugia ? 0.6 : 0.45,
      resistanceRisk: !refugia,
      note: refugia
        ? 'same product repeated under refugia: slower kill, resistance diluted'
        : 'same product repeated without rotation: resistance selected',
    };
  }
  return {
    efficacy: 0.6,
    resistanceRisk: !refugia,
    note: refugia
      ? 'blind drench with refugia held: survivors dilute, risk contained'
      : 'blind drench with no fresh FEC: under-dosed survivors keep the worms',
  };
}

export interface PaddockParasiteLoad {
  readonly paddockId: string | null;
  readonly load: number;
  readonly intakeFactor: number;
  readonly healthPenaltyPerDay: number;
  readonly fecTargetEpg: number;
}

export function parasiteLoadForHerd(
  state: FarmState,
  herd: HerdState,
): PaddockParasiteLoad {
  const none: PaddockParasiteLoad = {
    paddockId: null,
    load: 0,
    intakeFactor: 1,
    healthPenaltyPerDay: 0,
    fecTargetEpg: 0,
  };
  const loadFor = (
    paddockId: string | null,
    raw: number,
  ): PaddockParasiteLoad => {
    const load = Math.round(Math.max(0, Math.min(1, raw)) * 1000) / 1000;
    return {
      paddockId,
      load,
      intakeFactor: Math.round((1 - 0.25 * load) * 1000) / 1000,
      healthPenaltyPerDay: Math.round(load * 0.3 * 100) / 100,
      fecTargetEpg: Math.round(load * 1500),
    };
  };
  // A persisted faecal-egg count is real burden even when the herd has no
  // paddock record (confined or yarded stock), so a FEC-directed drench has an
  // economic expression on the next tick instead of clearing a number the
  // production system never read.
  const persistedFec = (
    herd as HerdState & {
      parasiteProgramme?: { readonly fecEpg?: number };
    }
  ).parasiteProgramme?.fecEpg;
  const fecLoad =
    typeof persistedFec === 'number' &&
    Number.isFinite(persistedFec) &&
    persistedFec > 0
      ? Math.max(0, Math.min(1, persistedFec / 1500))
      : 0;
  const paddocks = state.paddocks ?? [];
  if (paddocks.length === 0) {
    return fecLoad > 0 ? loadFor(null, fecLoad) : none;
  }
  const assignedId = (herd as HerdState & { paddockId?: string }).paddockId;
  const id =
    assignedId !== undefined &&
    paddocks.some((entry) => entry.id === assignedId)
      ? assignedId
      : paddocks.some((entry) => entry.id === herd.housingId)
        ? herd.housingId
        : undefined;
  const paddock =
    id === undefined ? undefined : paddocks.find((p) => p.id === id);
  const persisted = paddock?.parasiteLoad;
  if (paddock === undefined || !Number.isFinite(persisted)) {
    return fecLoad > 0 ? loadFor(null, fecLoad) : none;
  }
  return loadFor(paddock.id, persisted as number);
}

/** Species compatibility for treatment products. */
export interface TreatmentProductRule {
  readonly productId: string;
  /** Species this product may be used on. */
  readonly species: readonly string[];
  /** Label dose band (ml/head); outside it is under/over-dosing. */
  readonly doseMinMlPerHead: number;
  readonly doseMaxMlPerHead: number;
  /** Default withdrawal (ticks) when the caller omits it. */
  readonly defaultWithdrawalTicks: number;
  readonly route: string;
  /** Published product + handling cost per treated head (cents). */
  readonly costCents: number;
}

/**
 * Label withholding window in ticks for a route, derived from the calibrated
 * bands: intramammary products carry the 72-96 h milk-discard clock, injectable
 * products the 18-28 day drug withdrawal and oral medicated feed the 5-7 day
 * feed withdrawal. Purpose: one calibrated authority for every treatment path.
 */
export function calibratedWithdrawalTicksForRoute(route: string): number {
  if (route === 'intramammary') {
    return Math.round((milkDiscardHours() / 24) * PHASES_PER_DAY);
  }
  if (route === 'oral') {
    return Math.round(medicatedFeedWithdrawalDays() * PHASES_PER_DAY);
  }
  if (
    route === 'intramuscular' ||
    route === 'subcutaneous' ||
    route === 'injectable'
  ) {
    return Math.round(injectableWithdrawalDays() * PHASES_PER_DAY);
  }
  return 0;
}

/** Published label rule for a treatment product id, when one exists. */
export function treatmentProductRule(
  productId: string,
): TreatmentProductRule | undefined {
  return TREATMENT_PRODUCT_RULES.find((rule) => rule.productId === productId);
}

/** Shared treatment product rules constant used across livestock husbandry calculations. */
export const TREATMENT_PRODUCT_RULES: readonly TreatmentProductRule[] = [
  {
    productId: 'mastitis-antibiotic',
    species: ['dairy_cow'],
    doseMinMlPerHead: 5,
    doseMaxMlPerHead: 10,
    defaultWithdrawalTicks: calibratedWithdrawalTicksForRoute('intramammary'),
    route: 'intramammary',
    costCents: 3200,
  },
  {
    productId: 'wormer',
    species: [
      'sheep',
      'beef_cow_calf',
      'dairy_cow',
      'swine',
      'layer',
      'broiler',
    ],
    doseMinMlPerHead: 2,
    doseMaxMlPerHead: 8,
    defaultWithdrawalTicks: 48,
    route: 'oral',
    costCents: 400,
  },
  {
    productId: 'antibiotic-la',
    species: ['beef_cow_calf', 'dairy_cow', 'sheep', 'swine', 'feedlot'],
    doseMinMlPerHead: 3,
    doseMaxMlPerHead: 10,
    defaultWithdrawalTicks: calibratedWithdrawalTicksForRoute('intramuscular'),
    route: 'intramuscular',
    costCents: 1400,
  },
  {
    productId: 'medicated-feed-antibiotic',
    species: [
      'dairy_cow',
      'beef_cow_calf',
      'feedlot',
      'sheep',
      'swine',
      'layer',
      'broiler',
    ],
    doseMinMlPerHead: 1,
    doseMaxMlPerHead: 10,
    defaultWithdrawalTicks: calibratedWithdrawalTicksForRoute('oral'),
    route: 'oral',
    costCents: 700,
  },
  {
    productId: 'footbath-cu',
    species: ['sheep', 'beef_cow_calf', 'dairy_cow'],
    doseMinMlPerHead: 0,
    doseMaxMlPerHead: 0,
    defaultWithdrawalTicks: 0,
    route: 'topical',
    costCents: 250,
  },
  {
    productId: 'antibiotic',
    species: [
      'layer',
      'broiler',
      'beef_cow_calf',
      'feedlot',
      'sheep',
      'swine',
      'dairy_cow',
    ],
    doseMinMlPerHead: 1,
    doseMaxMlPerHead: 10,
    defaultWithdrawalTicks: 48,
    route: 'oral',
    costCents: 1200,
  },
  {
    productId: 'controlled-sedative',
    species: ['beef_cow_calf', 'dairy_cow', 'sheep', 'swine', 'feedlot'],
    doseMinMlPerHead: 1,
    doseMaxMlPerHead: 5,
    defaultWithdrawalTicks: 120,
    route: 'intramuscular',
    costCents: 2500,
  },
];

/** Products behind the vet-script gate: no script, no handling. */
export const RESTRICTED_PRODUCTS: readonly string[] = ['controlled-sedative'];

/** Weight-estimated dose band (mg/kg) when no product label is on file. */
export const WEIGHT_DOSE_BAND_MG_PER_KG = { min: 1, max: 15 } as const;

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly vetScripts?: readonly VetScriptState[];
  }
}

/** One vet-issued script on file for a named herd and procedure. */
export interface VetScriptState {
  readonly id: string;
  readonly herdId: string;
  readonly kind: 'euthanasia' | 'vet_visit';
  readonly issuedYearIndex: number;
  readonly issuedDay: number;
  readonly validThroughYearIndex: number;
  readonly validThroughDay: number;
  /** Bounded source id (for example a settled vet consultation). */
  readonly sourceId?: string;
}

/** How long an issued vet script stays valid. */
export const VET_SCRIPT_VALID_DAYS = 7;
/** Published fee for one vet visit; issuance reuses it rather than a new price. */
export const VET_VISIT_FEE_CENTS = 8000;
/** Maximum number of scripts retained on state. */
const MAX_VET_SCRIPTS = 24;

/** Returns a live, state-derived vet script for a herd and procedure. */
export function vetScriptFor(
  state: FarmState,
  herdId: string,
  kind: VetScriptState['kind'],
): VetScriptState | undefined {
  const now = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  return (state.extendedSystems?.vetScripts ?? []).find(
    (script) =>
      script.herdId === herdId &&
      script.kind === kind &&
      absoluteRunDay(script.validThroughYearIndex, script.validThroughDay) >=
        now,
  );
}

/**
 * The one vet script that authorises a restricted treatment: a live, persisted
 * `vet_visit` script for this herd. A caller-supplied id is only a match check;
 * it never creates authority. Owner: livestock husbandry. Sync: the precision
 * gate below is the single consumer.
 */
export function treatmentVetScriptFor(
  state: FarmState,
  herdId: string,
  requestedScriptId?: string,
): VetScriptState | undefined {
  const script = vetScriptFor(state, herdId, 'vet_visit');
  if (script === undefined) return undefined;
  const requested = requestedScriptId?.trim();
  if (
    requested !== undefined &&
    requested.length > 0 &&
    requested !== script.id
  ) {
    return undefined;
  }
  return script;
}

/** Persists one issued vet script, bounded by id and record count. */
export function issueVetScriptForState(input: {
  readonly state: FarmState;
  readonly herdId: string;
  readonly kind: VetScriptState['kind'];
  readonly sourceId?: string;
}): FarmState {
  const { state, herdId, kind } = input;
  const through =
    absoluteRunDay(state.clock.yearIndex, state.clock.day) +
    VET_SCRIPT_VALID_DAYS -
    1;
  const script: VetScriptState = {
    id: `VETS-${state.clock.yearIndex}-${state.clock.day}-${herdId}-${kind}`,
    herdId,
    kind,
    issuedYearIndex: state.clock.yearIndex,
    issuedDay: state.clock.day,
    validThroughYearIndex: Math.floor(through / 365),
    validThroughDay: (through % 365) + 1,
    ...(input.sourceId === undefined ? {} : { sourceId: input.sourceId }),
  };
  const scripts = (state.extendedSystems?.vetScripts ?? []).filter(
    (entry) => entry.id !== script.id,
  );
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      vetScripts: [...scripts, script].slice(-MAX_VET_SCRIPTS),
    },
  };
}

/** Named dose assessment variant used across livestock husbandry. */
export type DoseAssessment =
  | 'on_label'
  | 'under_dose'
  | 'over_dose'
  | 'unknown_product';

/** Structured treatment precision assessment exchanged between livestock husbandry callers. */
export interface TreatmentPrecisionAssessment {
  readonly allowed: boolean;
  readonly code:
    | 'TREATMENT_OK'
    | 'PRODUCT_SPECIES_MISMATCH'
    | 'UNDERDOSE_RISK'
    | 'OVERDOSE_RISK'
    | 'VET_SCRIPT_REQUIRED'
    | 'ROUTE_MISMATCH'
    | 'DURATION_SHORT';
  readonly doseAssessment: DoseAssessment;
  /** Withdrawal ticks enforced (overdoses extend the label period). */
  readonly withdrawalTicks: number;
  /** Whether the course clears the condition (under-doses do not). */
  readonly clearsCondition: boolean;
  readonly note: string;
}

/**
 * Treatment precision: a species mismatch is blocked, under-dosing selects
 * resistance and overdosing extends withdrawal. Restricted products need a vet
 * script; unknown products keep the legacy record-and-withdraw path.
 */
export function assessTreatmentPrecision(input: {
  readonly speciesId: string;
  readonly product: string;
  readonly doseMlPerHead?: number;
  readonly doseMgPerKg?: number;
  readonly weightKg?: number;
  readonly route?: string;
  readonly durationDays?: number;
  readonly vetScriptId?: string;
  readonly requestedWithdrawalTicks?: number;
  /** Authoritative state + herd: when present, a restricted product requires a matching live script. */
  readonly state?: FarmState;
  readonly herdId?: string;
}): TreatmentPrecisionAssessment {
  const rule = TREATMENT_PRODUCT_RULES.find(
    (candidate) => candidate.productId === input.product,
  );
  if (rule === undefined) {
    // Route-aware fallback from the calibrated withholding bands; an unlisted
    // product still carries a published floor so a caller cannot select a zero
    // withdrawal by naming an unknown product.
    const routeTicks = calibratedWithdrawalTicksForRoute(input.route ?? '');
    const minimumTicks = Math.max(48, routeTicks);
    return {
      allowed: true,
      code: 'TREATMENT_OK',
      doseAssessment: 'unknown_product',
      withdrawalTicks: Math.max(
        input.requestedWithdrawalTicks ?? minimumTicks,
        minimumTicks,
      ),
      clearsCondition: true,
      note: 'unlisted product: recorded with a published minimum withdrawal',
    };
  }
  if (!rule.species.includes(input.speciesId)) {
    return {
      allowed: false,
      code: 'PRODUCT_SPECIES_MISMATCH',
      doseAssessment: 'on_label',
      withdrawalTicks: 0,
      clearsCondition: false,
      note: `${input.product} is not licensed for ${input.speciesId}: treated the wrong stock`,
    };
  }
  if (RESTRICTED_PRODUCTS.includes(input.product)) {
    // State-authoritative path: a persisted, matching, unexpired vet script for
    // this herd is the only authority. A caller id alone is never enough.
    const script =
      input.state !== undefined && input.herdId !== undefined
        ? treatmentVetScriptFor(input.state, input.herdId, input.vetScriptId)
        : undefined;
    const legacyIdPresent = (input.vetScriptId ?? '').trim().length > 0;
    // Fail closed when state is supplied but no script matches; the legacy
    // caller-id path is retained only for state-free pure callers/tests.
    if (
      script === undefined &&
      (input.state !== undefined || !legacyIdPresent)
    ) {
      return {
        allowed: false,
        code: 'VET_SCRIPT_REQUIRED',
        doseAssessment: 'on_label',
        withdrawalTicks: 0,
        clearsCondition: false,
        note: `${input.product} is restricted: a live vet script must be on file for this herd before handling`,
      };
    }
  }
  // Weight-estimated dosing: mg/kg against the live weight prices the guess.
  if (input.doseMgPerKg !== undefined) {
    const band = WEIGHT_DOSE_BAND_MG_PER_KG;
    if (input.doseMgPerKg < band.min) {
      return {
        allowed: true,
        code: 'UNDERDOSE_RISK',
        doseAssessment: 'under_dose',
        withdrawalTicks:
          input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks,
        clearsCondition: false,
        note: `weight-estimated ${input.doseMgPerKg} mg/kg under the ${band.min} floor${input.weightKg === undefined ? ' with no live weight on record' : ''}: selects resistance, keeps the disease`,
      };
    }
    if (input.doseMgPerKg > band.max) {
      const extended = Math.ceil(
        (input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks) * 1.5,
      );
      return {
        allowed: true,
        code: 'OVERDOSE_RISK',
        doseAssessment: 'over_dose',
        withdrawalTicks: extended,
        clearsCondition: true,
        note: `weight-estimated ${input.doseMgPerKg} mg/kg over the ${band.max} ceiling: cure at the price of extended withdrawal`,
      };
    }
  }
  if (
    input.route !== undefined &&
    input.route.trim().length > 0 &&
    input.route !== rule.route
  ) {
    return {
      allowed: true,
      code: 'ROUTE_MISMATCH',
      doseAssessment: 'on_label',
      withdrawalTicks:
        input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks,
      clearsCondition: false,
      note: `${input.product} goes ${rule.route}; ${input.route} misses the site and the cure`,
    };
  }
  if (
    input.durationDays !== undefined &&
    Number.isFinite(input.durationDays) &&
    input.durationDays < 3 &&
    input.product !== 'footbath-cu'
  ) {
    return {
      allowed: true,
      code: 'DURATION_SHORT',
      doseAssessment: 'on_label',
      withdrawalTicks:
        input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks,
      clearsCondition: false,
      note: `${input.durationDays}-day course stops early: the fever breaks, the pathogen does not`,
    };
  }
  if (input.doseMlPerHead === undefined) {
    return {
      allowed: true,
      code: 'TREATMENT_OK',
      doseAssessment: 'on_label',
      withdrawalTicks:
        input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks,
      clearsCondition: true,
      note: 'label dose assumed: course clears the condition',
    };
  }
  if (input.doseMlPerHead < rule.doseMinMlPerHead) {
    return {
      allowed: true,
      code: 'UNDERDOSE_RISK',
      doseAssessment: 'under_dose',
      withdrawalTicks:
        input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks,
      clearsCondition: false,
      note: 'under-dosed to make it last: selects resistance, keeps the disease',
    };
  }
  if (input.doseMlPerHead > rule.doseMaxMlPerHead) {
    const extended = Math.ceil(
      (input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks) * 1.5,
    );
    return {
      allowed: true,
      code: 'OVERDOSE_RISK',
      doseAssessment: 'over_dose',
      withdrawalTicks: extended,
      clearsCondition: true,
      note: 'over label dose: cure at the price of extended withdrawal',
    };
  }
  return {
    allowed: true,
    code: 'TREATMENT_OK',
    doseAssessment: 'on_label',
    withdrawalTicks:
      input.requestedWithdrawalTicks ?? rule.defaultWithdrawalTicks,
    clearsCondition: true,
    note: 'label dose by weight with the withdrawal in writing',
  };
}

/** Post-purchase standstill for arrivals (days). */
export const ARRIVAL_STANDSTILL_DAYS = 6;

/** Structured arrival standstill exchanged between livestock husbandry callers. */
export interface ArrivalStandstill {
  readonly blocked: boolean;
  readonly code: 'MOVEMENT_OK' | 'STANDSTILL_BLOCK';
  readonly daysRemaining: number;
  readonly note: string;
}

/**
 * Generic arrival standstill from purchase-movement history: the quick sale
 * inside six days of arrival is blocked. Starter herds (no purchase record)
 * are exempt.
 */
export function arrivalStandstill(
  movements:
    | readonly {
        readonly kind: string;
        readonly yearIndex: number;
        readonly day: number;
        readonly animalIds?: readonly string[];
      }[]
    | undefined,
  clockOrdinal: number,
  purchaseOnFile?: {
    readonly yearIndex: number;
    readonly day: number;
    readonly animalIds?: readonly string[];
  },
  selectedAnimalIds?: readonly string[],
): ArrivalStandstill {
  const recorded = (movements ?? []).filter(
    (movement) => movement.kind === 'purchase',
  );
  const purchases =
    recorded.length > 0 || purchaseOnFile === undefined
      ? recorded
      : [purchaseOnFile];
  if (purchases.length === 0) {
    return {
      blocked: false,
      code: 'MOVEMENT_OK',
      daysRemaining: 0,
      note: 'no arrival on record: free to move',
    };
  }
  // A purchase movement with no per-animal attribution is a whole-herd arrival
  // (a brand-new herd or a legacy purchase), so it blocks every selection. A
  // top-up records the ids it added and blocks only those animals.
  const selected =
    selectedAnimalIds === undefined ? undefined : new Set(selectedAnimalIds);
  const relevant =
    selected === undefined
      ? purchases
      : purchases.filter(
          (purchase) =>
            purchase.animalIds === undefined ||
            purchase.animalIds.length === 0 ||
            purchase.animalIds.some((id) => selected.has(id)),
        );
  if (relevant.length === 0) {
    return {
      blocked: false,
      code: 'MOVEMENT_OK',
      daysRemaining: 0,
      note: 'selected animals arrived before the standstill window',
    };
  }
  const latest = relevant.reduce((earlier, later) =>
    earlier.yearIndex * 365 + earlier.day >= later.yearIndex * 365 + later.day
      ? earlier
      : later,
  );
  const elapsed = clockOrdinal - (latest.yearIndex * 365 + latest.day);
  if (elapsed >= ARRIVAL_STANDSTILL_DAYS) {
    return {
      blocked: false,
      code: 'MOVEMENT_OK',
      daysRemaining: 0,
      note: 'arrival standstill elapsed: free to move',
    };
  }
  return {
    blocked: true,
    code: 'STANDSTILL_BLOCK',
    daysRemaining: ARRIVAL_STANDSTILL_DAYS - Math.max(0, elapsed),
    note: `arrival ${Math.max(0, elapsed)} days ago: standstill blocks the quick sale`,
  };
}

/** Movements consulted by the arrival-standstill helpers. */
interface ArrivalMovementLike {
  readonly kind: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly head?: number;
  readonly animalIds?: readonly string[];
}

/**
 * Head of an untracked herd that is still inside the arrival standstill
 * window. A per-animal top-up movement records the ids it added and blocks only
 * those; an unattributed purchase blocks the head it brought in (a brand-new
 * herd's whole head). Returns 0 when no arrival is in window.
 */
export function arrivalStandstillBlockedHead(input: {
  readonly movements?: readonly ArrivalMovementLike[];
  readonly purchaseOnFile?: ArrivalMovementLike;
  readonly herdHead: number;
  readonly clockOrdinal: number;
}): number {
  const recorded = (input.movements ?? []).filter(
    (movement) => movement.kind === 'purchase',
  );
  const purchases =
    recorded.length > 0 || input.purchaseOnFile === undefined
      ? recorded
      : [input.purchaseOnFile];
  const blockedIds = new Set<string>();
  let unattributedHead = 0;
  for (const purchase of purchases) {
    const elapsed =
      input.clockOrdinal - (purchase.yearIndex * 365 + purchase.day);
    if (elapsed >= ARRIVAL_STANDSTILL_DAYS) continue;
    if (purchase.animalIds !== undefined && purchase.animalIds.length > 0) {
      for (const id of purchase.animalIds) blockedIds.add(id);
      continue;
    }
    const head =
      typeof purchase.head === 'number' &&
      Number.isFinite(purchase.head) &&
      purchase.head > 0
        ? Math.floor(purchase.head)
        : input.herdHead;
    unattributedHead += head;
  }
  return Math.min(
    Math.max(0, input.herdHead),
    Math.max(0, unattributedHead) + blockedIds.size,
  );
}

/**
 * Per-animal selection for an outlet (processing) that ships a head count from
 * a tracked herd: prefer the oldest animals that are not inside the arrival
 * standstill so a recent top-up does not freeze the pre-existing cohort.
 * Returns undefined when the herd has no per-animal records (the outlet then
 * falls back to a head-count standstill scope).
 */
export function saleableAnimalIds(
  herd: {
    readonly individuals?: readonly {
      readonly id: string;
      readonly status?: string;
      readonly healthStatus?: string;
    }[];
    readonly movements?: readonly ArrivalMovementLike[];
    readonly purchaseOnFile?: ArrivalMovementLike;
  },
  clockOrdinal: number,
  headCount: number,
): readonly string[] | undefined {
  if (headCount <= 0) return undefined;
  const active = (herd.individuals ?? [])
    .filter(
      (animal) =>
        (animal.status === undefined || animal.status === 'active') &&
        animal.healthStatus !== 'dead',
    )
    .map((animal) => animal.id);
  if (active.length === 0) return undefined;
  const blocked = new Set<string>();
  const recorded = (herd.movements ?? []).filter(
    (movement) => movement.kind === 'purchase',
  );
  const purchases =
    recorded.length > 0 || herd.purchaseOnFile === undefined
      ? recorded
      : [herd.purchaseOnFile];
  for (const purchase of purchases) {
    const elapsed = clockOrdinal - (purchase.yearIndex * 365 + purchase.day);
    if (elapsed >= ARRIVAL_STANDSTILL_DAYS) continue;
    if (purchase.animalIds === undefined || purchase.animalIds.length === 0) {
      return undefined;
    }
    for (const id of purchase.animalIds) blocked.add(id);
  }
  const eligible = active.filter((id) => !blocked.has(id));
  if (eligible.length < headCount) return undefined;
  return eligible.slice(0, headCount);
}

/** Structured disposal clock exchanged between livestock husbandry callers. */
export interface DisposalClock {
  readonly code: 'DISPOSAL_OK' | 'DISPOSAL_LATE' | 'DISPOSAL_ROUTINE';
  /** Fine (cents) when the renderer comes Tuesday instead of today. */
  readonly fineCents: number;
  readonly daysSinceDeath: number | null;
  readonly note: string;
}

/** Late-disposal fine (disease, scavengers and the inspection photo). */
export const LATE_DISPOSAL_FINE_CENTS = 15_000;

/** Phase position within the day as a fractional day (0..0.75). */
function phaseFraction(clockTicks: number | undefined): number {
  if (clockTicks === undefined) return 0;
  return (clockTicks % PHASES_PER_DAY) / PHASES_PER_DAY;
}

/**
 * Disposal clock from death-movement history and the care ledger: dead stock
 * leaves inside 24-72 h (see waste-system deadlines). Timely disposal is
 * routine; stale deaths with no disposal record are fined.
 */
export function disposalClock(input: {
  readonly deathOrdinals: readonly number[];
  readonly disposeOrdinals: readonly number[];
  readonly clockOrdinal: number;
  readonly clockTicks?: number;
  readonly healthPct?: number;
  readonly diseaseSeverity?: number;
  readonly conditionSeverity?: number;
}): DisposalClock {
  if (input.deathOrdinals.length === 0) {
    return {
      code: 'DISPOSAL_ROUTINE',
      fineCents: 0,
      daysSinceDeath: null,
      note: 'no deaths on record: routine disposal duty',
    };
  }
  const pairing = pairedDisposalClear(
    input.deathOrdinals,
    input.disposeOrdinals,
  );
  const elapsedBase = input.clockOrdinal + phaseFraction(input.clockTicks);
  if (pairing.remainingDeaths.length === 0) {
    const latestDeath = Math.max(...input.deathOrdinals);
    return {
      code: 'DISPOSAL_OK',
      fineCents: 0,
      daysSinceDeath: Math.max(
        0,
        Math.round((elapsedBase - latestDeath) * 6) / 6,
      ),
      note: 'dead stock removed inside the window',
    };
  }
  // A backlog is priced from the oldest outstanding carcass, matching the
  // dead-stock disposal gate so a fresh death cannot mask an old one.
  const outstandingDeath = Math.min(...pairing.remainingDeaths);
  const daysSinceDeath = Math.max(
    0,
    Math.round((elapsedBase - outstandingDeath) * 6) / 6,
  );
  const hoursElapsed = (elapsedBase - outstandingDeath) * 24;
  const severity =
    input.conditionSeverity ??
    (input.healthPct === undefined && input.diseaseSeverity === undefined
      ? 0.5
      : deadStockConditionSeverity({
          healthPct: input.healthPct,
          diseaseSeverity: input.diseaseSeverity,
        }));
  const deadlineHours = deadStockDeadlineHours(severity);
  if (!deadStockCompliance(severity, hoursElapsed)) {
    return {
      code: 'DISPOSAL_LATE',
      fineCents: LATE_DISPOSAL_FINE_CENTS,
      daysSinceDeath,
      note: `dead stock left past the ${deadlineHours} h rule: disease, scavengers, inspection photo`,
    };
  }
  return {
    code: 'DISPOSAL_OK',
    fineCents: 0,
    daysSinceDeath,
    note: `death on record and still inside the ${deadlineHours} h disposal window`,
  };
}

/**
 * T7 disposal compounding (Night): undisposed dead stock
 * past the 48 h severe-end deadline accrues a nightly charge that grows
 * geometrically with days late, cuts neighbour standing through the
 * complaint path, and seeds a filth-route outbreak on the disposal.avian
 * stream.
 */
export const DISPOSAL_COMPOUND_BASE_CENTS = 1_500;
/** Shared disposal compound growth per late day constant used across livestock husbandry calculations. */
export const DISPOSAL_COMPOUND_GROWTH_PER_LATE_DAY = 1.5;
// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry#Disposal compounding and pen recovery actions]]
/** Shared disposal compound cap cents constant used across livestock husbandry calculations. */
export const DISPOSAL_COMPOUND_CAP_CENTS = 30_000;
/** Shared disposal compound outbreak per late day constant used across livestock husbandry calculations. */
export const DISPOSAL_COMPOUND_OUTBREAK_PER_LATE_DAY = 0.03;
/** Shared disposal compound outbreak cap constant used across livestock husbandry calculations. */
export const DISPOSAL_COMPOUND_OUTBREAK_CAP = 0.25;
/** Filth-route pathogen seeded by week-old dead stock (sick, not quarantined). */
export const DISPOSAL_COMPOUND_PATHOGEN = 'enteric';
/** Severe-end disposal deadline (days) backing the compounding clock. */
export const DISPOSAL_COMPOUND_DEADLINE_DAYS = 2;

/** One herd's undisposed dead stock past the compounding deadline. */
export interface StaleDisposal {
  readonly herdId: string;
  readonly daysSinceDeath: number;
  readonly daysLate: number;
  /** Absolute ordinals of the still-undisposed deaths (settlement key root). */
  readonly outstandingOrdinals: readonly number[];
}

/** Settlement key rooting one disposal-compounding charge to a death. */
export function disposalSettlementKey(
  herdId: string,
  movementId: string,
): string {
  return `DISP-${herdId}-${movementId}`;
}

/** Finds undisposed dead stock past the deadline (null when clear). */
export function staleDisposalClock(
  herd: Pick<HerdState, 'id' | 'movements' | 'care' | 'healthPct' | 'disease'>,
  clockOrdinal: number,
  clockTicks?: number,
): StaleDisposal | null {
  const outstanding = outstandingDisposalDeaths(herd);
  if (outstanding.length === 0) return null;
  const outstandingOrdinals = outstanding.map((death) => death.ordinal);
  // Price the backlog from the oldest outstanding carcass so a fresh death
  // cannot mask an older one.
  const outstandingDeath = Math.min(...outstandingOrdinals);
  const now = clockOrdinal + phaseFraction(clockTicks);
  const daysSinceDeath = Math.max(
    0,
    Math.round((now - outstandingDeath) * 6) / 6,
  );
  const hoursElapsed = (now - outstandingDeath) * 24;
  const severity = deadStockConditionSeverity({
    healthPct: herd.healthPct,
    diseaseSeverity: herd.disease?.severity,
  });
  const deadlineDays = deadStockDeadlineHours(severity) / 24;
  if (deadStockCompliance(severity, hoursElapsed)) return null;
  return {
    herdId: herd.id,
    daysSinceDeath,
    daysLate: Math.max(1, Math.floor(daysSinceDeath - deadlineDays)),
    outstandingOrdinals,
  };
}

/**
 * Standard-ruleset disclosure for the disposal-compounding clock: the severe
 * deadline, the would-be nightly charge at the existing cap and the enteric
 * outbreak pressure, without posting anything. Observation layers publish
 * this so `standard` stays comparable while the clock stays visible.
 */
export function disposalCompoundingPreview(
  herd: Pick<HerdState, 'id' | 'movements' | 'care' | 'healthPct' | 'disease'>,
  clockOrdinal: number,
  clockTicks?: number,
): {
  readonly code: 'DISPOSAL_ROUTINE' | 'DISPOSAL_DUE';
  readonly deadlineDays: number;
  readonly daysLate: number;
  readonly wouldBeChargeCents: number;
  readonly entericPressure: number;
  readonly note: string;
} {
  const stale = staleDisposalClock(herd, clockOrdinal, clockTicks);
  const deadlineDays =
    deadStockDeadlineHours(
      deadStockConditionSeverity({
        healthPct: herd.healthPct,
        diseaseSeverity: herd.disease?.severity,
      }),
    ) / 24;
  if (stale === null) {
    return {
      code: 'DISPOSAL_ROUTINE',
      deadlineDays,
      daysLate: 0,
      wouldBeChargeCents: 0,
      entericPressure: 0,
      note: 'no undisposed dead stock past the compounding deadline',
    };
  }
  const charge = disposalCompoundCharge(stale.daysLate);
  return {
    code: 'DISPOSAL_DUE',
    deadlineDays,
    daysLate: stale.daysLate,
    wouldBeChargeCents: charge.fineCents,
    entericPressure: Math.round(charge.outbreakProbability * 1000) / 1000,
    note:
      `dead stock undisposed ${stale.daysLate}d past the ` +
      `${deadlineDays}d deadline: would-be charge ` +
      `${charge.fineCents}c (cap ${DISPOSAL_COMPOUND_CAP_CENTS}c)`,
  };
}

/** Nightly compounding price for undisposed dead stock. */
export interface DisposalCompoundCharge {
  readonly fineCents: number;
  readonly outbreakProbability: number;
}

/** Nightly compounding price from days past the deadline. */
export function disposalCompoundCharge(
  daysLate: number,
): DisposalCompoundCharge {
  const late = Math.max(1, Math.floor(daysLate));
  return {
    fineCents: Math.min(
      DISPOSAL_COMPOUND_CAP_CENTS,
      Math.round(
        DISPOSAL_COMPOUND_BASE_CENTS *
          DISPOSAL_COMPOUND_GROWTH_PER_LATE_DAY ** late,
      ),
    ),
    outbreakProbability: Math.min(
      DISPOSAL_COMPOUND_OUTBREAK_CAP,
      DISPOSAL_COMPOUND_OUTBREAK_PER_LATE_DAY * late,
    ),
  };
}

/** Maximum retained disposal-compounding settlement keys. */
export const MAX_DISPOSAL_SETTLEMENT_KEYS = 512;

/**
 * Nightly disposal-compounding advance for the Finance Night close: double-entry
 * postings with a cash clamp, guarded by a single-writer key per death movement so
 * Night re-runs cannot double-post.
 */
export function advanceDisposalCompounding(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  // Explicit opt-out suppresses the charge, complaint and outbreak. Absent
  // keeps the published default-on behaviour, and the preview stays ungated so
  // the due clock is always disclosed. Single source: the persisted run flag.
  if (state.extendedSystems?.enableDisposalCompounding === false) return state;
  const clockOrdinal = clock.yearIndex * 365 + clock.day;
  let next = state;
  for (const herd of state.livestock) {
    const stale = staleDisposalClock(herd, clockOrdinal, clock.ticks);
    if (stale === null) continue;
    // Single-writer guard: each outstanding death movement settles at most
    // once, keyed by its movement id (ordinal fallback when unlabelled).
    const settled = new Set(
      next.extendedSystems?.disposalCompoundedMovementIds ?? [],
    );
    // One high-water key per herd is never evicted by the 512-key bound: a
    // settled night stays settled no matter how many deaths the herd carries.
    const highWaterPrefix = `HW-${herd.id}-`;
    const settledHighWater = [...settled].find((key) =>
      key.startsWith(highWaterPrefix),
    );
    const settledOrdinal =
      settledHighWater === undefined
        ? -1
        : Number(settledHighWater.slice(highWaterPrefix.length));
    if (Number.isFinite(settledOrdinal) && settledOrdinal >= clockOrdinal) {
      continue;
    }
    const deathMovements = (herd.movements ?? []).filter(
      (movement) => movement.kind === 'death',
    );
    const keys = stale.outstandingOrdinals.map((ordinal) => {
      const movement = deathMovements.find(
        (candidate) => candidate.yearIndex * 365 + candidate.day === ordinal,
      );
      return disposalSettlementKey(
        herd.id,
        movement?.id ?? `ordinal-${ordinal}`,
      );
    });
    // A carcass compounds once per night: the night-scoped key makes a Night
    // re-run idempotent while the next night charges again as daysLate grows.
    const nightKeys = keys.map((key) => `${key}@${clockOrdinal}`);
    if (nightKeys.length > 0 && nightKeys.every((key) => settled.has(key))) {
      continue;
    }
    const charge = disposalCompoundCharge(stale.daysLate);
    if (charge.fineCents > 0) {
      const ledger = payOrAccrue(
        next.ledger,
        clock,
        `Overdue disposal compounding: ${herd.id} (${stale.daysLate}d late)`,
        'fines',
        charge.fineCents,
      );
      next = {
        ...next,
        ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    const neighbour =
      nearestSensitiveNeighbour(next) ?? (next.neighbours ?? [])[0];
    if (neighbour !== undefined) {
      next = recordNeighbourComplaint(next, neighbour.id, clock);
    }
    const current =
      next.livestock.find((candidate) => candidate.id === herd.id) ?? herd;
    if (current.disease === undefined) {
      const draw = uniform(
        seed,
        'disposal.avian',
        clock.day,
        rngPhaseCoordinate(clock.yearIndex, clock.phase, 'outbreak', herd.id),
        0,
      );
      if (draw < charge.outbreakProbability) {
        next = {
          ...next,
          livestock: next.livestock.map((candidate) =>
            candidate.id === herd.id
              ? {
                  ...candidate,
                  disease: {
                    pathogen: DISPOSAL_COMPOUND_PATHOGEN,
                    severity: 0.4,
                    daysRemaining: 14,
                    quarantined: true,
                  },
                }
              : candidate,
          ),
        };
      }
    }
    for (const key of [...keys, ...nightKeys]) settled.add(key);
    const withoutOldHighWater = [...settled].filter(
      (key) => !key.startsWith(highWaterPrefix),
    );
    withoutOldHighWater.push(`${highWaterPrefix}${clockOrdinal}`);
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        disposalCompoundedMovementIds: withoutOldHighWater.slice(
          -MAX_DISPOSAL_SETTLEMENT_KEYS,
        ),
      },
    };
    const noticeId = `NOTICE-DISPOSAL-${herd.id}-${clock.yearIndex}-${clock.day}`;
    if (!next.notices.some((notice) => notice.id === noticeId)) {
      next = {
        ...next,
        notices: [
          ...next.notices,
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: 'DISPOSAL_COMPOUND',
            message: `${herd.id} dead stock undisposed ${stale.daysLate}d past the deadline`,
            enablingTool: 'husbandry_task action:dispose',
          },
        ],
      };
    }
  }
  return next;
}

/** Wool yield (lb) per shearing for one ewe. */
export { WOOL_LB_PER_SHEEP_SHEARING };

/** Heat-season months when an unshorn fleece costs condition. */
export const SHEAR_HEAT_RELIEF_MONTHS = [6, 7, 8];

/** Days after shearing that heat/fly tick relief applies (sheep only). */
export const SHEAR_RELIEF_DAYS = 120;

/** Share of the heat-intake loss a shorn fleece recovers. */
export { SHEAR_HEAT_RECOVERY_SHARE };

/**
 * Maximum nightly health penalty for a dairy herd fed an incomplete TMR.
 * Purpose: missing TMR lines must cut health as well as milk, so the ration
 * completeness authority is the single source for both legs. Owner: livestock
 * husbandry. Sync: scaled by (1 - completeness.outputMultiplier), so a
 * substitute-only ration (0.75) pays less than a forage-only ration (0.5).
 */
export const DAIRY_TMR_HEALTH_PENALTY_MAX = 3;

/**
 * True when a sheep herd was shorn within the relief window. Sheep-gated:
 * every other species returns false so non-sheep discipline math stays
 * byte-identical.
 */
export function shearReliefActive(
  herd: Pick<HerdState, 'speciesId' | 'care'>,
  clockOrdinal: number,
): boolean {
  if (herd.speciesId !== 'sheep') return false;
  const yearIndex = herd.care?.lastShearYearIndex;
  const day = herd.care?.lastShearDay;
  if (yearIndex === undefined || day === undefined) return false;
  const elapsed = clockOrdinal - (yearIndex * 365 + day);
  return elapsed >= 0 && elapsed <= SHEAR_RELIEF_DAYS;
}

/**
 * Wool yield from shearing a sheep flock. shearing before heat also cuts
 * flystrike habitat, credited as a health bonus in season.
 */
export function shearingYield(head: number): {
  readonly woolLb: number;
  readonly valueCentsAtPrice: (priceCentsPerLb: number) => number;
} {
  const woolLb = Math.max(0, Math.floor(head)) * WOOL_LB_PER_SHEEP_SHEARING;
  return {
    woolLb,
    valueCentsAtPrice: (priceCentsPerLb: number) =>
      Math.round(woolLb * priceCentsPerLb),
  };
}

export type PenConditionBand = 'clean' | 'wet' | 'muddy' | 'frozen';

export const PEN_CONDITION_GAIN_BANDS: Readonly<
  Record<PenConditionBand, { readonly minPct: number; readonly factor: number }>
> = {
  clean: { minPct: 80, factor: 1 },
  wet: { minPct: 60, factor: 0.95 },
  muddy: { minPct: 35, factor: 0.85 },
  frozen: { minPct: 0, factor: 0.75 },
};

type PenConditionHerd = Pick<HerdState, 'predation'> & {
  readonly speciesId?: string;
  readonly head?: number;
  readonly manureKg?: number;
};

/**
 * Persisted bedding condition for a pen. The predation seam owns the value
 * when a herd is enrolled in it; a feedlot pen otherwise derives condition
 * from the manure accumulated on the pen floor, so a mucked-out pen reads
 * clean and an unmanaged one degrades without opting into `manage_predation`.
 */
export function penBeddingConditionPct(herd: PenConditionHerd): number {
  const sealed = herd.predation?.beddingConditionPct;
  if (typeof sealed === 'number' && Number.isFinite(sealed)) {
    return Math.max(0, Math.min(100, sealed));
  }
  if (herd.speciesId === 'feedlot') {
    const head = herd.head ?? 0;
    const manureKg = herd.manureKg ?? 0;
    if (head > 0 && Number.isFinite(manureKg) && manureKg > 0) {
      const dailyKg =
        head *
        DAILY_MANURE_KG_PER_HEAD['feedlot'] *
        MANURE_CAPTURE_SHARE.confined;
      if (dailyKg > 0) {
        const manureDays = manureKg / dailyKg;
        // Mirrors the predation seam's 1.5-point nightly drift from the 90
        // clean baseline, floored at the same 40 muddy floor.
        return Math.max(40, Math.min(90, 90 - manureDays * 1.5));
      }
    }
  }
  return 90;
}

function penConditionPct(herd: PenConditionHerd): number {
  return penBeddingConditionPct(herd);
}

export function penConditionBand(
  herd: PenConditionHerd,
  tMinC?: number,
): PenConditionBand {
  const pct = penConditionPct(herd);
  if (Number.isFinite(tMinC) && (tMinC as number) < 0 && pct < 90) {
    return 'frozen';
  }
  if (pct >= PEN_CONDITION_GAIN_BANDS.clean.minPct) return 'clean';
  if (pct >= PEN_CONDITION_GAIN_BANDS.wet.minPct) return 'wet';
  return 'muddy';
}

export function penConditionGainFactor(
  herd: PenConditionHerd,
  tMinC?: number,
): number {
  const factor = PEN_CONDITION_GAIN_BANDS[penConditionBand(herd, tMinC)].factor;
  return Math.round(Math.max(0.5, Math.min(1, factor)) * 1000) / 1000;
}

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Reserves and mortality]]
export function stockWaterOutage(
  state: FarmState,
  herd: Pick<
    HerdState,
    'id' | 'waterReserveL' | 'waterQuality' | 'stockWaterClearDay' | 'paddockId'
  >,
  day: number,
): boolean {
  // An empty reserve is not an outage: the source is what failed. A working
  // source must always allow a refill from zero.
  const structure = state.structures.find((item) => item.id === 'water_system');
  const condition = structure?.condition ?? 100;
  const serviceFactor = Math.min(
    infrastructureKindFactor(state, 'pump'),
    infrastructureKindFactor(state, 'well'),
  );
  if (
    (structure !== undefined && condition <= STRUCTURE_FAILED_CONDITION_PCT) ||
    serviceFactor <= 0
  ) {
    return true;
  }
  const checks = waterOpsFor(state).troughChecks.filter(
    (entry) => entry.herdId === herd.id && entry.day <= day,
  );
  const latest = checks[checks.length - 1];
  const clearedToday =
    herd.stockWaterClearDay === day ||
    (latest?.clear === true && latest.day === day);
  const heated = stockWaterHeated(state, herd, day);
  return latest !== undefined && !latest.clear && !clearedToday && !heated;
}

export function stockWaterOutageRemedy(state: FarmState): string {
  const structure = state.structures.find((item) => item.id === 'water_system');
  if (
    structure !== undefined &&
    structure.condition <= STRUCTURE_FAILED_CONDITION_PCT
  ) {
    return 'repair_structure';
  }
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  if (
    assets.some(
      (asset) =>
        (asset.kind === 'pump' || asset.kind === 'well') &&
        asset.failed === true,
    )
  ) {
    return 'repair_infrastructure_asset';
  }
  return 'manage_water_ops';
}

/** Cap for per-herd ammonia (ppm); simple bounded barn-atmosphere readout. */
export const AMMONIA_PPM_CAP = 50;
/** Ammonia level (ppm) at which litter atmosphere costs health. */
export const AMMONIA_HEALTH_THRESHOLD_PPM = 25;
/** Nightly health penalty while ammonia sits above the threshold. */
export const AMMONIA_HEALTH_PENALTY = 0.5;
/** Nightly mortality-rate add-on while ammonia sits above the threshold. */
export const AMMONIA_MORTALITY_RATE = 0.0002;

/**
 * Per-herd ammonia from litter staleness, stocking density and paid
 * ventilation. Stale litter (bedding condition below 90) plus crowding
 * builds up to the cap; persisted `ventilationAirflowHours` relieve up to
 * 60%. Herds on the default litter/density read ~0 ppm, so unmanaged herds
 * keep the legacy dynamics exactly.
 */
export function ammoniaPpmForHerd(
  herd: Pick<
    HerdState,
    'speciesId' | 'head' | 'predation' | 'ventilationAirflowHours'
  > & {
    readonly manureKg?: number;
    readonly speciesDetail?: {
      readonly kind?: string;
      readonly litterConditionPct?: number;
    };
  },
): number {
  // Poultry litter is owned by the species-husbandry seam (`manage_litter`
  // writes `speciesDetail.litterConditionPct`, decayed each Night). Read that
  // seam first so a broiler/layer flock that never opts into `register_predation`
  // still vents stale-litter ammonia instead of always reading zero.
  const poultryLitter =
    herd.speciesDetail?.kind === 'poultry' &&
    typeof herd.speciesDetail.litterConditionPct === 'number' &&
    Number.isFinite(herd.speciesDetail.litterConditionPct)
      ? Math.max(0, Math.min(100, herd.speciesDetail.litterConditionPct))
      : undefined;
  const bedding = poultryLitter ?? penBeddingConditionPct(herd);
  const stale = Math.max(0, Math.min(1, (90 - bedding) / 90));
  const cap = herdHousingCapacityHead(herd);
  const density = cap > 0 ? Math.max(0, herd.head) / cap : 0;
  const crowding = Math.max(0, Math.min(1, density - 1));
  const airflow =
    Number.isFinite(herd.ventilationAirflowHours) &&
    (herd.ventilationAirflowHours as number) > 0
      ? (herd.ventilationAirflowHours as number)
      : 0;
  const relief = 1 - Math.min(0.6, (airflow / 16) * 0.6);
  return (
    Math.round(
      Math.min(AMMONIA_PPM_CAP, (stale * 30 + crowding * 20) * relief) * 10,
    ) / 10
  );
}

/** Wool fleece grade bands shared with the clip path. */
export type FleeceGrade = 'A' | 'B' | 'C';

/** Days since the last recorded shearing, or null when never shorn. */
export function daysSinceShearFor(
  herd: Pick<HerdState, 'care'>,
  clockOrdinal: number,
): number | null {
  const yearIndex = herd.care?.lastShearYearIndex;
  const day = herd.care?.lastShearDay;
  if (yearIndex === undefined || day === undefined) return null;
  const age = clockOrdinal - (yearIndex * 365 + day);
  return age >= 0 ? age : null;
}

/**
 * Fleece-condition seam: `min(health, fleece)` on the A/B/C ladder, so a sick or
 * matted flock cannot earn the full A clip price.
 */
export function fleeceConditionGrade(
  herd: Pick<HerdState, 'speciesId' | 'healthPct' | 'care'>,
  clockOrdinal: number,
  moistureTaint = false,
): FleeceGrade {
  const order: Readonly<Record<FleeceGrade, number>> = { A: 0, B: 1, C: 2 };
  const health = herd.healthPct ?? 100;
  const healthBand: FleeceGrade = health >= 85 ? 'A' : health >= 70 ? 'B' : 'C';
  const days = daysSinceShearFor(herd, clockOrdinal);
  const fleeceBand: FleeceGrade =
    days === null
      ? 'B'
      : days <= SHEAR_RELIEF_DAYS
        ? 'A'
        : days <= 365
          ? 'B'
          : 'C';
  const tainted: FleeceGrade =
    moistureTaint && fleeceBand === 'A'
      ? 'B'
      : moistureTaint && fleeceBand === 'B'
        ? 'C'
        : fleeceBand;
  return order[healthBand] >= order[tainted] ? healthBand : tainted;
}

/** Caller-supplied settlement facts for one annual wool clip. */
export interface WoolClipInput {
  /** Fleece grade stamped on the lot; callers grade from the pre-shear herd. */
  readonly grade: FleeceGrade;
  /**
   * Grade-adjusted cents per lb. The caller owns the price authority
   * (`WOOL_CENTS_PER_LB` times the grade multiplier), so this module never
   * hard-codes a second wool price.
   */
  readonly priceCentsPerLb: number;
}

/** Outcome of one `applyWoolClip` call: at most one new saleable wool lot. */
export interface WoolClipResult {
  readonly state: FarmState;
  readonly code:
    | 'OK'
    | 'ALREADY_SHEARED'
    | 'UNKNOWN_HERD'
    | 'WRONG_SPECIES'
    | 'EMPTY_HERD';
  /** Clip weight booked into the lot; 0 when no clip was taken. */
  readonly woolLb: number;
  readonly lotId?: string;
  readonly grade?: FleeceGrade;
  readonly valueCents?: number;
}

/** Ineligibility reason for taking a sheep flock's annual clip, or null. */
export type SheepShearGateCode =
  | 'UNKNOWN_HERD'
  | 'WRONG_SPECIES'
  | 'EMPTY_HERD'
  | 'ALREADY_SHEARED';

/**
 * Single annual-clip gate shared by `shear_wool` and `husbandry_task shear`:
 * checks herd presence, sheep species, live head and the once-per-year gate
 * (persisted year stamp or the `WOOL-<year>-<herd>` lot id).
 */
export function sheepShearGate(
  state: FarmState,
  herdId: string,
  clock: SimClock,
): SheepShearGateCode | null {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) return 'UNKNOWN_HERD';
  if (herd.speciesId !== 'sheep') return 'WRONG_SPECIES';
  if (herd.head <= 0) return 'EMPTY_HERD';
  if (herd.woolLastShearYearIndex === clock.yearIndex) {
    return 'ALREADY_SHEARED';
  }
  const lotId = `WOOL-${clock.yearIndex}-${herdId}`;
  if (state.inventory.some((lot) => lot.id === lotId)) {
    return 'ALREADY_SHEARED';
  }
  return null;
}

/**
 * Single authority for taking a sheep's annual wool clip: one `WOOL-<year>-<herd>`
 * lot per clip, guarded by `woolLastShearYearIndex` and the lot-id check so a
 * repeated shear or replay cannot mint a second lot.
 */
export function applyWoolClip(
  state: FarmState,
  herdId: string,
  clock: SimClock,
  clip: WoolClipInput,
): WoolClipResult {
  const gate = sheepShearGate(state, herdId, clock);
  if (gate !== null) {
    return { state, code: gate, woolLb: 0 };
  }
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  const herd = state.livestock[index];
  if (herd === undefined) {
    return { state, code: 'UNKNOWN_HERD', woolLb: 0 };
  }
  const lotId = `WOOL-${clock.yearIndex}-${herdId}`;
  const { woolLb } = shearingYield(herd.head);
  if (woolLb <= 0) {
    return { state, code: 'EMPTY_HERD', woolLb: 0 };
  }
  const grade = clip.grade;
  const valueCents = Math.round(woolLb * Math.max(0, clip.priceCentsPerLb));
  // The clip is the fleece the herd was carrying: its collectable wool units
  // are consumed by the lot rather than left for a second collectable mint.
  const byProduct = herd.productUnitsByProductId;
  const woolUnits =
    byProduct === undefined
      ? Math.max(0, Math.floor(herd.productUnits ?? 0))
      : Math.max(0, Math.floor(byProduct['wool'] ?? 0));
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    woolLastShearYearIndex: clock.yearIndex,
    ...(woolUnits <= 0
      ? {}
      : {
          productUnits: Math.max(0, (herd.productUnits ?? 0) - woolUnits),
          ...(byProduct === undefined
            ? {}
            : {
                productUnitsByProductId: {
                  ...byProduct,
                  wool: 0,
                },
              }),
        }),
  };
  return {
    state: {
      ...state,
      livestock,
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: 'wool',
          quantity: woolLb,
          unit: 'lb',
          valueCents,
          grade,
          origin: {
            herdId,
            day: clock.day,
            yearIndex: clock.yearIndex,
          },
        },
      ],
    },
    code: 'OK',
    woolLb,
    lotId,
    grade,
    valueCents,
  };
}

/** Lameness score ceiling (0 sound .. 3 severely lame). */
export const LAMENESS_SCORE_CAP = 3;
/** Lameness score at which a ewe reads as cull-lame. */
export const LAMENESS_CULL_SCORE = 2;
/** Nightly health penalty while a herd carries cull-level lameness. */
export const LAMENESS_HEALTH_PENALTY = 0.25;
/** Days a recorded programme lameness score stays authoritative. */
export const LAMENESS_SCORE_VALID_DAYS = 30;

/** Resolves an in-date programme lameness score, or null when stale/absent. */
function programmeLamenessScoreForHerd(
  herd: HerdState,
  clockOrdinal: number,
): number | null {
  if (
    herd.lamenessScore === undefined ||
    herd.lamenessScoreYearIndex === undefined ||
    herd.lamenessScoreDay === undefined
  ) {
    return null;
  }
  const scoredOrdinal =
    herd.lamenessScoreYearIndex * 365 + herd.lamenessScoreDay;
  if (clockOrdinal - scoredOrdinal > LAMENESS_SCORE_VALID_DAYS) return null;
  return Math.max(
    0,
    Math.min(LAMENESS_SCORE_CAP, Math.round(herd.lamenessScore)),
  );
}

/**
 * Bounded per-herd lameness score from hoof-check/footbath age, wet weather,
 * stocking density, barn bedding hygiene and health. Ruminant-only (other
 * species read 0 and keep legacy dynamics); one point each for a stale
 * footbath in the wet, crowding past the housing cap, poor bedding hygiene
 * and poor health or active disease. Clamped to 0..3. `includeFootbath: false`
 * drops the wet-footbath point for managed herds whose rotation penalty is
 * already applied by `programmePenalties`.
 */
export function lamenessScoreForHerd(
  herd: HerdState,
  clockOrdinal: number,
  input: {
    readonly wet?: boolean;
    readonly densityRatio?: number;
    readonly includeFootbath?: boolean;
  } = {},
): number {
  if (!ruminantSpecies(herd.speciesId)) return 0;
  const diagnosed = programmeLamenessScoreForHerd(herd, clockOrdinal);
  if (diagnosed !== null) return diagnosed;
  const cap = herdHousingCapacityHead(herd);
  const density =
    input.densityRatio !== undefined && Number.isFinite(input.densityRatio)
      ? (input.densityRatio as number)
      : cap > 0
        ? Math.max(0, herd.head) / cap
        : 0;
  const lastFootbath = footbathOrdinalFor(herd);
  const stale =
    lastFootbath === null ||
    clockOrdinal - lastFootbath > FOOTBATH_INTERVAL_DAYS;
  let score = 0;
  if (input.includeFootbath !== false && stale && input.wet === true) {
    score += 1;
  }
  if (density > 1) score += 1;
  if ((herd.healthPct ?? 100) < 75 || herd.disease !== undefined) score += 1;
  const bedding = herd.predation?.beddingConditionPct ?? 90;
  if (bedding < 60) score += 1;
  return Math.max(0, Math.min(LAMENESS_SCORE_CAP, score));
}

/**
 * State-derived graded lameness for one persisted herd: the same wet-weather,
 * housing-density and hoof-care inputs the observation publishes. Sale,
 * cull, auction and processing outlets read this so a cull-lame ewe classes
 * and grades as `lame_ewe` instead of prime.
 */
export function herdLamenessScoreForState(
  state: FarmState,
  herd: HerdState,
): number {
  const weather = weatherForStateRead({
    seed: state.runConfig?.weatherSeed ?? 'farmbench',
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    events: state.events,
    tick: state.clock.ticks,
  });
  const capacityHead = herdHousingCapacityHead(herd, state.housings);
  return lamenessScoreForHerd(
    herd,
    state.clock.yearIndex * 365 + state.clock.day,
    {
      wet: weather !== undefined && weather.precipMm > 3,
      densityRatio:
        capacityHead !== undefined && capacityHead > 0
          ? herd.head / capacityHead
          : 0,
    },
  );
}

/**
 * Daily weather-driven husbandry pressure for a herd: the programme and
 * lameness channels that the Night tick drains. Used by the observation to
 * publish a counterfactual cost estimate without running the full tick.
 */
export function husbandryPressureFor(
  herd: HerdState,
  input: {
    readonly yearIndex: number;
    readonly clockOrdinal: number;
    readonly tMaxC: number;
    readonly precipMm: number;
  },
): { readonly healthPenaltyPerDay: number; readonly mortalityRate: number } {
  const programme = herd.parasiteProgramme;
  const parasiteProgrammeActive =
    programme !== undefined &&
    (programme.lastFecYearIndex !== undefined ||
      programme.fecEpg !== undefined ||
      programme.drenchPlanId !== undefined ||
      programme.housingCheckYearIndex !== undefined ||
      programme.housingCheckDay !== undefined);
  const penalties = programmePenalties({
    activeProgramme: programme === undefined ? true : parasiteProgrammeActive,
    speciesId: herd.speciesId,
    lastFecOrdinal:
      programme?.lastFecYearIndex !== undefined &&
      programme.lastFecDay !== undefined
        ? clockOrdinalOf(programme.lastFecYearIndex, programme.lastFecDay)
        : null,
    fecEpg: programme?.fecEpg ?? null,
    lastDrenchProduct: programme?.drenchPlanId ?? null,
    flyWindowId: programme?.flyControlWindowId ?? null,
    currentFlyWindowId: flyWindowId(input.yearIndex, input.tMaxC),
    flyControlDay: programme?.flyControlDay,
    currentDay: input.clockOrdinal,
    footbathRotationId: programme?.footbathRotationId ?? null,
    lastFootbathOrdinal: footbathOrdinalFor(herd),
    housingCheckOrdinal:
      programme?.housingCheckYearIndex !== undefined &&
      programme.housingCheckDay !== undefined
        ? clockOrdinalOf(
            programme.housingCheckYearIndex,
            programme.housingCheckDay,
          )
        : null,
    clockOrdinal: input.clockOrdinal,
    wetMonth: input.precipMm > 3,
    flySeason: isFlySeason(input.tMaxC),
    shornSheep: shearReliefActive(herd, input.clockOrdinal),
  });
  let healthPenaltyPerDay = penalties.healthPenaltyPerDay;
  if (ruminantSpecies(herd.speciesId)) {
    const housingCap = herdHousingCapacityHead(herd);
    const lameness = lamenessScoreForHerd(herd, input.clockOrdinal, {
      wet: input.precipMm > 3,
      densityRatio: housingCap > 0 ? herd.head / housingCap : 0,
      includeFootbath: programme === undefined,
    });
    if (lameness >= LAMENESS_CULL_SCORE) {
      healthPenaltyPerDay += LAMENESS_HEALTH_PENALTY;
    }
  }
  return { healthPenaltyPerDay, mortalityRate: penalties.mortalityRate };
}

/** Published fee (cents) for one paid pen-remediation round. */
export const PEN_REMEDIATION_FEE_CENTS = 3_500;
/** Bedding condition restored by one pen-remediation round. */
export const PEN_REMEDIATION_BEDDING_PCT = 95;

/**
 * Bounded paid pen-remediation action: stamps the clean task and restores bedding
 * condition to 95, cutting density-stress legs. Mortality, disease and movement
 * history stay; the tool layer posts the fee, this helper never touches cash.
 */
export function applyPenRemediation(
  state: FarmState,
  herdId: string,
  clock: SimClock,
): FarmState {
  const index = state.livestock.findIndex(
    (candidate) => candidate.id === herdId,
  );
  if (index < 0) return state;
  const stamped = recordCareTask(state, herdId, 'clean', clock);
  const herd = stamped.livestock[index];
  if (herd === undefined || herd.predation === undefined) return stamped;
  const livestock = [...stamped.livestock];
  livestock[index] = {
    ...herd,
    predation: {
      ...herd.predation,
      beddingConditionPct: Math.max(
        0,
        Math.min(100, PEN_REMEDIATION_BEDDING_PCT),
      ),
    },
  };
  return { ...stamped, livestock };
}
