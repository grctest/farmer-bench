/** Regression tests for the withdrawal-subset farmer audit findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../src/farmbench/engine/clock.ts';
import { donationOutletDecision } from '../src/farmbench/engine/community.ts';
import {
  lotConsumptionBlock,
  lotWithdrawalActiveForState,
} from '../src/farmbench/engine/food-safety.ts';
import { saleGateForHerd } from '../src/farmbench/engine/livestock-cohorts.ts';
import {
  recordTreatment,
  treatmentIdSuffix,
} from '../src/farmbench/engine/livestock-health.ts';
import { appendHerdMovement } from '../src/farmbench/engine/livestock-movements.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
  InventoryLotState,
} from '../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'withdrawal-subset-farmer';

function activeWithdrawalState(): {
  state: FarmState;
  lot: InventoryLotState;
} {
  const base = buildStartingState(catalog);
  const herd: HerdState = {
    id: 'H-WD-1',
    speciesId: 'layer',
    head: 10,
    valueCents: 100_000,
    treatments: [recordTreatment('H-WD-1', 'tetracycline', 0, 48)],
  };
  const state: FarmState = {
    ...base,
    clock: clockAtTick(12),
    livestock: [herd],
    inventory: [
      {
        id: 'L-WD-EGGS',
        productId: 'eggs',
        quantity: 24,
        unit: 'dozen',
        valueCents: 0,
        origin: { herdId: 'H-WD-1', day: 1, yearIndex: 0 },
      },
    ],
  };
  return { state, lot: state.inventory[0] };
}

describe('F1 - shared outlets refuse a withdrawal-active lot', () => {
  test('lotConsumptionBlock is deterministic once withdrawalActive is known', () => {
    const { state, lot } = activeWithdrawalState();
    expect(lotWithdrawalActiveForState(state, lot)).toBe(true);
    expect(
      lotConsumptionBlock(lot, state.clock, {
        withdrawalActive: true,
        seed: SEED,
      }),
    ).toMatchObject({ code: 'WITHDRAWAL_BLOCKED' });
  });

  test('donationOutletDecision refuses the active-withdrawal egg lot', () => {
    const { state, lot } = activeWithdrawalState();
    const decision = donationOutletDecision(state, lot, undefined, SEED);
    expect(decision.allowed).toBe(false);
    expect(decision.code).toBe('LOT_REFUSED');
  });
});

describe('F2 - invariant rejects a sale written during an active withdrawal', () => {
  test('forged sale movement on the same day fails assertStateInvariants', () => {
    const { state } = activeWithdrawalState();
    const withSale = {
      ...state,
      livestock: state.livestock.map((herd) => ({
        ...herd,
        head: herd.head - 1,
        movements: appendHerdMovement(herd, {
          kind: 'sale',
          head: 1,
          yearIndex: 0,
          day: 1,
        }).movements,
      })),
    };
    expect(() => assertStateInvariants(withSale)).toThrow(
      /occurred during treatment .* withdrawal/,
    );
  });

  test('a sale after the withdrawal window passes the invariant', () => {
    const { state } = activeWithdrawalState();
    const afterWindow = {
      ...state,
      clock: clockAtTick(60),
      livestock: state.livestock.map((herd) => ({
        ...herd,
        head: herd.head - 1,
        movements: appendHerdMovement(herd, {
          kind: 'sale',
          head: 1,
          yearIndex: 0,
          day: 1,
          tick: 60,
        }).movements,
      })),
    };
    expect(() => assertStateInvariants(afterWindow)).not.toThrow();
  });
});

describe('F5 - same-tick treatment ids stay unique', () => {
  test('treatmentIdSuffix avoids colliding with an existing record', () => {
    const first = recordTreatment('H-WD-1', 'tetracycline', 0, 48);
    const suffix = treatmentIdSuffix([first], 'H-WD-1', 0);
    expect(suffix).toBe('2');
    const second = recordTreatment(
      'H-WD-1',
      'tetracycline',
      0,
      48,
      undefined,
      suffix,
    );
    expect(second.id).not.toBe(first.id);
  });
});

describe('F4 - saleGateForHerd preserves the persisted treatment id', () => {
  test('suffixed mastitis treatment id is reported as the blocker', () => {
    const herd: HerdState = {
      id: 'H-WD-1',
      speciesId: 'layer',
      head: 10,
      valueCents: 100_000,
    };
    const blocked = saleGateForHerd(
      herd,
      [
        {
          id: 'TRT-H-WD-1-0-mastitis:0:1:morning',
          groupId: 'H-WD-1',
          startedTick: 0,
          withdrawalTicks: 48,
        },
      ],
      12,
    );
    expect(blocked.code).toBe('WITHDRAWAL_BLOCKED');
    expect(blocked.blockingTreatmentId).toBe(
      'TRT-H-WD-1-0-mastitis:0:1:morning',
    );
  });
});
