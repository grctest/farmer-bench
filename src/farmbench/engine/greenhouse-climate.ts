/**
 * Greenhouse climate control and under-cover IPM.
 *
 * A field-local seam on protected structures. Fields without the seam keep
 * the existing flat frost buffer and nightly energy posting unchanged.
 */
import labourCatalog from '../catalog/data/labour/labour.json' with {
  type: 'json',
};
import { uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import {
  BENEFICIAL_PROFILES,
  type BeneficialId,
  beneficialTargetsCrop,
  MAX_BENEFICIAL_RELEASES_PER_FIELD,
} from './beneficials.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, payOrAccrue, postLedgerEntry } from './ledger.ts';
import { powerAvailable, powerRecoveryToolForState } from './power-system.ts';
import {
  frostBufferC,
  protectedCoverAcres,
  protectedStructureConditionFactor,
  protectedStructureNightlyEnergyCents,
  syncProtectedStructureConditions,
} from './protected-cultivation.ts';
import type { FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';
import {
  type DailyWeather,
  dailyWeather,
  weatherForStateRead,
} from './weather.ts';

// @lat: [[crops#Crops and soil#Greenhouse climate and IPM]]
/** Nightly energy cost by climate mode. */
export const CLIMATE_ENERGY_CENTS = {
  vent: 400,
  heat: 2_400,
  closed: 800,
} as const;

/** Humidity above this raises under-cover disease pressure. */
export const MOLD_HUMIDITY_THRESHOLD = 78;
export const MAX_STICKY_COUNT = 40;
export const GREENHOUSE_SCOUT_COST_CENTS = 1_000;
export const DEGREE_HOUR_PRESSURE_SCALE = 600;
/** Achievable degree-hour span for sticky-card pressure (inside − 10 ≤ 30). */
export const STICKY_DEGREE_HOUR_SCALE = 30;
/** Sticky-card count at which an IPM beneficial-release alert is raised. */
export const STICKY_PEST_ALERT_THRESHOLD = 20;
/** Chance per seam-night that a controller component fails (seeded, rare). */
export const GREENHOUSE_FAULT_CHANCE_PER_NIGHT = 0.004;
/** Absolute-day window a controller fault stays active before self-clearing. */
export const GREENHOUSE_FAULT_DURATION_DAYS = 7;
/** Engine-quoted parts and labour price for one controller service. */
export const GREENHOUSE_SERVICE_COST_CENTS = 2_500;
/** Notice code when a Night's greenhouse energy bill cannot be paid from cash. */
export const GREENHOUSE_ENERGY_UNPAID_CODE = 'GREENHOUSE_ENERGY_UNPAID';
/** Notice code emitted when the shared power budget cannot run a climate loop. */
export const GREENHOUSE_POWER_UNAVAILABLE_CODE = 'GREENHOUSE_POWER_UNAVAILABLE';
/** Notice code when a sticky-card scout cannot be paid from cash. */
export const GREENHOUSE_SCOUT_UNPAID_CODE = 'GREENHOUSE_SCOUT_UNPAID';
/** Notice code when a failed protected structure stops its climate loop. */
export const PROTECTED_STRUCTURE_FAILED_CODE = 'PROTECTED_STRUCTURE_FAILED';
/** Days a greenhouse biological-control release remains active. */
export const GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS = 28;
/** Owner hours one paid under-cover scouting visit consumes. */
export const GREENHOUSE_SCOUT_OWNER_HOURS = 1;
/** Owner hours one under-cover biological-control release consumes. */
export const GREENHOUSE_BENEFICIAL_RELEASE_OWNER_HOURS = 0.5;
/** Failure code when the owner daily hour ceiling cannot fund the action. */
export const GREENHOUSE_OWNER_HOURS_EXHAUSTED = 'INSUFFICIENT_LABOR';

/**
 * Bounded residual debit when a controller fault self-clears unrepaired, keeping
 * waiting strictly worse than servicing; below the service quote and cash-covered only.
 */
export const GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS = 1_500;

/** Observable code for an unrepaired fault expiry. */
export const GREENHOUSE_FAULT_CLEARED_UNREPAIRED_CODE =
  'GREENHOUSE_FAULT_CLEARED_UNREPAIRED';

/** Result of a greenhouse action. */
export type GreenhouseResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | {
      readonly ok: false;
      readonly state: FarmState;
      readonly code: string;
      readonly enablingTool?: string;
      readonly reason?: string;
    };

/** True when a field carries an active climate seam. */
export function greenhouseFor(state: FarmState, fieldId: string) {
  return state.fields.find((item) => item.id === fieldId)?.greenhouseClimate;
}

/** Published humidity setpoint; absent on older seams keeps the 70% default. */
function climateTargetHumidity(state: FarmState, fieldId: string): number {
  return greenhouseFor(state, fieldId)?.targetHumidityPct ?? 70;
}

/** Absolute day ordinal used for cooldowns, faults and service idempotency. */
function climateOrdinal(state: FarmState): number {
  return state.clock.yearIndex * 365 + state.clock.day;
}

/** True when a controller fault is still active on this day. */ function activeFault(
  climate: NonNullable<ReturnType<typeof greenhouseFor>>,
  ordinal: number,
):
  | NonNullable<NonNullable<ReturnType<typeof greenhouseFor>>['fault']>
  | undefined {
  const fault = climate.fault;
  return fault !== undefined && ordinal <= fault.untilDay ? fault : undefined;
}

/**
 * Effective frost buffer over the covered share. Purpose: a heater fault on a
 * non-vented cover leaves the crop exposed to outside frost, so the published
 * frost floor must drop to zero while the fault is active. Owner: engine
 * greenhouse climate. Sync: reads `frostBufferC` and the persisted fault.
 */
export function greenhouseFrostBufferC(
  field: FieldState,
  ordinal: number,
): number {
  const base = frostBufferC(field);
  const climate = field.greenhouseClimate;
  if (climate === undefined || base <= 0) return base;
  const fault = climate.fault;
  if (fault === undefined || fault.kind !== 'heater') return base;
  if (ordinal > fault.untilDay) return base;
  if (climate.mode === 'vent') return base;
  return 0;
}

/** Patches one field's climate seam. */ function withClimate(
  state: FarmState,
  fieldId: string,
  climate: NonNullable<ReturnType<typeof greenhouseFor>>,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId ? { ...field, greenhouseClimate: climate } : field,
    ),
  };
}

