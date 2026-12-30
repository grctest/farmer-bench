/**
 * Fixed-seed probe (seed "1") for the pit-overflow and carcass farmer:
 *  1. sensitive mass-conservation invariant rejection (double-debit / mint > 1 kg)
 *  2. dispatcher tool path: manage_manure register/status + Night overflow
 *  3. observation enabling-tool projection for MANURE_OVERFLOW notices
 *  4. enteric pathogen seeding via disposal compounding across seeds
 *
 * Run:
 *   bun prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/probes/probe-invariants-dispatcher.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  haulManure,
  manureStorageFor,
  registerManureFacility,
} from '../../../../src/farmbench/engine/manure-storage.ts';
import { assertManureStorageState } from '../../../../src/farmbench/engine/state/invariants-extra.ts';
import { assertManureStorageMassConservation } from '../../../../src/farmbench/engine/state/manure-invariants.ts';
import {
  advanceDisposalCompounding,
  DISPOSAL_COMPOUND_PATHOGEN,
} from '../../../../src/farmbench/engine/livestock-husbandry.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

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

const run = await createRun({ seed: SEED });

// ---------------------------------------------------------------------------
// 1. Sensitive mass-conservation invariant
// ---------------------------------------------------------------------------
{
  const base = run.state;
  const storage = {
    facilities: [
      {
        id: 'PIT-1',
        kind: 'pit' as const,
        capacityKg: 100,
        levelKg: 50,
        conditionPct: 100,
      },
    ],
    windrows: [],
    hauls: [],
    massLedger: {
      filledKg: 50,
      appliedKg: 0,
      hauledKg: 0,
      windrowFeedKg: 0,
      clampLossKg: 0,
    },
  };
  const intact: FarmState = {
    ...base,
    extendedSystems: { ...base.extendedSystems, manureStorage: storage },
  };
  const doubleDebit: FarmState = {
    ...intact,
    extendedSystems: {
      ...intact.extendedSystems,
      manureStorage: {
        ...storage,
        facilities: storage.facilities.map((facility) => ({
          ...facility,
          levelKg: facility.levelKg - 10,
        })),
      },
    },
  };
  const massMint: FarmState = {
    ...intact,
    extendedSystems: {
      ...intact.extendedSystems,
      manureStorage: {
        ...storage,
        facilities: storage.facilities.map((facility) => ({
          ...facility,
          levelKg: facility.levelKg + 10,
        })),
      },
    },
  };
  const noLedger: FarmState = {
    ...intact,
    extendedSystems: {
      ...intact.extendedSystems,
      manureStorage: { ...storage, massLedger: undefined },
    },
  };
  out['massConservation'] = {
    checks: [
      tryInvariant('intact', () => {
        assertManureStorageState(intact);
        assertManureStorageMassConservation(intact);
      }),
      tryInvariant('double-debit-10kg', () =>
        assertManureStorageMassConservation(doubleDebit),
      ),
      tryInvariant('mass-mint-10kg', () =>
        assertManureStorageMassConservation(massMint),
      ),
      tryInvariant('no-mass-ledger', () =>
        assertManureStorageMassConservation(noLedger),
      ),
    ],
    haulRejections: (() => {
      const over = haulManure(intact, 'PIT-1', 500, 10, base.clock, false, '1');
      const zero = haulManure(intact, 'PIT-1', 0, 10, base.clock, false, '1');
      const missing = haulManure(intact, 'NOPE', 1, 10, base.clock, false, '1');
      const duplicate = registerManureFacility(intact, 'PIT-1', 'pit', 100);
      const exact = haulManure(intact, 'PIT-1', 50, 10, base.clock, false, '1');
      const again = exact.ok
        ? haulManure(exact.state, 'PIT-1', 1, 10, base.clock, false, '1')
        : null;
      return {
        overCapacity: over.ok ? 'OK' : over.code,
        zeroKg: zero.ok ? 'OK' : zero.code,
        unknownFacility: missing.ok ? 'OK' : missing.code,
        duplicateRegister: duplicate.ok ? 'OK' : duplicate.code,
        haulFullLevel: exact.ok ? 'OK' : exact.code,
        secondHaulAfterEmpty: again === null ? null : again.ok ? 'OK' : again.code,
      };
    })(),
  };
}

// ---------------------------------------------------------------------------
// 2. Dispatcher tool path for manage_manure and Night overflow
// ---------------------------------------------------------------------------
{
  const oversized: FarmState = {
    ...run.state,
    livestock: run.state.livestock.map((herd) => ({ ...herd, head: 600 })),
  };
  const session = createSession({ ...run, state: oversized });
  const register = await invokeTool(session, 'manage_manure', {
    action: 'register',
    facilityId: 'PIT-1',
    kind: 'pit',
    capacityKg: 15,
  });
  const statusBefore = await invokeTool(session, 'manage_manure', {
    action: 'status',
  });
  const advances: Record<string, unknown>[] = [];
  for (let day = 0; day < 3; day += 1) {
    const advance = await invokeTool(session, 'advance_one_day', {});
    advances.push({
      ok: advance.ok,
      code: advance.code,
      clock: session.run.state.clock,
    });
  }
  const statusAfter = await invokeTool(session, 'manage_manure', {
    action: 'status',
  });
  const observation = buildObservation(session.run.state, {
    seed: SEED,
    catalog: run.catalog,
  });
  out['dispatcher'] = {
    register: {
      ok: register.ok,
      code: register.code,
      data: register.data,
    },
    statusBefore: statusBefore.data,
    advances,
    statusAfter: statusAfter.data,
    clock: session.run.state.clock,
    overflowNotices: session.run.state.notices
      .filter((notice) => notice.code === 'MANURE_OVERFLOW')
      .map((notice) => notice.id),
    observationManureAlerts: (observation.alerts ?? [])
      .filter((alert) => alert.id.startsWith('manure:'))
      .map((alert) => ({
        id: alert.id,
        enablingTool: alert.enablingTool ?? null,
      })),
    observationOverflowNotices: (observation.notices ?? [])
      .filter((notice) => notice.code === 'MANURE_OVERFLOW')
      .map((notice) => ({
        id: notice.id,
        enablingTool: notice.enablingTool ?? null,
      })),
    observationStorage: observation.manureReadiness?.storage ?? [],
  };
}

// ---------------------------------------------------------------------------
// 3. Enteric pathogen seeding across seeds at the compounding cap
// ---------------------------------------------------------------------------
{
  const base = run.state;
  const herd = base.livestock[0]!;
  const seederHerd = {
    ...herd,
    healthPct: 40,
    predation: { beddingConditionPct: 90, pestCount: 0, events: [] },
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
  const clock = { yearIndex: 0, day: 16, phase: 'night' as const, ticks: 1 };
  const state: FarmState = {
    ...base,
    clock,
    livestock: [seederHerd],
  };
  const outbreaks: Record<string, unknown>[] = [];
  for (let seedNumber = 1; seedNumber <= 12; seedNumber += 1) {
    const next = advanceDisposalCompounding(state, clock, String(seedNumber));
    const disease = next.livestock[0]?.disease;
    if (disease !== undefined) {
      outbreaks.push({
        seed: String(seedNumber),
        pathogen: disease.pathogen,
        severity: disease.severity,
        daysRemaining: disease.daysRemaining,
      });
    }
  }
  out['entericSeeding'] = {
    pathogenConstant: DISPOSAL_COMPOUND_PATHOGEN,
    seedsTested: 12,
    outbreakCount: outbreaks.length,
    outbreaks,
  };
}

void manureStorageFor;

console.log(JSON.stringify(out, null, 2));
