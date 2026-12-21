/** Regression coverage for locally implemented v3 livestock fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  careForFishPond,
  FISH_GRADE_MULTIPLIER,
  POND_CARE_COST_CENTS,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import {
  herdWorkFor,
  runDrenchDecision,
  scheduleHerdWorkDay,
} from '../../../src/farmbench/engine/herd-work.ts';
import {
  appendGeneticsRecord,
  normalizeGeneticsBirthDate,
  purchaseBirthDate,
  saleGateForHerd,
} from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { recordTreatment } from '../../../src/farmbench/engine/livestock-health.ts';
import {
  colostrumMortalityInputs,
  deficiencySeverity,
  giveColostrum,
  recordHerdBirth,
} from '../../../src/farmbench/engine/livestock-nutrition.ts';
import { HEAT_DETECTION } from '../../../src/farmbench/engine/livestock-ration.ts';
import {
  conditionDrift,
  dailyMortality,
  reserveCoverageDaysForHerd,
  reserveQualityReport,
} from '../../../src/farmbench/engine/livestock-reserves.ts';
import {
  applyRoutineProcedure,
  husbandryProcedureScore,
} from '../../../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { GeneticsRecordState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#v3-livestock-fixes]]
const SEED = 'v3-livestock-fixes';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

/** Opening state with the first herd read as a drenchable sheep flock. */
async function drenchableBase(): Promise<FarmState> {
  const opening = await base();
  const first = opening.livestock[0];
  if (first === undefined) throw new Error('missing herd');
  const { poultryCycle: _cycle, ...sheepFields } = first;
  return {
    ...opening,
    livestock: [
      { ...sheepFields, speciesId: 'sheep' },
      ...opening.livestock.slice(1),
    ],
  };
}

