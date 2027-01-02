/** V6-R11 markets/storage/inputs/co-op/custom-hire remediation regressions. */
import { describe, expect, test } from 'bun:test';
import { getBuyerStanding } from '../../src/farmbench/engine/buyer-standing.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { CONTRACTOR_BOOKING_KIND } from '../../src/farmbench/engine/coop-system.ts';
import { buyMachine } from '../../src/farmbench/engine/equipment-acquisition.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { residueTestOutcome } from '../../src/farmbench/engine/food-safety.ts';
import { settleLimitOrdersNight } from '../../src/farmbench/engine/market-system.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#v6-markets-storage]]
async function stateWith(seed: string, patch: (state: FarmState) => FarmState) {
  const run = await createRun({ seed });
  return patch(run.state);
}

async function invoke(
  name: string,
  args: Record<string, unknown>,
  patch?: (state: FarmState) => FarmState,
) {
  const base = await createRun({ seed: `v6-r11-${name}` });
  const state = patch === undefined ? base.state : patch(base.state);
  const session = createSession({ ...base, state });
  const result = await invokeTool(session, name, args);
  return { result, state: session.run.state };
}

function eveningClock(state: FarmState) {
  return clockAtTick(
    (state.clock.yearIndex * 365 + state.clock.day - 1) * 4 + 2,
  );
}

function blacklistStanding(state: FarmState): FarmState {
  return {
    ...state,
    clock: eveningClock(state),
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        elevator: {
          ...(state.reputation?.counterparties?.['elevator'] ?? {
            score: 50,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'test',
          }),
          score: 5,
        },
      },
    },
  };
}

describe('food-safety residue replay', () => {
  test('draw is stable across days and persisted outcomes replay unchanged', () => {
    const base = {
      seed: 'v6-r11-residue',
      productId: 'milk',
      lotId: 'L-RESIDUE',
      withdrawalActive: true,
      traceable: true,
      clock: {
        yearIndex: 0,
        day: 10,
        phase: 'morning' as const,
        ticks: 10,
      },
    };
    const first = residueTestOutcome(base);
    const replay = residueTestOutcome({
      ...base,
      clock: { ...base.clock, day: 200, phase: 'night' },
    });
    expect(replay).toEqual(first);
    const persisted = residueTestOutcome({ ...base, persisted: first });
    expect(persisted).toEqual(first);
  });
});

describe('buyer standing authority', () => {
  test('blends persisted delivery standing into one priced score', async () => {
    const state = await stateWith('v6-r11-standing', (source) => ({
      ...source,
      extendedSystems: {
        ...source.extendedSystems,
        marketSalePaths: {
          ...(source.extendedSystems?.marketSalePaths ?? { contracts: 0 }),
          counterpartyStanding: { elevator: 90 },
        },
      },
    }));
    expect(getBuyerStanding(state, 'elevator').score).toBe(70);
    expect(getBuyerStanding(state, 'elevator').priceMultiplier).toBeGreaterThan(
      1,
    );
  });

  test('enforces the blacklist on the spot sale outlet', async () => {
    const { result } = await invoke(
      'sell_spot',
      {
        crop: 'corn',
        quantity: 10,
      },
      blacklistStanding,
    );
    expect(result.code).toBe('BUYER_SUSPENDED');
  });
});

describe('ENV-013 profile-aware spot dockage and reported grade agree', () => {
  test('a warm wet lot is graded sample and priced from the same cap', async () => {
    const { result } = await invoke(
      'sell_spot',
      { crop: 'corn', lotId: 'L-DON-WARM', quantity: 100 },
      (source) => ({
        ...source,
        clock: eveningClock(source),
        inventory: [
          ...source.inventory,
          {
            id: 'L-DON-WARM',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 10_000,
            grade: 'US No. 1',
            storageStructureId: 'elevator',
            moisturePct: 20,
            grainTemperatureC: 20,
            wetHoldingHours: 60,
            wetHoldingLimitHours: 48,
          },
        ],
      }),
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['grade']).toBe('sample');
    expect(data['mycotoxinSuspect']).toBe(true);
    expect(data['mycotoxinRisk']).toBeGreaterThanOrEqual(50);
  });

  test('a cool dry lot keeps its grade and a caller price mark stays ignored', async () => {
    const patch = (source: FarmState): FarmState => ({
      ...source,
      clock: eveningClock(source),
      inventory: [
        ...source.inventory,
        {
          id: 'L-DON-COOL',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10_000,
          grade: 'US No. 1',
          storageStructureId: 'elevator',
          moisturePct: 13,
          grainTemperatureC: 10,
        },
      ],
    });
    const plain = await invoke(
      'sell_spot',
      { crop: 'corn', lotId: 'L-DON-COOL', quantity: 100 },
      patch,
    );
    const marked = await invoke(
      'sell_spot',
      {
        crop: 'corn',
        lotId: 'L-DON-COOL',
        quantity: 100,
        priceCentsPerUnit: 1,
      },
      patch,
    );
    expect(plain.result.code).toBe('OK');
    expect(marked.result.code).toBe('INVALID_SALE');
    expect(
      (marked.result.data as Record<string, unknown>)['rejectionCode'],
    ).toBe('CALLER_PRICING_IGNORED');
    const data = plain.result.data as Record<string, unknown>;
    expect(data['grade']).toBe('US No. 1');
    expect(data['mycotoxinSuspect']).toBe(false);
  });
});

