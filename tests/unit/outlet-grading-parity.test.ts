/** Outlet-grading-arbitrage parity regressions (prompt_results/testing-readiness/outlet-grading-arbitrage-farmer). */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { recordTreatment } from '../../src/farmbench/engine/livestock-health.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../src/farmbench/runner/dispatcher.ts';
import { cropSaleRedirectFor } from '../../src/farmbench/tools/registry/market-sale-redirect.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

type Lot = FarmState['inventory'][number];

const DAY = 300;
const TICKS = (DAY - 1) * 4 + 2;

async function stage(lots: readonly Lot[]): Promise<ToolSession> {
  const session = createSession(await createRun({ seed: '1' }));
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: {
        ...session.run.state.clock,
        day: DAY,
        phase: 'evening',
        ticks: TICKS,
      },
      inventory: [...lots],
    },
  };
  return session;
}

function cornLot(overrides: Partial<Lot> = {}): Lot {
  return {
    id: 'L-CORN',
    productId: 'corn',
    quantity: 500,
    unit: 'bu',
    valueCents: 0,
    grade: 'grade_1',
    moisturePct: 15,
    storageStructureId: 'elevator',
    ...overrides,
  } as Lot;
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('F1: sale refusal codes are registered domain rejections', () => {
  test('the outlet refusal codes are known and classified as rejections', () => {
    for (const code of [
      'CROP_QUALITY_REFUSED',
      'NO_CONTRACT',
      'UNSELLABLE_CROP',
      'LOT_BLOCKED',
      'UNIT_MISMATCH',
    ]) {
      expect(isKnownToolCode(code), code).toBe(true);
      expect(isDomainRejectionCode(code), code).toBe(true);
    }
  });
});

describe('F2: the direct channel applies the shared wet-grain dock', () => {
  test('a 22% corn lot is shrunk and charged the drying fee like spot/elevator', async () => {
    const dry = await stage([cornLot({ moisturePct: 15 })]);
    const dryResult = await invokeTool(dry, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 500,
    });
    expect(dryResult.code).toBe('OK');
    const dryData = dataOf(dryResult);
    expect(dryData['dryingFeeCents']).toBe(0);
    expect(dryData['paidQuantity']).toBe(500);

    const wet = await stage([cornLot({ moisturePct: 22 })]);
    const wetResult = await invokeTool(wet, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 500,
    });
    expect(wetResult.code).toBe('OK');
    const wetData = dataOf(wetResult);
    expect(wetData['paidQuantity']).toBeLessThan(500);
    expect(wetData['dryingFeeCents']).toBeGreaterThan(0);
    expect(wetData['dryingService']).toBe(true);
    expect(wetData['scaleShrinkQuantity']).toBeGreaterThan(0);
    expect(wetData['revenueCents'] as number).toBeLessThan(
      dryData['revenueCents'] as number,
    );
  });
});

describe('F4/F5: one settlement-grade authority across outlets', () => {
  test('a co-stored lot grades the same at spot and the elevator', async () => {
    const lots = [
      cornLot({ moisturePct: 15, originStructureId: 'elevator' }),
      cornLot({
        id: 'L-MATE',
        moisturePct: 21,
        originStructureId: 'elevator',
      }),
    ];
    const spot = await stage(lots);
    const spotResult = await invokeTool(spot, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-CORN',
      quantity: 500,
    });
    expect(spotResult.code).toBe('OK');
    expect(dataOf(spotResult)['grade']).toBe('sample');

    const elevator = await stage(lots);
    const elevatorResult = await invokeTool(elevator, 'settle_elevator', {
      lotId: 'L-CORN',
    });
    expect(elevatorResult.code).toBe('OK');
    expect(dataOf(elevatorResult)['grade']).toBe('sample');
  });

  test('a missing-moisture wet-held lot grades sample at every outlet', async () => {
    const missingMoisture = () => {
      const lot = cornLot();
      delete (lot as Record<string, unknown>)['moisturePct'];
      (lot as Record<string, unknown>)['wetHoldingHours'] = 40;
      return lot;
    };
    const spot = await stage([missingMoisture()]);
    const spotResult = await invokeTool(spot, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-CORN',
      quantity: 500,
    });
    expect(spotResult.code).toBe('OK');
    expect(dataOf(spotResult)['grade']).toBe('sample');

    const direct = await stage([missingMoisture()]);
    const directResult = await invokeTool(direct, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 500,
    });
    expect(directResult.code).toBe('OK');
    expect(dataOf(directResult)['grade']).toBe('sample');

    const elevator = await stage([missingMoisture()]);
    const elevatorResult = await invokeTool(elevator, 'settle_elevator', {
      lotId: 'L-CORN',
    });
    expect(elevatorResult.code).toBe('OK');
    expect(dataOf(elevatorResult)['grade']).toBe('sample');
  });
});

