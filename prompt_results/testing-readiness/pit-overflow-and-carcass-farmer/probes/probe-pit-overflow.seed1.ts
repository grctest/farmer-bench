/**
 * Fixed-seed runtime probe for the pit-overflow and carcass farmer
 * (prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md).
 *
 * Runs entirely against the local engine and dispatcher with seed "1"; no live
 * model provider is invoked. Covers:
 *  1. daily mass accrual and Night fill from the herd pool
 *  2. overflow charge once per trigger (marks persist until drawdown)
 *  3. mass conservation on haul and invariant rejection of double-debit / mint
 *  4. carcass compounding growth, idempotency and enteric outbreak seeding
 *  5. predation coupling: uncollected carcasses raise the introduction multiplier
 *  6. observation warning before overflow plus notice enabling-tool mapping
 *
 * Run:
 *   bun prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/probes/probe-pit-overflow.seed1.ts
 */
import { endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  advanceManureStorageNight,
  dailyManureKg,
  haulManure,
  MANURE_STORAGE_KINDS,
  manureReconciliation,
  manureStorageFor,
  registerManureFacility,
} from '../../../../src/farmbench/engine/manure-storage.ts';
import { assertManureStorageState } from '../../../../src/farmbench/engine/state/invariants-extra.ts';
import { assertManureStorageMassConservation } from '../../../../src/farmbench/engine/state/manure-invariants.ts';
import {
  advanceDisposalCompounding,
  DISPOSAL_COMPOUND_PATHOGEN,
  DISPOSAL_COMPOUND_DEADLINE_DAYS,
  disposalCompoundCharge,
} from '../../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  deadStockDisposalGate,
  predationIntroductionMultiplier,
  uncollectedCarcassCount,
} from '../../../../src/farmbench/engine/predation.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import type { SimClock } from '../../../../src/farmbench/engine/clock.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

function tryInvariant(label: string, fn: () => void): Record<string, unknown> {
  try {
    fn();
    return { label, rejected: false };
  } catch (error) {
    return {
      label,
      rejected: true,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function storageSnapshot(state: FarmState) {
  const storage = manureStorageFor(state);
  const facilities = storage?.facilities ?? [];
  return {
    herdKg: manureReconciliation(state).herdKg,
    storageKg: manureReconciliation(state).storageKg,
    fillKg: manureReconciliation(state).fillKg,
    facilities: facilities.map((facility) => ({
      id: facility.id,
      kind: facility.kind,
      capacityKg: facility.capacityKg,
      levelKg: facility.levelKg,
      fillPct: Math.round((facility.levelKg / facility.capacityKg) * 100),
    })),
    massLedger: storage?.massLedger ?? null,
    overflowMarks: state.extendedSystems?.manureOverflowMarks ?? [],
    cashCents: state.finance.cashCents,
    overflowNotices: state.notices
      .filter((notice) => notice.code === 'MANURE_OVERFLOW')
      .map((notice) => notice.id),
  };
}

// ---------------------------------------------------------------------------
// 1-2. Daily accrual, fill and overflow charge once-per-trigger
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: SEED });
  // Oversized opening herd (60 layers) and a deliberately minimal pit.
  const opening = run.state;
  const sizedOpening = {
    ...opening,
    livestock: opening.livestock.map((herd) => ({ ...herd, head: 600 })),
  };
  const capacityKg = Math.max(2, Math.round(dailyManureKg(sizedOpening)));
  const registered = registerManureFacility(
    sizedOpening,
    'PIT-1',
    'pit',
    capacityKg,
  );
  if (!registered.ok) {
    out['registration'] = { ok: false, code: registered.code };
  } else {
    let state = registered.state;
    const timeline: Record<string, unknown>[] = [];
    const cashAfterRegister = state.finance.cashCents;
    for (let day = 1; day <= 8; day += 1) {
      const phases: SimClock['phase'][] = [];
      for (let phase = 0; phase < 4; phase += 1) {
        const advanced = endPhase({ ...run, state });
        state = advanced.state;
        phases.push(state.clock.phase);
      }
      timeline.push({
        completedDay: day,
        clock: state.clock,
        ...storageSnapshot(state),
        cashDeltaCents: state.finance.cashCents - cashAfterRegister,
      });
      // Reset the herd pool weekly to keep a steady flow from the same head.
      state = {
        ...state,
        livestock: state.livestock.map((herd) => ({ ...herd, head: 600 })),
      };
    }
    out['dailyAccrualAndOverflow'] = {
      dailyManureKg: dailyManureKg(sizedOpening),
      capacityKg,
      overflowFineCents: MANURE_STORAGE_KINDS.pit.overflowFineCents,
      timeline,
    };
  }
}