/** Enables climate control on a protected field. */
export function enableGreenhouseClimate(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): GreenhouseResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  if (field.protectedStructure === undefined) {
    return {
      ok: false,
      state,
      code: 'ENABLING_TOOL_REQUIRED',
      enablingTool: 'build_protected_structure',
      reason: 'greenhouse climate control requires a protected structure',
    };
  }
  if (field.greenhouseClimate !== undefined) {
    return { ok: false, state, code: 'ALREADY_CONTAINED' };
  }
  return {
    ok: true,
    state: withClimate(state, fieldId, {
      mode: 'closed',
      setpointC: 18,
      humidityPct: 70,
      targetHumidityPct: 70,
      degreeHours: 0,
      stickyCount: 0,
      lastScoutYearIndex: clock.yearIndex,
      lastScoutDay: clock.day - 3,
      beneficialReleases: 0,
      beneficialReleaseRecords: [],
    }),
    data: { id: fieldId, costCents: 0 },
  };
}

/**
 * Stops the climate loop on one field while keeping the purchased cover
 * installed for a later enable. Matched by field id; a field without either
 * seam is untouched.
 */
export function disableGreenhouseClimate(
  state: FarmState,
  fieldId: string,
): GreenhouseResult {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) return { ok: false, state, code: 'UNKNOWN_FIELD' };
  const installed = (state.extendedSystems?.protectedStructures ?? []).find(
    (structure) => structure.fieldId === fieldId,
  );
  if (installed === undefined && field.greenhouseClimate === undefined) {
    return { ok: false, state, code: 'NOT_FOUND' };
  }
  // Disabling stops the climate loop; it does not demolish the purchased
  // cover. The structure stays installed (and NAV-bearing) for a later enable.
  const fields = state.fields.map((candidate) => {
    if (candidate.id !== fieldId) return candidate;
    const { greenhouseClimate: _climate, ...rest } = candidate;
    void _climate;
    return rest;
  });
  return {
    ok: true,
    state: { ...state, fields },
    data: {
      id: fieldId,
      costCents: 0,
    },
  };
}