describe('v3 livestock fixes', () => {
  test('purchased adults get an invariant-valid birth date', () => {
    const born = purchaseBirthDate({ yearIndex: 0, day: 1 }, 450);
    expect(born.bornYearIndex).toBeGreaterThanOrEqual(0);
    expect(born.bornDay).toBeGreaterThanOrEqual(1);
    expect(born.bornDay).toBeLessThanOrEqual(365);

    const record: GeneticsRecordState = {
      id: 'H-002-P0-1-1',
      herdId: 'H-002',
      speciesId: 'dairy_cow',
      role: 'replacement',
      bornYearIndex: -2,
      bornDay: 281,
      status: 'active',
    };
    const normalized = normalizeGeneticsBirthDate(record);
    expect(normalized.bornYearIndex).toBe(0);
    expect(normalized.bornDay).toBe(281);
    const ledger = appendGeneticsRecord(undefined, record);
    expect(ledger.records?.[0]?.bornYearIndex).toBe(0);
  });

  test('the normalized adult genetics record survives state validation', async () => {
    const state = await base();
    const record: GeneticsRecordState = {
      id: 'H-002-adult',
      herdId: 'H-002',
      speciesId: 'dairy_cow',
      role: 'replacement',
      bornYearIndex: -2,
      bornDay: 281,
      status: 'active',
    };
    const next: FarmState = {
      ...state,
      genetics: appendGeneticsRecord(state.genetics, record),
    };
    expect(() => assertStateInvariants(next)).not.toThrow();
  });

  test('colostrum-fed neonates have lower mortality than missed ones', () => {
    const shared = {
      head: 100,
      conditionScore: 5,
      healthPct: 100,
      feedSufficiency: 1,
      waterSufficiency: 1,
    };
    const fed = dailyMortality({
      ...shared,
      newbornShare: 0.4,
      neonatalCover: 1,
    });
    const missed = dailyMortality({
      ...shared,
      newbornShare: 0.4,
      neonatalCover: 0,
    });
    expect(missed.rate).toBeGreaterThan(fed.rate);
    expect(missed.causes).toContain('colostrum missed');
    expect(fed.causes).not.toContain('colostrum missed');
  });

  test('mineral deficiencies raise mortality and erode condition', () => {
    expect(deficiencySeverity([])).toBe(0);
    expect(deficiencySeverity(['minerals low'])).toBe(0);
    expect(deficiencySeverity(['copper', 'selenium', 'zinc'])).toBe(1);
    const healthy = dailyMortality({
      head: 100,
      conditionScore: 5,
      healthPct: 100,
      feedSufficiency: 1,
      waterSufficiency: 1,
    });
    const deficient = dailyMortality({
      head: 100,
      conditionScore: 5,
      healthPct: 100,
      feedSufficiency: 1,
      waterSufficiency: 1,
      deficiencySeverity: 1,
    });
    expect(deficient.rate).toBeGreaterThan(healthy.rate);
    const drift = conditionDrift({
      conditionScore: 5,
      feedSufficiency: 1,
      waterSufficiency: 1,
      healthPct: 100,
      deficiencySeverity: 1,
    });
    expect(drift.conditionScore).toBeLessThan(5);
  });

  test('reserve cover divides herd-total reserves by per-head need times head', () => {
    expect(reserveCoverageDaysForHerd(500, 0.11, 56)).toBeCloseTo(
      500 / (0.11 * 56),
      5,
    );
    const report = reserveQualityReport({
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 4_000,
      tMinC: 5,
      dailyFeedKg: 0.11,
      dailyWaterL: 0.25,
      head: 56,
    });
    expect(report.feedDaysRemaining).toBeCloseTo(500 / (0.11 * 56), 1);
    expect(report.waterDaysRemaining).toBeCloseTo(4_000 / (0.25 * 56), 1);
    expect(report.feedDaysRemaining).toBeLessThan(100);
  });

  test('colostrum missed count is bounded by the newborn count', () => {
    const clock = { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 } as const;
    const born = recordHerdBirth(
      {
        id: 'H-1',
        speciesId: 'dairy_cow',
        head: 10,
        healthPct: 100,
      } as unknown as HerdState,
      clock,
      4,
    );
    const fed = giveColostrum(born, { calves: 40, litresPerCalf: 2 }, clock);
    expect(fed.allowed).toBe(true);
    expect(fed.fedCalves).toBe(2);
    expect(fed.missedCalves).toBe(0);
    const inputs = colostrumMortalityInputs(fed.herd, clock);
    expect(inputs.neonatalCover).toBe(1);
    expect(inputs.newbornShare).toBeGreaterThan(0);
  });

  test('drench rotation is real and feeds the resistance accumulator', async () => {
    const state = await drenchableBase();
    const herdId = state.livestock[0]?.id ?? '';
    const booked = scheduleHerdWorkDay(
      state,
      herdId,
      'drench',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const first = runDrenchDecision(
      booked.state,
      booked.data.id,
      'wormer',
      800,
      1,
      state.clock,
      SEED,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data['rotated']).toBe(true);
    expect(first.data['efficacy']).toBeGreaterThan(0.9);
    expect(herdWorkFor(first.state).lastDrenchProduct?.[herdId]).toBe('wormer');
    expect(herdWorkFor(first.state).drenchResistance[herdId] ?? 0).toBe(0);

    // The first session consumed this phase's crew hours, so the repeat runs
    // on the next day's phase.
    const repeatClock = {
      ...first.state.clock,
      day: first.state.clock.day + 1,
      ticks: first.state.clock.ticks + 4,
    };
    const repeatBooking = scheduleHerdWorkDay(
      first.state,
      herdId,
      'drench',
      repeatClock.day,
      repeatClock,
    );
    if (!repeatBooking.ok) throw new TypeError('second booking failed');
    const repeat = runDrenchDecision(
      repeatBooking.state,
      repeatBooking.data.id,
      'wormer',
      0,
      99,
      repeatClock,
      SEED,
    );
    expect(repeat.ok).toBe(true);
    if (!repeat.ok) return;
    expect(repeat.data['rotated']).toBe(false);
    expect(
      herdWorkFor(repeat.state).drenchResistance[herdId] ?? 0,
    ).toBeGreaterThan(0);
    // A third "rotated" product is not testable: the engine publishes one
    // anthelmintic (`wormer`), so cross-product rotation needs a second
    // published product before it can be asserted.
  });

  test('treatment ids are unique within a tick', () => {
    const first = recordTreatment('H-1', 'wormer', 100, 56, undefined, 'a');
    const second = recordTreatment('H-1', 'wormer', 100, 56, undefined, 'b');
    expect(first.id).not.toBe(second.id);
  });

  test('routine procedures keep a bounded ring and score clean history', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    let current = state;
    for (let index = 0; index < 23; index += 1) {
      const result = applyRoutineProcedure(
        current,
        herdId,
        'tag_id',
        1,
        state.clock,
        SEED,
      );
      expect(result.ok).toBe(true);
      if (result.ok) current = result.state;
    }
    const records =
      current.livestock.find((herd) => herd.id === herdId)?.procedures ?? [];
    expect(records.length).toBeLessThanOrEqual(20);
    expect(
      husbandryProcedureScore(records, state.clock.day),
    ).toBeGreaterThanOrEqual(0);
  });

  test('the unified sale gate blocks quarantine and arrival standstill', () => {
    const herd = {
      id: 'H-1',
      speciesId: 'dairy_cow',
      head: 5,
      healthPct: 100,
      disease: { quarantined: true },
    } as unknown as HerdState;
    expect(saleGateForHerd(herd, [], 0).code).toBe('QUARANTINE_BLOCK');
    const clean = {
      ...herd,
      disease: undefined,
    } as unknown as HerdState;
    const movements = [{ kind: 'purchase', yearIndex: 0, day: 1 }];
    const blocked = saleGateForHerd(clean, [], 0, undefined, {
      movements,
      clockOrdinal: 1,
    });
    expect(blocked.code).toBe('STANDSTILL_BLOCK');
    const released = saleGateForHerd(clean, [], 0, undefined, {
      movements,
      clockOrdinal: 10,
    });
    expect(released.allowed).toBe(true);
  });

  test('timed AI heat detection is a priced advantage', () => {
    expect(HEAT_DETECTION['synchronized']).toBeGreaterThan(
      HEAT_DETECTION['observed'] ?? 0,
    );
  });

  test('pond care is priced and fish grades carry distinct values', async () => {
    expect(FISH_GRADE_MULTIPLIER['A'] ?? 0).toBeGreaterThan(
      FISH_GRADE_MULTIPLIER['C'] ?? 0,
    );
    const state = await base();
    const pond = {
      id: 'POND-1',
      fieldId: state.fields[0]?.id ?? 'F-001',
      acres: 1,
      installedYearIndex: 0,
      installedDay: 1,
      fingerlings: 100,
      stockedYearIndex: 0,
      stockedDay: 1,
      growthDays: 0,
      healthPct: 100,
      survivalPct: 100,
    };
    const stocked: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: { ponds: [pond] },
      },
    };
    const cashBefore = stocked.finance.cashCents;
    const cared = careForFishPond(stocked, pond.id, state.clock);
    expect(cared.ok).toBe(true);
    if (cared.ok) {
      expect(cashBefore - cared.state.finance.cashCents).toBe(
        POND_CARE_COST_CENTS,
      );
    }
  });
});
