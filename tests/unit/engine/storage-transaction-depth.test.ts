/** Storage/silo + transaction follow-ups: silo proposal, overflow haul, lien memo, defect reveals. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  INSPECTION_DEFECT_DOCKAGE_SHARE,
  inspectionDefectReveal,
} from '../../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  SILO_HEATING_EVENT_PROPOSAL,
  siloHeatingRiskLots,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import {
  describeLienLock,
  LIEN_LOCK_MODE,
} from '../../../src/farmbench/engine/transaction-friction.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Evening-phase session for M/A/E tools. */
function eveningSession(run: Awaited<ReturnType<typeof createRun>>) {
  return createSession({
    ...run,
    state: { ...run.state, clock: { ...run.state.clock, phase: 'evening' } },
  });
}

// @lat: [[unit-engine#Engine unit tests#silo_heating event proposal]]
describe('silo_heating event proposal', () => {
  test('risk lots are the warm wet long-held ones', () => {
    expect(
      siloHeatingRiskLots(
        [
          { id: 'hot', moisturePct: 22, wetHoldingHours: 30 },
          { id: 'dry', moisturePct: 14, wetHoldingHours: 100 },
          { id: 'short', moisturePct: 22, wetHoldingHours: 2 },
          { id: 'unknown', wetHoldingHours: 100 },
        ],
        25,
      ),
    ).toEqual(['hot']);
    expect(siloHeatingRiskLots([], 25)).toEqual([]);
  });

  test('proposal thresholds match the risk predicate', () => {
    expect(SILO_HEATING_EVENT_PROPOSAL.catalogRow.id).toBe('silo_heating');
    expect(SILO_HEATING_EVENT_PROPOSAL.catalogRow.trigger).toBe('storage');
    expect(SILO_HEATING_EVENT_PROPOSAL.rollRule.moisturePctAbove).toBe(20);
    expect(SILO_HEATING_EVENT_PROPOSAL.rollRule.temperatureCAbove).toBe(20);
    expect(SILO_HEATING_EVENT_PROPOSAL.rollRule.holdingHoursAbove).toBe(24);
    expect(SILO_HEATING_EVENT_PROPOSAL.determinismNote.length).toBeGreaterThan(
      0,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#overflow move carries the haul plan]]
describe('overflow move carries the haul plan', () => {
  /** State with a full 100-bu bin and a 60-bu lot outside it. */
  function overflowState(run: FarmState): FarmState {
    return {
      ...run,
      clock: { ...run.clock, phase: 'morning' },
      market: { pricesCents: { corn: 500 } },
      structures: [
        {
          id: 'BIN-1',
          name: 'Test bin',
          capacity: 100,
          capacityUnit: 'bu',
          condition: 1,
          resaleValueCents: 10_000,
        },
      ],
      inventory: [
        {
          id: 'L-FULL',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          storageStructureId: 'BIN-1',
        },
        {
          id: 'L-OVER',
          productId: 'corn',
          quantity: 60,
          unit: 'bu',
          valueCents: 30_000,
          moisturePct: 16,
        },
      ],
    };
  }

  test('UNSAFE_STORAGE refuses and prices the overflow haul', async () => {
    const session = eveningSession(await createRun({ seed: 'overflow-haul' }));
    session.run = {
      ...session.run,
      state: overflowState(session.run.state),
    };
    const moved = await invokeTool(session, 'manage_storage', {
      action: 'move',
      lotId: 'L-OVER',
      structureId: 'BIN-1',
    });
    expect(moved.code).toBe('UNSAFE_STORAGE');
    const haul = (moved.data as Record<string, unknown>)['overflowHaul'] as {
      overflowBu: number;
      truckLoads: number;
      freightCents: number;
      suggestedDest: string;
      rankedDestinations: unknown[];
    };
    expect(haul.overflowBu).toBe(60);
    expect(haul.truckLoads).toBe(1);
    expect(haul.freightCents).toBeGreaterThan(0);
    expect(haul.suggestedDest.length).toBeGreaterThan(0);
    expect(haul.rankedDestinations.length).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#lien-lock mechanism]]
describe('lien-lock mechanism', () => {
  test('memo only at automatic settlement, enforced at sale tools', () => {
    expect(LIEN_LOCK_MODE).toBe('memo_only');
    const lock = describeLienLock();
    expect(lock.mode).toBe('memo_only');
    expect(lock.enforced).toBe(true);
    expect(lock.rationale.length).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#inspection-defect reveals]]
describe('inspection-defect reveals', () => {
  test('defect rate scales with moisture, holding and cracks', () => {
    const clean = inspectionDefectReveal({
      lotId: 'L-1',
      quantityBu: 100,
      priceCentsPerBu: 500,
      moisturePct: 14,
      seed: 'defect-rate',
      day: 200,
    });
    expect(clean.defectRate).toBe(0.03);
    const wet = inspectionDefectReveal({
      lotId: 'L-1',
      quantityBu: 100,
      priceCentsPerBu: 500,
      moisturePct: 20,
      wetHoldingHours: 50,
      crackedGrainPct: 0.1,
      seed: 'defect-rate',
      day: 200,
    });
    expect(wet.defectRate).toBeGreaterThan(clean.defectRate);
    expect(wet.defectRate).toBeLessThanOrEqual(0.5);
  });

  test('revealed dockage is the provisional share; hidden lots pay nothing', () => {
    let revealed: ReturnType<typeof inspectionDefectReveal> | null = null;
    let hidden: ReturnType<typeof inspectionDefectReveal> | null = null;
    for (let i = 0; i < 100; i += 1) {
      const candidate = inspectionDefectReveal({
        lotId: `L-${i}`,
        quantityBu: 100,
        priceCentsPerBu: 500,
        moisturePct: 22,
        wetHoldingHours: 60,
        crackedGrainPct: 0.2,
        seed: `defect-scan-${i}`,
        day: 200,
      });
      if (candidate.revealed && revealed === null) revealed = candidate;
      if (!candidate.revealed && hidden === null) hidden = candidate;
      if (revealed !== null && hidden !== null) break;
    }
    expect(revealed).not.toBeNull();
    expect(hidden).not.toBeNull();
    expect(revealed?.dockageCents).toBe(
      Math.round(100 * 500 * INSPECTION_DEFECT_DOCKAGE_SHARE),
    );
    expect(hidden?.dockageCents).toBe(0);
  });

  test('settle_elevator without inspect prices exactly as before', async () => {
    const session = eveningSession(
      await createRun({ seed: 'settle-no-inspect' }),
    );
    const lot = {
      id: 'L-SETTLE-NI',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        market: { pricesCents: { corn: 500 } },
        inventory: [...session.run.state.inventory, lot],
      },
    };
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: 'L-SETTLE-NI',
    });
    expect(res.code).toBe('OK');
    expect(
      (res.data as Record<string, unknown>)['inspectionDefect'],
    ).toBeUndefined();
  });

  test('inspect=true can only downgrade and files a notice on reveal', async () => {
    let revealedSession: FarmState | null = null;
    let revealedData: Record<string, unknown> | null = null;
    for (let i = 0; i < 100; i += 1) {
      const session = eveningSession(
        await createRun({ seed: `settle-inspect-${i}` }),
      );
      const lot = {
        id: 'L-SETTLE-I',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 50_000,
        grade: 'US No. 1',
        moisturePct: 22,
        wetHoldingHours: 60,
        storageStructureId: 'elevator',
      };
      session.run = {
        ...session.run,
        state: {
          ...session.run.state,
          market: { pricesCents: { corn: 500 } },
          inventory: [...session.run.state.inventory, lot],
        },
      };
      const res = await invokeTool(session, 'settle_elevator', {
        lotId: 'L-SETTLE-I',
        inspect: true,
      });
      expect(res.code).toBe('OK');
      const data = res.data as Record<string, unknown>;
      const defect = data['inspectionDefect'] as {
        revealed: boolean;
        dockageCents: number;
      };
      expect(defect).toBeDefined();
      if (defect.revealed) {
        revealedSession = session.run.state;
        revealedData = data;
        break;
      }
    }
    expect(revealedData).not.toBeNull();
    const lines = (revealedData?.['ticketLines'] ?? []) as {
      label: string;
      amountCents: number;
    }[];
    expect(lines.some((line) => line.label === 'inspection_defect')).toBe(true);
    expect(
      (revealedSession as unknown as FarmState).notices.some(
        (notice) => notice.code === 'INSPECTION_DEFECT',
      ),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(INSPECTION_DEFECT_DOCKAGE_SHARE).not.toBeAny();
expectTypeOf(LIEN_LOCK_MODE).not.toBeAny();
expectTypeOf(SILO_HEATING_EVENT_PROPOSAL).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(describeLienLock).not.toBeAny();
expectTypeOf(inspectionDefectReveal).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(siloHeatingRiskLots).not.toBeAny();
