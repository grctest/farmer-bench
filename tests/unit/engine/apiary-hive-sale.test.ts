/** Hive sale settlement: buyer standing prices the hive and withdrawal refuses it. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { sellHiveColony } from '../../../src/farmbench/engine/bees.ts';
import { initialClock } from '../../../src/farmbench/engine/clock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const clock = initialClock();

function hiveState(
  extra: Partial<FarmState['apiary'][number]> = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    apiary: [
      {
        colony: {
          id: 'B-001',
          healthPct: 100,
          population: 20_000,
          honeyKg: 10,
          miteLevel: 0.05,
        },
        valueCents: 25_000,
        ...extra,
      },
    ],
  };
}

// @lat: [[unit-engine#Engine unit tests#hive sale settlement]]
describe('hive sale settlement', () => {
  test('a colony inside a treatment withdrawal is refused', () => {
    const state = hiveState({ honeyWithdrawalUntilTick: clock.ticks + 10 });
    const result = sellHiveColony(state, 'B-001', clock);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('HONEY_WITHDRAWAL_ACTIVE');
    expect(state.apiary).toHaveLength(1);
    expect(state.finance.cashCents).toBe(
      buildStartingState(catalog).finance.cashCents,
    );
  });

  test('a cleared withdrawal sells the hive and removes the colony', () => {
    const state = hiveState({ honeyWithdrawalUntilTick: clock.ticks });
    const result = sellHiveColony(state, 'B-001', clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.amountCents).toBe(state.apiary[0]?.valueCents ?? 0);
    expect(result.state.apiary).toHaveLength(0);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents + result.amountCents,
    );
  });

  test('buyer standing prices the hive and a forged preferred band cannot upgrade it', () => {
    const neutral = sellHiveColony(hiveState(), 'B-001', clock);
    const suspended = sellHiveColony(
      hiveState({
        buyerStanding: { score: 10, band: 'suspended' },
      }),
      'B-001',
      clock,
    );
    const forged = sellHiveColony(
      hiveState({
        buyerStanding: { score: 100, band: 'preferred' },
      }),
      'B-001',
      clock,
    );
    expect(neutral.ok && suspended.ok && forged.ok).toBe(true);
    if (!neutral.ok || !suspended.ok || !forged.ok) return;
    expect(suspended.amountCents).toBeLessThan(neutral.amountCents);
    expect(forged.amountCents).toBe(neutral.amountCents);
  });
});