/** Sets vent/heat/closed mode and temperature setpoint. */
export function setGreenhouseClimate(
  state: FarmState,
  fieldId: string,
  mode: 'vent' | 'heat' | 'closed',
  setpointC: number,
  targetHumidityPct = climateTargetHumidity(state, fieldId),
): GreenhouseResult {
  const climate = greenhouseFor(state, fieldId);
  if (climate === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (mode !== 'vent' && mode !== 'heat' && mode !== 'closed') {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const fault = activeFault(climate, climateOrdinal(state));
  const faultedMode =
    fault?.kind === 'heater'
      ? 'heat'
      : fault?.kind === 'vent'
        ? 'vent'
        : undefined;
  if (
    fault !== undefined &&
    (fault.kind === 'sensor' || faultedMode === mode)
  ) {
    return { ok: false, state, code: 'CONTROLLER_FAULT' };
  }
  if (!Number.isFinite(setpointC) || setpointC < 2 || setpointC > 40) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (
    !Number.isFinite(targetHumidityPct) ||
    targetHumidityPct < 30 ||
    targetHumidityPct > 95
  ) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  return {
    ok: true,
    state: withClimate(state, fieldId, {
      ...climate,
      mode,
      setpointC,
      targetHumidityPct,
    }),
    data: { id: fieldId, costCents: 0 },
  };
}

/** Humidity-driven under-cover disease pressure multiplier (>=1). */
export function greenhouseDiseaseFactor(climate: {
  humidityPct: number;
  beneficialReleases?: number | undefined;
}): number {
  if (climate.humidityPct <= MOLD_HUMIDITY_THRESHOLD) return 1;
  const biological = Math.min(0.5, (climate.beneficialReleases ?? 0) * 0.15);
  return Math.max(
    1,
    1 +
      Math.min(1, (climate.humidityPct - MOLD_HUMIDITY_THRESHOLD) / 20) -
      biological,
  );
}

/**
 * Disease pressure from the humidity actually inside the cover blended with
 * the day's live outside RH. The bare stored-humidity helper remains the
 * published curve; this seam adds the weather input without mutating state.
 */
export function greenhouseDiseaseFactorForDay(
  seed: string,
  day: number,
  climate: {
    readonly humidityPct: number;
    readonly mode: 'vent' | 'heat' | 'closed';
    readonly beneficialReleases?: number | undefined;
  },
  weather: DailyWeather = dailyWeather(seed, day),
): number {
  const exchange = climate.mode === 'vent' ? 0.35 : 0.12;
  const effectiveHumidityPct =
    climate.humidityPct +
    ((weather.relativeHumidityPct ?? 65) - climate.humidityPct) * exchange;
  return greenhouseDiseaseFactor({
    humidityPct: effectiveHumidityPct,
    ...(climate.beneficialReleases === undefined
      ? {}
      : { beneficialReleases: climate.beneficialReleases }),
  });
}

/**
 * Settlement-time disease pressure for a protected field, carrying the nightly
 * weather blend and warm degree-hours into crop quality; the cold-night term is
 * bounded, heat-mode only, and capped by `DEGREE_HOUR_PRESSURE_SCALE`.
 */
export function greenhouseSettlementDiseaseFactor(
  seed: string,
  day: number,
  climate: {
    readonly humidityPct: number;
    readonly mode: 'vent' | 'heat' | 'closed';
    readonly setpointC: number;
    readonly degreeHours: number;
    readonly beneficialReleases?: number | undefined;
  },
  weather: DailyWeather = dailyWeather(seed, day),
): number {
  const humidityFactor = greenhouseDiseaseFactorForDay(
    seed,
    day,
    climate,
    weather,
  );
  const outside = (weather.tMinC + weather.tMaxC) / 2;
  const heatingLoad =
    climate.mode === 'heat' ? Math.max(0, climate.setpointC - outside) / 10 : 0;
  const degreePressure = Math.min(
    1,
    Math.max(0, climate.degreeHours) / DEGREE_HOUR_PRESSURE_SCALE,
  );
  return Math.max(
    1,
    humidityFactor + Math.min(1, heatingLoad) * degreePressure * 0.25,
  );
}

/** Weather-driven greenhouse energy multiplier for one night (heating demand). */
export function greenhouseEnergyFactorForDay(
  seed: string,
  day: number,
  climate: {
    readonly mode: 'vent' | 'heat' | 'closed';
    readonly setpointC: number;
  },
  weather: DailyWeather = dailyWeather(seed, day),
): number {
  const outside = (weather.tMinC + weather.tMaxC) / 2;
  const heatingDemand =
    climate.mode === 'heat' ? Math.max(0, climate.setpointC - outside) / 10 : 0;
  const ventDemand =
    climate.mode === 'vent' ? Math.max(0, outside - climate.setpointC) / 20 : 0;
  return 1 + Math.min(1, heatingDemand + ventDemand);
}

/** Expected nightly bill for a mode under the day's weather. */
export function greenhouseEnergyRateForDay(
  seed: string,
  day: number,
  climate: {
    readonly mode: 'vent' | 'heat' | 'closed';
    readonly setpointC: number;
  },
  weather: DailyWeather = dailyWeather(seed, day),
): number {
  return Math.round(
    CLIMATE_ENERGY_CENTS[climate.mode] *
      greenhouseEnergyFactorForDay(seed, day, climate, weather),
  );
}

/** Night pass: integrate outside weather, charge energy, drift humidity. */
function chargeGreenhouseEnergy(
  state: FarmState,
  clock: SimClock,
  description: string,
  energyCents: number,
  enterpriseId?: string,
): FarmState {
  if (!Number.isFinite(energyCents) || energyCents <= 0) return state;
  if (state.finance.cashCents < energyCents) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    description,
    [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: energyCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: energyCents },
    ],
    undefined,
    undefined,
    enterpriseId,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Pays one Night energy bill from cash, carrying any shortfall to accounts
 * payable. Purpose: a cashless farm accrues the bill instead of skipping it;
 * `paid` stays false when the requested service could not be funded, so the
 * controller falls back to closed and books a closed-mode night rather than
 * buying free heat.
 */
function chargeGreenhouseEnergyOrNotice(
  state: FarmState,
  clock: SimClock,
  description: string,
  energyCents: number,
  subjectId: string,
  unpaidHint = 'free cash or switch to a cheaper mode',
  enterpriseId?: string,
): { readonly state: FarmState; readonly paid: boolean } {
  if (
    Number.isFinite(energyCents) &&
    energyCents > 0 &&
    state.finance.cashCents < energyCents
  ) {
    const shortfallCents = energyCents - Math.max(0, state.finance.cashCents);
    const ledger = payOrAccrue(
      state.ledger,
      clock,
      description,
      'utilities',
      energyCents,
      enterpriseId === undefined ? undefined : { enterpriseId },
    );
    const id = uniqueNoticeId(
      `NOTICE-${GREENHOUSE_ENERGY_UNPAID_CODE}-${clock.yearIndex}-${clock.day}-${subjectId}`,
      state.notices,
    );
    return {
      paid: false,
      state: {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
        notices: [
          ...state.notices,
          {
            id,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: GREENHOUSE_ENERGY_UNPAID_CODE,
            message: `Greenhouse energy on ${subjectId} billed ${energyCents} cents (cash ${state.finance.cashCents}); ${shortfallCents} cents accrued to accounts_payable; ${unpaidHint}`,
            enablingTool: 'manage_greenhouse action=status',
          },
        ],
      },
    };
  }
  return {
    paid: true,
    state: chargeGreenhouseEnergy(
      state,
      clock,
      description,
      energyCents,
      enterpriseId,
    ),
  };
}

/**
 * Emits one priced notice when the shared power budget cannot run a protected
 * climate loop. Purpose: a grid outage or undersized generator must not let a
 * greenhouse consume free climate control; the recovery tool is named.
 */
function appendGreenhousePowerNotice(
  state: FarmState,
  clock: SimClock,
  subjectId: string,
  wouldBeCents: number,
): FarmState {
  const id = uniqueNoticeId(
    `NOTICE-${GREENHOUSE_POWER_UNAVAILABLE_CODE}-${clock.yearIndex}-${clock.day}-${clock.phase}-${subjectId}`,
    state.notices,
  );
  if (state.notices.some((notice) => notice.id === id)) return state;
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: GREENHOUSE_POWER_UNAVAILABLE_CODE,
        message: `Protected climate on ${subjectId} held closed: shared power budget unavailable (${wouldBeCents} cents of climate energy deferred); restore backup power or reduce load`,
        enablingTool: powerRecoveryToolForState(state),
      },
    ],
  };
}