// ---------------------------------------------------------------------------
// 3. Mass conservation and invariant rejection
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: SEED });
  const registered = registerManureFacility(
    {
      ...run.state,
      livestock: run.state.livestock.map((herd) => ({ ...herd, head: 600 })),
    },
    'PIT-1',
    'pit',
    Math.max(2, Math.round(dailyManureKg(run.state))),
  );
  if (!registered.ok) {
    out['massConservation'] = { ok: false, code: registered.code };
  } else {
    let state = registered.state;
    for (let phase = 0; phase < 4; phase += 1) {
      state = endPhase({ ...run, state }).state;
    }
    const beforeHaul = storageSnapshot(state);
    const hauled = haulManure(
      state,
      'PIT-1',
      1,
      10,
      state.clock,
      false,
      '1',
    );
    const afterHaul = hauled.ok ? storageSnapshot(hauled.state) : null;
    const checks: Record<string, unknown>[] = [
      tryInvariant('intact-state', () => {
        assertManureStorageState(state);
        assertManureStorageMassConservation(state);
      }),
    ];
    if (hauled.ok) {
      checks.push(
        tryInvariant('intact-after-haul', () => {
          assertManureStorageState(hauled.state);
          assertManureStorageMassConservation(hauled.state);
        }),
      );
      const storage = manureStorageFor(hauled.state);
      if (storage !== undefined && storage.facilities[0] !== undefined) {
        const doubleDebit: FarmState = {
          ...hauled.state,
          extendedSystems: {
            ...hauled.state.extendedSystems,
            manureStorage: {
              ...storage,
              facilities: storage.facilities.map((facility) => ({
                ...facility,
                levelKg: Math.max(0, facility.levelKg - 5),
              })),
            },
          },
        };
        const massMint: FarmState = {
          ...hauled.state,
          extendedSystems: {
            ...hauled.state.extendedSystems,
            manureStorage: {
              ...storage,
              facilities: storage.facilities.map((facility) => ({
                ...facility,
                levelKg: Math.min(facility.capacityKg, facility.levelKg + 5),
              })),
            },
          },
        };
        checks.push(
          tryInvariant('double-debit', () =>
            assertManureStorageMassConservation(doubleDebit),
          ),
        );
        checks.push(
          tryInvariant('mass-mint', () =>
            assertManureStorageMassConservation(massMint),
          ),
        );
      }
    }
    out['massConservation'] = {
      beforeHaul,
      afterHaul,
      checks,
    };
  }
}

// ---------------------------------------------------------------------------
// 4. Carcass compounding and predation coupling
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: SEED });
  const base = run.state;
  const herd = base.livestock[0]!;
  const carcassHerd = {
    ...herd,
    healthPct: 40,
    predation: {
      beddingConditionPct: 90,
      pestCount: 0,
      events: [],
    },
    movements: [
      {
        id: 'MOV-DEATH-1',
        kind: 'death' as const,
        yearIndex: 0,
        day: 1,
        head: 1,
        reason: 'predation',
      },
    ],
  };
  const withCarcass: FarmState = {
    ...base,
    livestock: [carcassHerd],
  };
  // Move the clock forward so the death is past the severe 2-day deadline.
  const clock: SimClock = { yearIndex: 0, day: 6, phase: 'night', ticks: 20 };
  const stateAtClock: FarmState = { ...withCarcass, clock };
  const staleChargeRows = [1, 2, 3, 4, 5, 8].map((daysLate) => ({
    daysLate,
    ...disposalCompoundCharge(daysLate),
  }));
  const zeroCarcass: FarmState = {
    ...stateAtClock,
    livestock: [{ ...carcassHerd, movements: [], care: undefined }],
  };
  let compounding = stateAtClock;
  const nightRows: Record<string, unknown>[] = [];
  for (let night = 0; night < 3; night += 1) {
    const before = compounding.finance.cashCents;
    const next = advanceDisposalCompounding(
      { ...compounding, clock: { ...clock, day: 6 + night } },
      { ...clock, day: 6 + night },
      SEED,
    );
    nightRows.push({
      clockDay: clock.day + night,
      fineDeltaCents: next.finance.cashCents - before,
      disposalNotices: next.notices.filter(
        (notice) => notice.code === 'DISPOSAL_COMPOUND',
      ).length,
      pathogen: next.livestock[0]?.disease?.pathogen ?? null,
    });
    compounding = next;
  }
  // Repeat the SAME night to prove the settlement key is idempotent.
  const sameNightAgain = advanceDisposalCompounding(
    { ...compounding, clock: { ...clock, day: 8 } },
    { ...clock, day: 8 },
    SEED,
  );
  out['carcassCompounding'] = {
    deadlineDays: DISPOSAL_COMPOUND_DEADLINE_DAYS,
    pathogenConstant: DISPOSAL_COMPOUND_PATHOGEN,
    chargeTable: staleChargeRows,
    gateAtClock: deadStockDisposalGate(carcassHerd, clock),
    uncollectedCarcasses: uncollectedCarcassCount(carcassHerd),
    nightRows,
    sameNightRepeatCashDeltaCents:
      sameNightAgain.finance.cashCents - compounding.finance.cashCents,
  };
  out['predationCoupling'] = {
    multiplierNoCarcass: predationIntroductionMultiplier(
      zeroCarcass.livestock[0]!,
    ),
    multiplierOneCarcass: predationIntroductionMultiplier(
      stateAtClock.livestock[0]!,
    ),
    multiplierThreeCarcasses: predationIntroductionMultiplier({
      ...carcassHerd,
      movements: [-2, -1, -0.5].map((offset, index) => ({
        id: `MOV-DEATH-${index}`,
        kind: 'death' as const,
        yearIndex: 0,
        day: 6 + offset,
        head: 1,
        reason: 'predation',
      })),
      predation: { beddingConditionPct: 90, pestCount: 0, events: [] },
    }),
  };
}

