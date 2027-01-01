/** Regression coverage for the id-uniqueness extra-readiness findings F1-F8. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { nextMachineId, parseId } from '../../../src/farmbench/core/ids.ts';
import { applyEffects } from '../../../src/farmbench/engine/effects.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { machineryLeaseNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { returnExpiredLeasedMachines } from '../../../src/farmbench/engine/machinery-lease.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  assertStateInvariants,
  assertSummaryInvariants,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const baseState = buildStartingState(catalog);

// @lat: [[unit-engine#Engine unit tests#id-allocator-high-water]]
describe('id-uniqueness report regressions', () => {
  test('F1/F8: emit derives a stable event-key notice id and never duplicates a gap', () => {
    const state: FarmState = {
      ...baseState,
      notices: [
        {
          id: 'NOTICE-000001',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          code: 'A',
          message: 'a',
        },
        {
          id: 'NOTICE-000003',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          code: 'C',
          message: 'c',
        },
      ],
    };
    const next = applyEffects(state, [
      { type: 'emit', code: 'B', message: 'b' },
    ]);
    expect(next.notices.map((notice) => notice.id)).toEqual([
      'NOTICE-000001',
      'NOTICE-000003',
      'NOTICE-B-0-1',
    ]);
    expect(new Set(next.notices.map((notice) => notice.id)).size).toBe(3);
    // A second emit on the same day suffixes instead of colliding.
    const twice = applyEffects(next, [
      { type: 'emit', code: 'B', message: 'b again' },
    ]);
    expect(twice.notices.map((notice) => notice.id)).toContain(
      'NOTICE-B-0-1-2',
    );
    assertStateInvariants(twice);
  });

  test('F2/F3: machine ids are canonical and clear the persisted high-water', () => {
    expect(nextMachineId({ machinery: { machines: [] } })).toBe('M-001');
    expect(
      nextMachineId({
        machinery: { machines: [] },
        extendedSystems: { machineIdHighWater: 4 },
      }),
    ).toBe('M-005');
    expect(
      nextMachineId({
        machinery: { machines: [] },
        notices: [
          {
            id: 'NOTICE-LEASE-EXPIRED-0-1-M-004',
            message: 'Leased machine M-004 returned at expiry',
          },
        ],
      }),
    ).toBe('M-005');
    expect(parseId('machine', 'M-001')).toBe('M-001');
    expect(() => parseId('machine', 'M-1')).toThrow();
  });

  test('F3: buy_machine and hire_worker mint canonical PREFIX-### ids', async () => {
    const session = createSession(await createRun({ seed: 'id-canonical' }));
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'skid_loader_bucket',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const machineId = (bought.data as { machineId: string }).machineId;
    expect(machineId).toBe('M-001');
    expect(parseId('machine', machineId)).toBe('M-001');

    const hired = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 0.9,
    });
    expect(hired.code).toBe('OK');
    const workerId =
      (hired.data as { workerId?: string; id?: string }).workerId ??
      (hired.data as { id?: string }).id;
    expect(workerId).toBe('W-001');
    expect(session.run.state.extendedSystems?.machineIdHighWater).toBe(1);
  });

  test('F4: selling a herd to zero removes the row and re-buying mints a fresh id', async () => {
    const session = createSession(await createRun({ seed: 'id-herd-pivot' }));
    const sold = await invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId: 'H-001',
      head: 60,
    });
    expect(sold.code).toBe('OK');
    expect(session.run.state.livestock).toHaveLength(0);
    expect(session.run.state.extendedSystems?.herdIdHighWater).toBe(1);

    const rebought = await invokeTool(session, 'buy_livestock', {
      species: 'layer',
      head: 60,
    });
    expect(rebought.code).toBe('OK');
    expect((rebought.data as { herdId: string }).herdId).toBe('H-002');
    assertStateInvariants(session.run.state);
  });

  test('F5: lease expiry cleans scheduled payments in both shared paths', () => {
    const machine = baseState.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const leased: FarmState = {
      ...baseState,
      machinery: {
        machines: [
          {
            ...machine,
            machineId: 'M-001',
            leased: true,
            leaseExpiryYearIndex: 0,
            leaseExpiryDay: 1,
          },
        ],
      },
      scheduled: [
        {
          id: 'LEASE-M-001-2',
          dueDay: 31,
          dueYearIndex: 0,
          kind: 'lease_payment',
          amountCents: 100,
          productId: 'M-001',
          quantity: 2,
          unit: 'month',
        },
      ],
    };
    const clock = {
      ...leased.clock,
      yearIndex: 0,
      day: 2,
      phase: 'night' as const,
    };
    const returned = returnExpiredLeasedMachines(leased, clock);
    expect(returned.expiredMachineIds).toEqual(['M-001']);
    expect(returned.state.machinery.machines).toHaveLength(0);
    expect(returned.state.scheduled).toHaveLength(0);

    const night = machineryLeaseNight(leased, {
      clock,
      seed: 'lease',
      inspectionProbability: 0,
    } as never);
    expect(night.machinery.machines).toHaveLength(0);
    expect(night.scheduled).toHaveLength(0);
    expect(night.notices.some((notice) => notice.code === 'LEASE_RETURN')).toBe(
      true,
    );
  });

  test('F6/F7: cross-collection collisions and duplicates fail the summary tier', () => {
    const collision: FarmState = {
      ...baseState,
      labour: {
        workers: [{ id: 'F-001' } as never],
        wagesPayableCents: 0,
      },
    };
    expect(() => assertStateInvariants(collision)).toThrow(/cross-collection/);
    expect(() => assertSummaryInvariants(collision)).toThrow(
      /cross-collection/,
    );
    const herd = baseState.livestock[0];
    if (herd === undefined) throw new Error('missing opening herd');
    const duplicate: FarmState = {
      ...baseState,
      livestock: [herd, { ...herd, head: 1 }],
    };
    expect(() => assertSummaryInvariants(duplicate)).toThrow(
      /duplicate herd IDs/,
    );
  });
});