describe('F6: unit integrity gates', () => {
  test('the elevator refuses a non-bushel root lot with UNIT_MISMATCH', async () => {
    const session = await stage([
      {
        id: 'L-POT',
        productId: 'potato',
        quantity: 100,
        unit: 'cwt',
        valueCents: 0,
        grade: 'US No. 1',
        storageStructureId: 'elevator',
      } as Lot,
    ]);
    const result = await invokeTool(session, 'settle_elevator', {
      lotId: 'L-POT',
    });
    expect(result.code).toBe('UNIT_MISMATCH');
  });

  test('spot refuses a lot whose unit differs from the catalog quote unit', async () => {
    const session = await stage([
      {
        id: 'L-POT',
        productId: 'potato',
        quantity: 100,
        unit: 'kg',
        valueCents: 0,
        grade: 'US No. 1',
        storageStructureId: 'elevator',
      } as Lot,
    ]);
    const result = await invokeTool(session, 'sell_spot', {
      crop: 'potato',
      lotId: 'L-POT',
      quantity: 100,
    });
    expect(result.code).toBe('UNIT_MISMATCH');
  });

  test('the direct channel refuses a lot whose unit differs from the channel quote unit', async () => {
    const session = await stage([
      {
        id: 'L-POT',
        productId: 'potato',
        quantity: 100,
        unit: 'kg',
        valueCents: 0,
        grade: 'US No. 1',
      } as Lot,
    ]);
    const result = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'potato',
      quantity: 100,
    });
    expect(result.code).toBe('UNIT_MISMATCH');
  });
});

describe('F7: strict-contract crops name the enabling contract tool', () => {
  test('the potato redirect leads with sign_marketing_contract', async () => {
    const session = await stage([
      {
        id: 'L-POT',
        productId: 'potato',
        quantity: 100,
        unit: 'cwt',
        valueCents: 0,
        grade: 'US No. 1',
      } as Lot,
    ]);
    const redirect = cropSaleRedirectFor(session.run.state, 'potato', 'L-POT');
    expect(redirect.redirect).toContain('sign_marketing_contract');
    expect(redirect.redirect).not.toContain('settle_elevator');
  });
});

describe('F8: spot price and grade overrides are reported, never applied', () => {
  test('a caller price override is refused and echoed', async () => {
    const session = await stage([cornLot({ grade: 'sample' })]);
    const result = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-CORN',
      quantity: 500,
      grade: 'grade_1',
      priceCentsPerBu: 9999,
    });
    expect(result.code).toBe('INVALID_SALE');
    const data = dataOf(result);
    expect(data['rejectionCode']).toBe('CALLER_PRICING_IGNORED');
    expect(data['ignoredArgs']).toContain('priceCentsPerBu');
    expect(data['ignoredArgs']).toContain('grade');
  });

  test('a caller grade override is echoed as ignored', async () => {
    const session = await stage([cornLot({ grade: 'sample' })]);
    const result = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'L-CORN',
      quantity: 500,
      grade: 'grade_1',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['grade']).toBe('sample');
    expect(dataOf(result)['ignoredArgs']).toContain('grade');
  });
});

describe('F3: withdrawal holds block the donation outlet', () => {
  test('a withdrawal-active eggs lot is refused by donate and kept in inventory', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const state = session.run.state;
    const herd = state.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('missing layer herd');
    const neighbour = state.neighbours?.find((n) => n.kind === 'food_bank');
    if (neighbour === undefined) throw new Error('missing food bank');
    const treatment = recordTreatment(herd.id, 'antibiotic', TICKS, 48);
    session.run = {
      ...session.run,
      state: {
        ...state,
        clock: { ...state.clock, day: DAY, phase: 'evening', ticks: TICKS },
        livestock: state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? {
                ...candidate,
                treatments: [...(candidate.treatments ?? []), treatment],
              }
            : candidate,
        ),
        inventory: [
          ...state.inventory,
          {
            id: 'L-EGGS-WITHDRAW',
            productId: 'eggs',
            quantity: 24,
            unit: 'dozen',
            valueCents: 0,
            grade: 'free-range A',
            origin: { herdId: herd.id, day: 1, yearIndex: 0 },
          } as unknown as Lot,
        ],
      },
    };
    const result = await invokeTool(session, 'donate', {
      neighbourId: neighbour.id,
      product: 'eggs',
      quantity: 12,
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('WITHDRAWAL_BLOCKED');
    const after = session.run.state.inventory.find(
      (lot) => lot.id === 'L-EGGS-WITHDRAW',
    );
    expect(after?.quantity).toBe(24);
  });
});
