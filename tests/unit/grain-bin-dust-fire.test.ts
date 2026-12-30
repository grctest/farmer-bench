import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { clearWetClockIfDry } from '../../src/farmbench/engine/drying.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const seed = '1';

async function runWithLot(wetHoldingHours: number, day = 250) {
  const run = await createRun({ seed });
  const state: FarmState = {
    ...run.state,
    clock: { ...run.state.clock, day, phase: 'morning', ticks: (day - 1) * 4 },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-TEST',
        name: 'Test bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      {
        id: 'LOT-WET',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 22,
        grade: 'US No. 1',
        storageStructureId: 'BIN-TEST',
        grainTemperatureC: 30,
        wetHoldingHours,
        wetHoldingLimitHours: 72,
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          moisturePct: 22,
          storedYearIndex: 0,
          storedDay: day,
          storageLossPct: 0,
        },
      },
    ] as FarmState['inventory'],
  };
  return { run, state };
}

async function staffedSession(state: FarmState) {
  const run = await createRun({ seed });
  const session = createSession({ ...run, state });
  const ppe = await invokeTool(session, 'buy_ppe', {
    ppeId: 'fall_harness',
    quantity: 1,
  });
  const hire = await invokeTool(session, 'hire_worker', {
    role: 'operator',
    skill: 1.0,
    workerId: 'W-BIN',
    hourlyWageCents: 2000,
  });
  const workerId = (hire.data as { workerId?: string })?.workerId ?? 'W-BIN';
  const observer = await invokeTool(session, 'manage_storage', {
    action: 'assign_bin_observer',
    workerId,
  });
  expect(ppe.code).toBe('OK');
  expect(observer.code).toBe('OK');
  return session;
}

describe('grain-bin dust-fire readiness fixes', () => {
  test('F-01: clearing the wet clock omits the keys and dry succeeds', async () => {
    const { state } = await runWithLot(48);
    const lot = state.inventory[0];
    if (lot === undefined) throw new Error('test lot missing');
    const cleared = clearWetClockIfDry(lot, 14);
    expect(Object.hasOwn(cleared, 'wetHoldingHours')).toBe(false);
    expect(Object.hasOwn(cleared, 'wetHoldingLimitHours')).toBe(false);

    const run = await createRun({ seed });
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-WET',
      targetMoisturePct: 15,
    });
    expect(result.code).toBe('OK');
  });

  test('F-02: manage_storage enter_bin refusal is logged instead of a harness error', async () => {
    const { run, state } = await runWithLot(12);
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'manage_storage', {
      action: 'enter_bin',
      lotId: 'LOT-WET',
    });
    expect(result.code).toBe('ENTRY_DENIED');
    const current = session.run.state;
    expect(
      current.extendedSystems?.binEntries?.some(
        (entry) => entry.lotId === 'LOT-WET' && entry.allowed === false,
      ),
    ).toBe(true);
    expect(current.notices.some((n) => n.code === 'BIN_ENTRY_DENIED')).toBe(
      true,
    );
  });

  test('F-03: bin_entry also enforces the structure dust-load refusal', async () => {
    const { state } = await runWithLot(48);
    const session = await staffedSession(state);
    const result = await invokeTool(session, 'bin_entry', {
      lotId: 'LOT-WET',
    });
    expect(result.code).toBe('ENTRY_DENIED');
    const lot = session.run.state.inventory.find((l) => l.id === 'LOT-WET');
    expect(lot?.quantity).toBe(1_000);
    expect(lot?.valueCents).toBe(500_000);
    expect(lot?.grade).toBe('US No. 1');
  });

  test('F-04/F-06: observation dust risk uses grain temperature and exposes dust load', async () => {
    const { run, state } = await runWithLot(48);
    const session = createSession({ ...run, state });
    const safety = await invokeTool(session, 'get_bin_safety_status', {
      lotId: 'LOT-WET',
    });
    const lotRow = (safety.data as { lots: { dustLoadPct?: number }[] })
      .lots[0];
    expect(lotRow?.dustLoadPct).toBe(63);
    const observation = await invokeTool(session, 'get_observation', {});
    const rows = (
      observation.data as {
        infrastructure: {
          binDustRisk: {
            lotId: string;
            riskIndex: number;
            lossRisk: boolean;
          }[];
        };
      }
    ).infrastructure.binDustRisk;
    const row = rows.find((item) => item.lotId === 'LOT-WET');
    expect(row?.riskIndex).toBe(100);
    expect(row?.lossRisk).toBe(true);
  });

  test('F-05: probe_bin writes a persisted oxygen reading', async () => {
    const { state } = await runWithLot(48);
    const session = await staffedSession(state);
    const probe = await invokeTool(session, 'manage_storage', {
      action: 'probe_bin',
      structureId: 'BIN-TEST',
    });
    expect(probe.code).toBe('OK');
    const safety = await invokeTool(session, 'get_bin_safety_status', {
      lotId: 'LOT-WET',
    });
    const entrySafety = (
      safety.data as {
        entrySafety: { oxygenPct: number; oxygenSource: string };
      }
    ).entrySafety;
    expect(entrySafety.oxygenSource).toBe('persisted_probe');
    expect(entrySafety.oxygenPct).toBeLessThan(19.5);
  });

  test('F-07: nextDaySpoilagePct is zero for a dry lot', async () => {
    const { run, state } = await runWithLot(0);
    const dryState: FarmState = {
      ...state,
      inventory: state.inventory.map((lot) => {
        const { wetHoldingHours: _w, wetHoldingLimitHours: _l, ...rest } = lot;
        return { ...rest, moisturePct: 14 };
      }),
    };
    const session = createSession({ ...run, state: dryState });
    const status = await invokeTool(session, 'get_storage_status', {
      lotId: 'LOT-WET',
    });
    const row = (status.data as { lots: { nextDaySpoilagePct: number }[] })
      .lots[0];
    expect(row?.nextDaySpoilagePct).toBe(0);
  });

  test('F-08: high-risk entry charges exactly 10% of value', async () => {
    const { state } = await runWithLot(24);
    const session = await staffedSession(state);
    const result = await invokeTool(session, 'manage_storage', {
      action: 'enter_bin',
      lotId: 'LOT-WET',
    });
    expect(result.code).toBe('OK');
    const lot = session.run.state.inventory.find((l) => l.id === 'LOT-WET');
    expect(lot?.quantity).toBe(980);
    expect(lot?.valueCents).toBe(450_000);
    expect(lot?.grade).toBe('smoke_damaged');
  });
});
