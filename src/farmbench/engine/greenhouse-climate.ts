/**
 * Greenhouse climate control and under-cover IPM.
 *
 * A field-local seam on protected structures. Fields without the seam keep
 * the existing flat frost buffer and nightly energy posting unchanged.
 */
// @lat: [[crops#Greenhouse climate and IPM]]
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';
import { dailyWeather } from './weather.ts';

/** Nightly energy cost by climate mode. */
export const CLIMATE_ENERGY_CENTS = {
  vent: 400,
  heat: 2_400,
  closed: 800,
} as const;

/** Humidity above this raises under-cover disease pressure. */
export const MOLD_HUMIDITY_THRESHOLD = 78;
export const MAX_STICKY_COUNT = 40;

/** Result of a greenhouse action. */
export type GreenhouseResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: { readonly id: string; readonly costCents: number };
    }
  | { readonly ok: false; readonly state: FarmState; readonly code: string };

/** True when a field carries an active climate seam. */
export function greenhouseFor(state: FarmState, fieldId: string) {
  return state.fields.find((item) => item.id === fieldId)?.greenhouseClimate;
}

/** Patches one field's climate seam. */
function withClimate(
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
    return { ok: false, state, code: 'PREREQUISITE' };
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
      degreeHours: 0,
      stickyCount: 0,
      lastScoutYearIndex: clock.yearIndex,
      lastScoutDay: clock.day,
      beneficialReleases: 0,
    }),
    data: { id: fieldId, costCents: 0 },
  };
}

/** Sets vent/heat/closed mode and temperature setpoint. */
export function setGreenhouseClimate(
  state: FarmState,
  fieldId: string,
  mode: 'vent' | 'heat' | 'closed',
  setpointC: number,
): GreenhouseResult {
  const climate = greenhouseFor(state, fieldId);
  if (climate === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (mode !== 'vent' && mode !== 'heat' && mode !== 'closed') {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  if (!Number.isFinite(setpointC) || setpointC < 2 || setpointC > 40) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  return {
    ok: true,
    state: withClimate(state, fieldId, { ...climate, mode, setpointC }),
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

/** Night pass: integrate outside weather, charge energy, drift humidity. */
export function advanceGreenhouseNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  let next = state;
  for (const field of state.fields) {
    const climate = field.greenhouseClimate;
    if (climate === undefined) continue;
    const weather = dailyWeather(seed, clock.day);
    const outside = (weather.tMinC + weather.tMaxC) / 2;
    const inside =
      climate.mode === 'heat'
        ? Math.max(outside, climate.setpointC)
        : climate.mode === 'vent'
          ? Math.min(outside, climate.setpointC)
          : outside + 3;
    const humidity = Math.max(
      40,
      Math.min(98, climate.humidityPct + (climate.mode === 'vent' ? -6 : 5)),
    );
    const energy = CLIMATE_ENERGY_CENTS[climate.mode];
    if (state.finance.cashCents >= energy && energy > 0) {
      const ledger = postLedgerEntry(
        next.ledger,
        clock,
        `Greenhouse energy: ${field.id}`,
        [
          { accountId: 'utilities', direction: 'debit', amountCents: energy },
          { accountId: 'cash', direction: 'credit', amountCents: energy },
        ],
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
    next = withClimate(next, field.id, {
      ...climate,
      humidityPct: humidity,
      degreeHours: climate.degreeHours + Math.max(0, inside - 10),
    });
  }
  return next;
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
    return { ok: false, state, code: 'PREREQUISITE' };
  }
  const noise = uniform(seed, 'imagery', clock.day, `sticky:${fieldId}`, 0);
  const count = Math.floor(noise * MAX_STICKY_COUNT);
  return {
    ok: true,
    state: withClimate(state, fieldId, {
      ...climate,
      stickyCount: count,
      lastScoutYearIndex: clock.yearIndex,
      lastScoutDay: clock.day,
    }),
    data: { id: fieldId, costCents: 0 },
  };
}

/** Adds a biological control release under cover. */
export function releaseGreenhouseBeneficials(
  state: FarmState,
  fieldId: string,
): GreenhouseResult {
  const climate = greenhouseFor(state, fieldId);
  if (climate === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  return {
    ok: true,
    state: withClimate(state, fieldId, {
      ...climate,
      beneficialReleases: climate.beneficialReleases + 1,
    }),
    data: { id: fieldId, costCents: 0 },
  };
}

/** Alerts for high humidity or overdue scouting. */
export function greenhouseAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
  }[] = [];
  for (const field of state.fields) {
    const climate = field.greenhouseClimate;
    if (climate === undefined) continue;
    if (climate.humidityPct > MOLD_HUMIDITY_THRESHOLD) {
      alerts.push({
        id: `greenhouse:humidity:${field.id}`,
        kind: 'event',
        message: `High humidity under cover on ${field.id}`,
        severity: 'medium',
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
      });
    }
  }
  return alerts;
}