/** Posts the bounded residual debit for a fault that expired unrepaired. */
function postGreenhouseFaultResidual(
  state: FarmState,
  clock: SimClock,
  fieldId: string,
): FarmState {
  const withNotice: FarmState = {
    ...state,
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-${GREENHOUSE_FAULT_CLEARED_UNREPAIRED_CODE}-${clock.yearIndex}-${clock.day}-${fieldId}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: GREENHOUSE_FAULT_CLEARED_UNREPAIRED_CODE,
        message: `Controller fault on ${fieldId} cleared unrepaired; residual wear booked; service promptly next time with manage_greenhouse action=service`,
        enablingTool: 'manage_greenhouse action=service',
      },
    ],
  };
  if (
    !Number.isSafeInteger(GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS) ||
    GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS <= 0 ||
    withNotice.finance.cashCents < GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS
  ) {
    return withNotice;
  }
  const ledger = postLedgerEntry(
    withNotice.ledger,
    clock,
    `Greenhouse fault residual wear: ${fieldId}`,
    [
      {
        accountId: 'repairs',
        direction: 'debit',
        amountCents: GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS,
      },
    ],
  );
  return {
    ...withNotice,
    ledger,
    finance: {
      ...withNotice.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Appends one failed-structure notice per field and Night. */
function appendProtectedFailureNotice(
  state: FarmState,
  clock: SimClock,
  fieldId: string,
): FarmState {
  const id = `NOTICE-${PROTECTED_STRUCTURE_FAILED_CODE}-${clock.yearIndex}-${clock.day}-${fieldId}`;
  if (state.notices.some((notice) => notice.id === id)) return state;
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(id, state.notices),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: PROTECTED_STRUCTURE_FAILED_CODE,
        message: `Protected structure on ${fieldId} has failed; climate loop stopped until repair_structure restores it`,
        enablingTool: 'repair_structure',
      },
    ],
  };
}