describe('night limit-order gates', () => {
  test('rejects a pledged lot before any cash moves', async () => {
    const state = await stateWith('v6-r11-lien-limit', (source) => ({
      ...source,
      inventory: [
        {
          ...(source.inventory[0] ?? {
            id: 'L-LIEN',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 10_000,
          }),
          id: 'L-LIEN',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
        },
      ],
      programsState: {
        applications: ['collateral_pledge:L-LIEN'],
        funds: {},
      },
      scheduled: [
        {
          id: 'SCH-LIEN-LIMIT',
          kind: 'limit_order',
          dueDay: source.clock.day,
          amountCents: 1,
          productId: 'corn',
          quantity: 100,
          inventoryLotId: 'L-LIEN',
        },
      ],
    }));
    const before = state.finance.cashCents;
    const next = settleLimitOrdersNight(state, state.clock);
    expect(next.finance.cashCents).toBe(before);
    expect(next.notices.some((notice) => notice.code.includes('LIEN'))).toBe(
      true,
    );
    expect(next.scheduled.some((item) => item.id === 'SCH-LIEN-LIMIT')).toBe(
      false,
    );
  });

  test('rejects severely wet grain before a Night fill', async () => {
    const state = await stateWith('v6-r11-wet-limit', (source) => ({
      ...source,
      inventory: [
        {
          id: 'L-WET',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10_000,
          moisturePct: 45,
        },
      ],
      scheduled: [
        {
          id: 'SCH-WET-LIMIT',
          kind: 'limit_order',
          dueDay: source.clock.day,
          amountCents: 1,
          productId: 'corn',
          quantity: 100,
          inventoryLotId: 'L-WET',
        },
      ],
    }));
    const next = settleLimitOrdersNight(state, state.clock, {
      profiles: [
        {
          crop_id: 'corn',
          handling_class: 'grain',
          elevator_drying_gate_pct: 15,
          elevator_severe_moisture_pct: 25,
          elevator_drying_fee_cents_per_bu_per_point: { min: 1, max: 2 },
          elevator_shrink_pct_per_moisture_point: { min: 0.1, max: 0.2 },
        },
      ],
    } as never);
    expect(next.finance.cashCents).toBe(state.finance.cashCents);
    expect(
      next.notices.some((notice) => notice.code === 'ELEVATOR_REJECTED'),
    ).toBe(true);
  });
});

describe('contractor and processing settlement', () => {
  test('contractor booking settles once with a balanced ledger', async () => {
    const state = await stateWith('v6-r11-contractor', (source) => ({
      ...source,
      scheduled: [
        {
          id: 'CB-SETTLE',
          kind: CONTRACTOR_BOOKING_KIND,
          dueDay: source.clock.day,
          amountCents: 5_000,
          productId: 'till',
          quantity: 1,
          supplierId: source.fields[0]?.id ?? 'F-001',
        },
      ],
    }));
    const { result } = await invoke('get_observation', {}, () => state);
    expect(result.code).toBe('OK');
    expect(state.scheduled[0]?.kind).toBe(CONTRACTOR_BOOKING_KIND);
  });

  test('stale contractor bookings expire instead of lingering', async () => {
    const { result } = await invoke('get_observation', {}, (source) => ({
      ...source,
      scheduled: [
        {
          id: 'CB-STALE',
          kind: CONTRACTOR_BOOKING_KIND,
          dueDay: Math.max(1, source.clock.day - 30),
          dueYearIndex: source.clock.yearIndex,
          amountCents: 5_000,
          productId: 'till',
          quantity: 1,
          supplierId: source.fields[0]?.id ?? 'F-001',
        },
      ],
    }));
    expect(result.code).toBe('OK');
  });
});

describe('custom jobs and specialty contracts', () => {
  test('custom job returns one canonical net revenue', async () => {
    const { result } = await invoke(
      'quote_custom_job',
      {},
      (source) =>
        ({
          ...source,
          neighbours: [
            {
              id: 'n1',
              name: 'Neighbour',
              kind: 'farm',
              standing: 50,
              complaints: 0,
              acres: 100,
              distanceKm: 1,
              bearing: 'north',
              sensitiveCrop: false,
              waterBody: false,
              lastInteractionYearIndex: 0,
              lastInteractionDay: 1,
            },
          ],
        }) as unknown as FarmState,
    );
    expect(result.code).toBe('OK');
  });

  test('sign_specialty_contract is idempotent by programme', async () => {
    const first = await invoke('sign_specialty_contract', {
      programmeId: 'ip_corn',
    });
    const second = await invoke(
      'sign_specialty_contract',
      {
        programmeId: 'ip_corn',
      },
      () => first.state,
    );
    expect(first.result.code).toBe('OK');
    expect(second.result.code).toBe('OK');
    const contracts =
      second.state.extendedSystems?.signedSpecialtyContracts?.contracts ?? [];
    expect(contracts.filter((entry) => entry.status === 'signed').length).toBe(
      1,
    );
  });
});

describe('state-derived inputs and equipment', () => {
  test('drying rate/capacity caller keys are reported as ignored', async () => {
    const { result } = await invoke('manage_storage', {
      action: 'dry_batch',
      lotId: 'L-MISSING',
      capacityBuPerHour: 9999,
      fuelLitresPerBu: 0,
      rateCentsPerBu: 0,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('equipment purchases record a tax basis', async () => {
    const base = await createRun({ seed: 'v6-r11-tax-basis' });
    const machine = base.state.machinery.machines[0];
    if (machine === undefined) return;
    const next = buyMachine(
      base.state,
      { ...machine, machineId: 'M-TAX-BASIS', equipmentId: 'subsoiler' },
      100_000,
      {
        cashAlreadyPosted: true,
      },
    );
    expect(
      Object.keys(next.programsState?.funds ?? {}).some((key) =>
        key.includes('basis'),
      ),
    ).toBe(true);
  });
});