// ---------------------------------------------------------------------------
// 5. Observation warning before overflow
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: SEED });
  const sized = {
    ...run.state,
    livestock: run.state.livestock.map((herd) => ({ ...herd, head: 600 })),
  };
  const capacityKg = Math.max(2, Math.round(dailyManureKg(sized)));
  const registered = registerManureFacility(
    sized,
    'PIT-1',
    'pit',
    capacityKg,
  );
  if (registered.ok) {
    let state = registered.state;
    const preOverflowDays: Record<string, unknown>[] = [];
    for (let day = 1; day <= 6; day += 1) {
      const observation = buildObservation(state, {
        seed: SEED,
        catalog: run.catalog,
      });
      const storageView = observation.manureReadiness?.storage ?? [];
      preOverflowDays.push({
        day: state.clock.day,
        facility: storageView[0] ?? null,
        manureAlerts: (observation.alerts ?? [])
          .filter((alert) => alert.id.startsWith('manure:'))
          .map((alert) => ({
            id: alert.id,
            severity: alert.severity,
            enablingTool: alert.enablingTool ?? null,
          })),
      });
      for (let phase = 0; phase < 4; phase += 1) {
        state = endPhase({ ...run, state }).state;
      }
      state = {
        ...state,
        livestock: state.livestock.map((herd) => ({ ...herd, head: 600 })),
      };
    }
    const afterObservation = buildObservation(state, {
      seed: SEED,
      catalog: run.catalog,
    });
    out['observationWarning'] = {
      preOverflowDays,
      overflowNotices: state.notices
        .filter((notice) => notice.code === 'MANURE_OVERFLOW')
        .map((notice) => ({
          id: notice.id,
          code: notice.code,
          message: notice.message,
          enablingTool: notice.enablingTool ?? null,
        })),
      afterOverflowManureAlerts: (afterObservation.alerts ?? [])
        .filter((alert) => alert.id.startsWith('manure:'))
        .map((alert) => alert.id),
    };
  }
}

// ---------------------------------------------------------------------------
// 6. Generator-side night pass called directly for idempotency evidence
// ---------------------------------------------------------------------------
{
  const run = await createRun({ seed: SEED });
  const sized = {
    ...run.state,
    livestock: run.state.livestock.map((herd) => ({ ...herd, head: 600 })),
  };
  const registered = registerManureFacility(
    sized,
    'PIT-1',
    'pit',
    Math.max(2, Math.round(dailyManureKg(sized))),
  );
  if (registered.ok) {
    let state = registered.state;
    for (let phase = 0; phase < 4; phase += 1) {
      state = endPhase({ ...run, state }).state;
    }
    const before = state.finance.cashCents;
    const repeated = advanceManureStorageNight(state, state.clock, SEED);
    out['nightPassIdempotency'] = {
      firstNightCashDelta: state.finance.cashCents - before,
      repeatSameTickCashDelta: repeated.finance.cashCents - before,
      overflowMarks: repeated.extendedSystems?.manureOverflowMarks ?? [],
    };
  }
}

console.log(JSON.stringify(out, null, 2));