export function advanceGreenhouseNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  let next = syncProtectedStructureConditions(state);
  const ordinal = clock.yearIndex * 365 + clock.day;
  const climateFieldIds = new Set<string>();
  for (const field of next.fields) {
    const climate = field.greenhouseClimate;
    if (climate === undefined) continue;
    climateFieldIds.add(field.id);
    if (protectedStructureConditionFactor(field) <= 0) {
      next = appendProtectedFailureNotice(next, clock, field.id);
      continue;
    }
    const beneficialReleaseRecords = activeGreenhouseBeneficialReleases(
      climate,
      clock,
    );
    let fault = climate.fault;
    let autoCleared = false;
    if (fault !== undefined && ordinal > fault.untilDay) {
      fault = undefined;
      autoCleared = true;
    }
    if (fault === undefined) {
      const roll = uniform(
        seed,
        'machinery.breakdown',
        clock.day,
        `greenhouse-fault:${field.id}`,
        0,
      );
      if (roll < GREENHOUSE_FAULT_CHANCE_PER_NIGHT) {
        const kindRoll = uniform(
          seed,
          'machinery.breakdown',
          clock.day,
          `greenhouse-fault-kind:${field.id}`,
          0,
        );
        const kind =
          kindRoll < 1 / 3 ? 'heater' : kindRoll < 2 / 3 ? 'vent' : 'sensor';
        fault = { kind, untilDay: ordinal + GREENHOUSE_FAULT_DURATION_DAYS };
      }
    }
    const faulted = fault !== undefined;
    const weather =
      weatherForStateRead({
        seed,
        climate: state.climate,
        yearIndex: clock.yearIndex,
        day: clock.day,
      }) ?? dailyWeather(seed, clock.day);
    const outside = (weather.tMinC + weather.tMaxC) / 2;
    const requestedMode = climate.mode;
    // Climate mode rates price one covered acre, so a larger block bills in
    // proportion to its covered footprint.
    const coveredAcresFactor = Math.max(1, protectedCoverAcres(field));
    const requestedEnergyCents =
      greenhouseEnergyRateForDay(seed, clock.day, climate, weather) *
      coveredAcresFactor;
    const facilityPowered = powerAvailable(next);
    const affordable =
      facilityPowered && next.finance.cashCents >= requestedEnergyCents;
    const billedEnergyCents = affordable
      ? requestedEnergyCents
      : greenhouseEnergyRateForDay(
          seed,
          clock.day,
          { ...climate, mode: 'closed' },
          weather,
        ) * coveredAcresFactor;
    let energy: { readonly state: FarmState; readonly paid: boolean };
    if (!facilityPowered) {
      next = appendGreenhousePowerNotice(
        next,
        clock,
        field.id,
        requestedEnergyCents,
      );
      energy = { state: next, paid: false };
    } else {
      energy = chargeGreenhouseEnergyOrNotice(
        next,
        clock,
        `Greenhouse energy: ${field.id}`,
        billedEnergyCents,
        field.id,
        affordable
          ? 'free cash or switch to a cheaper mode'
          : 'controller fell back to closed mode',
        `greenhouse:${field.id}`,
      );
      next = energy.state;
    }
    // An unpaid bill must not buy free heat or venting: fall back to the
    // cheapest safe mode and book the night from that fallback.
    const effectiveMode =
      energy.paid && affordable && facilityPowered ? requestedMode : 'closed';
    const inside = faulted
      ? outside + 3
      : effectiveMode === 'heat'
        ? Math.max(outside, climate.setpointC)
        : effectiveMode === 'vent'
          ? Math.min(outside, climate.setpointC)
          : outside + 3;
    const outsideHumidityPct = weather.relativeHumidityPct ?? 65;
    const targetHumidityPct = climate.targetHumidityPct ?? 70;
    const outsideExchange = effectiveMode === 'vent' ? 0.35 : 0.12;
    const humidity = Math.max(
      30,
      Math.min(
        98,
        climate.humidityPct +
          (targetHumidityPct - climate.humidityPct) * 0.25 +
          (outsideHumidityPct - climate.humidityPct) * outsideExchange +
          (faulted ? 6 : 0),
      ),
    );
    const { fault: _expiredFault, ...withoutFault } = climate;
    void _expiredFault;
    next = withClimate(next, field.id, {
      ...withoutFault,
      mode: effectiveMode,
      ...(fault === undefined ? {} : { fault }),
      humidityPct: humidity,
      // Degree-hours are a per-night heat integral: the day boundary resets
      // them so heat-carry pressure tracks tonight, not the whole season.
      degreeHours:
        energy.paid && affordable && facilityPowered
          ? Math.max(0, inside - 10)
          : 0,
      beneficialReleases: beneficialReleaseRecords.length,
      beneficialReleaseRecords,
    });
    if (autoCleared) {
      next = postGreenhouseFaultResidual(next, clock, field.id);
    }
  }
  const aggregatedEnergyPostedThisNight = state.ledger.postings.some(
    (posting) =>
      posting.day === clock.day &&
      posting.phase === clock.phase &&
      posting.memo === 'Protected-structure energy',
  );
  if (!aggregatedEnergyPostedThisNight) {
    for (const structure of next.extendedSystems?.protectedStructures ?? []) {
      if (climateFieldIds.has(structure.fieldId)) continue;
      const field = next.fields.find(
        (candidate) => candidate.id === structure.fieldId,
      );
      if (
        field !== undefined &&
        protectedStructureConditionFactor(field) <= 0
      ) {
        continue;
      }
      if (!powerAvailable(next)) {
        next = appendGreenhousePowerNotice(
          next,
          clock,
          structure.id,
          protectedStructureNightlyEnergyCents(structure),
        );
        continue;
      }
      next = chargeGreenhouseEnergyOrNotice(
        next,
        clock,
        `Protected-structure energy: ${structure.id}`,
        protectedStructureNightlyEnergyCents(structure),
        structure.id,
        'free cash or switch to a cheaper mode',
        `greenhouse:${structure.fieldId}`,
      ).state;
    }
  }
  return next;
}

/** Returns greenhouse releases still active on the supplied simulation day. */
export function activeGreenhouseBeneficialReleases(
  climate: NonNullable<FarmState['fields'][number]['greenhouseClimate']>,
  clock: SimClock,
): readonly {
  readonly releasedOrdinal: number;
  readonly expiresOrdinal: number;
}[] {
  const ordinal = clock.yearIndex * 365 + clock.day;
  const records =
    climate.beneficialReleaseRecords ??
    Array.from(
      {
        length: Math.min(
          MAX_BENEFICIAL_RELEASES_PER_FIELD,
          climate.beneficialReleases,
        ),
      },
      () => ({
        releasedOrdinal: ordinal,
        expiresOrdinal: ordinal + GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS,
      }),
    );
  return records.filter((record) => {
    const releasedYearIndex = Math.floor((record.releasedOrdinal - 1) / 365);
    return (
      releasedYearIndex === clock.yearIndex &&
      record.releasedOrdinal <= ordinal &&
      record.expiresOrdinal >= ordinal
    );
  });
}

/** Counts releases that still contribute to greenhouse biological control. */
export function activeGreenhouseBeneficialReleaseCount(
  climate: NonNullable<FarmState['fields'][number]['greenhouseClimate']>,
  clock: SimClock,
): number {
  return activeGreenhouseBeneficialReleases(climate, clock).length;
}

/**
 * Charges owner hours for one under-cover IPM action. Purpose: scouting and
 * biological releases are real work and must compete for the owner's day, not
 * run free. Owner: engine greenhouse climate. Sync: reads and writes the same
 * `wellbeing.workedHoursToday` seam the labour Night pass clears.
 */
function chargeGreenhouseOwnerHours(
  state: FarmState,
  hours: number,
): {
  readonly state: FarmState;
  readonly ok: boolean;
  readonly hours: number;
  readonly availableHours: number;
} {
  const ceiling = labourCatalog.owner_operator.max_hours_per_day;
  const wellbeing = state.extendedSystems?.wellbeing;
  const worked = wellbeing?.workedHoursToday ?? 0;
  const availableHours = Math.max(0, ceiling - worked);
  if (hours > availableHours) {
    return { state, ok: false, hours, availableHours };
  }
  if (wellbeing === undefined) {
    return { state, ok: true, hours, availableHours };
  }
  return {
    ok: true,
    hours,
    availableHours,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: { ...wellbeing, workedHoursToday: worked + hours },
      },
    },
  };
}

/** Paid sticky-card scouting: noisy counts, never hidden pressure. */
export function scoutGreenhouse(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  seed: string,
): GreenhouseResult {
  const climate = greenhouseFor(state, fieldId);
  if (climate === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  const sinceScout =
    clock.yearIndex * 365 +
    clock.day -
    ((climate.lastScoutYearIndex ?? 0) * 365 + climate.lastScoutDay);
  if (sinceScout < 3) {
    return {
      ok: false,
      state,
      code: 'ENABLING_TOOL_REQUIRED',
      enablingTool: 'advance_one_day',
      reason: `sticky-card scouting cooldown: ${3 - sinceScout} more day(s) before the next scout`,
    };
  }
  const noise = uniform(seed, 'imagery', clock.day, `sticky:${fieldId}`, 0);
  // Sticky-card pressure reads both the night's heat integral and the stored
  // humidity disease curve, so a humid, mold-prone cover produces more pests
  // than a clean ventilated one on the same random draw.
  const heatPressure = climate.degreeHours / STICKY_DEGREE_HOUR_SCALE;
  const humidityPressure =
    greenhouseDiseaseFactor({
      humidityPct: climate.humidityPct,
      ...(climate.beneficialReleases === undefined
        ? {}
        : { beneficialReleases: climate.beneficialReleases }),
    }) - 1;
  const pressure = Math.max(
    0,
    Math.min(1, Math.max(heatPressure, humidityPressure)),
  );
  const count = Math.min(
    MAX_STICKY_COUNT,
    Math.floor(noise * MAX_STICKY_COUNT * (0.25 + 0.75 * pressure)),
  );
  if (state.finance.cashCents < GREENHOUSE_SCOUT_COST_CENTS) {
    const id = uniqueNoticeId(
      `NOTICE-${GREENHOUSE_SCOUT_UNPAID_CODE}-${clock.yearIndex}-${clock.day}-${fieldId}`,
      state.notices,
    );
    return {
      ok: false,
      state: {
        ...state,
        notices: [
          ...state.notices,
          {
            id,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: GREENHOUSE_SCOUT_UNPAID_CODE,
            message: `Greenhouse scouting on ${fieldId} skipped: ${GREENHOUSE_SCOUT_COST_CENTS} cents due, cash ${state.finance.cashCents}; free cash to scout`,
            enablingTool: 'manage_greenhouse action=status',
          },
        ],
      },
      code: 'INSUFFICIENT_FUNDS',
    };
  }
  const next = chargeGreenhouseEnergy(
    state,
    clock,
    `Greenhouse scouting: ${fieldId}`,
    GREENHOUSE_SCOUT_COST_CENTS,
    `greenhouse:${fieldId}`,
  );
  const hoursCharged = chargeGreenhouseOwnerHours(
    next,
    GREENHOUSE_SCOUT_OWNER_HOURS,
  );
  if (!hoursCharged.ok) {
    return {
      ok: false,
      state,
      code: GREENHOUSE_OWNER_HOURS_EXHAUSTED,
      enablingTool: 'advance_one_day',
      reason: `sticky-card scouting needs ${hoursCharged.hours} owner hour(s); ${hoursCharged.availableHours} left today`,
    };
  }
  return {
    ok: true,
    state: withClimate(hoursCharged.state, fieldId, {
      ...climate,
      stickyCount: count,
      lastScoutYearIndex: clock.yearIndex,
      lastScoutDay: clock.day,
    }),
    data: { id: fieldId, costCents: GREENHOUSE_SCOUT_COST_CENTS },
  };
}

/** Adds a biological control release under cover. */
export function releaseGreenhouseBeneficials(
  state: FarmState,
  fieldId: string,
  options: { readonly expiresOrdinal?: number } = {},
): GreenhouseResult {
  const climate = greenhouseFor(state, fieldId);
  if (climate === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  const activeReleases = activeGreenhouseBeneficialReleases(
    climate,
    state.clock,
  );
  if (activeReleases.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const ordinal = state.clock.yearIndex * 365 + state.clock.day;
  const expiresOrdinal =
    options.expiresOrdinal ?? ordinal + GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS;
  const beneficialReleaseRecords = [
    ...activeReleases,
    {
      releasedOrdinal: ordinal,
      expiresOrdinal: Math.max(ordinal, expiresOrdinal),
    },
  ];
  const hoursCharged = chargeGreenhouseOwnerHours(
    state,
    GREENHOUSE_BENEFICIAL_RELEASE_OWNER_HOURS,
  );
  if (!hoursCharged.ok) {
    return {
      ok: false,
      state,
      code: GREENHOUSE_OWNER_HOURS_EXHAUSTED,
      enablingTool: 'advance_one_day',
      reason: `biological release needs ${hoursCharged.hours} owner hour(s); ${hoursCharged.availableHours} left today`,
    };
  }
  return {
    ok: true,
    state: withClimate(hoursCharged.state, fieldId, {
      ...climate,
      beneficialReleases: beneficialReleaseRecords.length,
      beneficialReleaseRecords,
    }),
    data: { id: fieldId, costCents: 0 },
  };
}

/**
 * Pays one engine-quoted service call that clears an active controller fault.
 * Purpose: gives the fault mechanic a bounded, once-per-tick recovery path
 * without letting a caller name its own price. Owner: engine greenhouse
 * climate. Sync: the idempotency stamp is an absolute day ordinal and the
 * ledger posting is one balanced repairs/cash pair.
 */
export function serviceGreenhouseClimate(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): GreenhouseResult {
  const climate = greenhouseFor(state, fieldId);
  if (climate === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  const ordinal = clock.yearIndex * 365 + clock.day;
  if (climate.lastServiceOrdinal === ordinal) {
    return { ok: false, state, code: 'ALREADY_SERVICED' };
  }
  if (activeFault(climate, ordinal) === undefined) {
    return { ok: false, state, code: 'NO_FAULT' };
  }
  if (state.finance.cashCents < GREENHOUSE_SERVICE_COST_CENTS) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Greenhouse controller service: ${fieldId}`,
    [
      {
        accountId: 'repairs',
        direction: 'debit',
        amountCents: GREENHOUSE_SERVICE_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: GREENHOUSE_SERVICE_COST_CENTS,
      },
    ],
  );
  const { fault: _clearedFault, ...withoutFault } = climate;
  void _clearedFault;
  return {
    ok: true,
    state: withClimate(
      {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
      fieldId,
      { ...withoutFault, lastServiceOrdinal: ordinal },
    ),
    data: { id: fieldId, costCents: GREENHOUSE_SERVICE_COST_CENTS },
  };
}

/**
 * True when a beneficial guild targets at least one crop grown on the field,
 * so an IPM recommendation never points at an incompatible release.
 */
export function fieldHasBeneficialTarget(
  field: FarmState['fields'][number],
): boolean {
  const cropIds = new Set(
    [
      field.cropStand?.cropId,
      ...(field.zones ?? []).flatMap((zone) => [
        zone.cropId,
        zone.cropStand?.cropId,
      ]),
    ].filter((id): id is string => typeof id === 'string' && id.length > 0),
  );
  if (cropIds.size === 0) return false;
  return (Object.keys(BENEFICIAL_PROFILES) as BeneficialId[]).some(
    (beneficialId) =>
      [...cropIds].some((cropId) =>
        beneficialTargetsCrop(beneficialId, cropId),
      ),
  );
}

/** Alerts for controller faults, pests, high humidity or overdue scouting. */
export function greenhouseAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool?: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool?: string;
  }[] = [];
  for (const field of state.fields) {
    const climate = field.greenhouseClimate;
    if (climate === undefined) continue;
    if (protectedStructureConditionFactor(field) <= 0) {
      alerts.push({
        id: `greenhouse:structure:${field.id}`,
        kind: 'event',
        message: `Protected structure on ${field.id} has failed; repair it to restore climate and protected yield`,
        severity: 'high',
        enablingTool: 'repair_structure',
      });
    }
    if (climate.humidityPct > MOLD_HUMIDITY_THRESHOLD) {
      alerts.push({
        id: `greenhouse:humidity:${field.id}`,
        kind: 'event',
        message: `High humidity under cover on ${field.id}`,
        severity: 'medium',
        enablingTool: 'manage_greenhouse action=climate',
      });
    }
    const fault = activeFault(climate, climateOrdinal(state));
    if (fault !== undefined) {
      alerts.push({
        id: `greenhouse:fault:${field.id}`,
        kind: 'event',
        message: `${fault.kind} controller fault under cover on ${field.id}; use manage_greenhouse action=service`,
        severity: 'high',
        enablingTool: 'manage_greenhouse action=service',
      });
    }
    if (climate.stickyCount >= STICKY_PEST_ALERT_THRESHOLD) {
      const canRelease = fieldHasBeneficialTarget(field);
      alerts.push({
        id: `greenhouse:pest:${field.id}`,
        kind: 'event',
        message: canRelease
          ? `High sticky-card count on ${field.id}; use manage_greenhouse action=beneficials`
          : `High sticky-card count on ${field.id}; no beneficial guild targets this crop - scout and adjust climate`,
        severity: 'medium',
        enablingTool: canRelease
          ? 'manage_greenhouse action=beneficials'
          : 'manage_greenhouse action=scout',
      });
    }
    const sinceScout =
      state.clock.yearIndex * 365 +
      state.clock.day -
      ((climate.lastScoutYearIndex ?? 0) * 365 + climate.lastScoutDay);
    if (sinceScout >= 7) {
      alerts.push({
        id: `greenhouse:scout:${field.id}`,
        kind: 'event',
        message: `Sticky cards due on ${field.id}`,
        severity: 'low',
        enablingTool: 'manage_greenhouse action=scout',
      });
    }
  }
  return alerts;
}
