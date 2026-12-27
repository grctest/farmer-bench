import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../farmbench/engine/scenario.ts';
import { grainStorageView } from '../../../farmbench/engine/observe-views-slices.ts';
import type { FarmState } from '../../../farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r26b-agent1]]
describe('storage structure lot ids', () => {
  test('publishes the lots assigned to each bin', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      structures: [
        {
          id: 'BIN-1',
          name: 'North bin',
          capacity: 1000,
          capacityUnit: 'bu',
          condition: 90,
          resaleValueCents: 100_000,
        },
      ],
      inventory: [
        ...base.inventory.filter(
          (lot) => lot.storageStructureId !== 'BIN-1' && lot.id !== 'LOT-1',
        ),
        {
          id: 'LOT-1',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          storageStructureId: 'BIN-1',
        },
      ],
    };
    const view = grainStorageView(state);
    expect(view.structures[0]?.lotIds).toEqual(['LOT-1']);
  });
});

import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r26b-agent1',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('winter wheat harvest horizon notice', () => {
  test('a next-crop-year harvest publishes harvestHorizonNotice on the field', async () => {
    const run = await createRun({ seed: 'r26b-horizon' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('expected a field');
    Object.assign(field, {
      cropStand: {
        ...(field.cropStand ?? {}),
        cropId: 'winter_wheat',
        stage: 'vegetative',
        gddAccrued: 100,
        gddTarget: 1800,
      },
    });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const row = context.fields.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as Record<string, unknown>)['id'] === field.id,
    ) as Record<string, unknown> | undefined;
    const notice = row?.['harvestHorizonNotice'] as
      | { code?: string; requiredAbsoluteDay?: number }
      | undefined;
    expect(notice?.code).toBe('HARVEST_OUTSIDE_HORIZON');
    expect(notice?.requiredAbsoluteDay ?? 0).toBeGreaterThan(365);
  });
});

describe('crop seed population band', () => {
  test('the crop catalog rows carry the engine seed-population band', async () => {
    const run = await createRun({ seed: 'r26b-seed-pop' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const corn = context.crops.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as Record<string, unknown>)['cropId'] === 'corn',
    ) as Record<string, unknown> | undefined;
    const population = corn?.['seedPopulation'] as
      | {
          band?: {
            minSeedsPerAcre?: number;
            maxSeedsPerAcre?: number;
            basis?: string;
          };
          accepted?: boolean;
        }
      | undefined;
    expect(population?.band?.minSeedsPerAcre ?? 0).toBeGreaterThan(0);
    expect(population?.band?.maxSeedsPerAcre ?? 0).toBeGreaterThan(
      population?.band?.minSeedsPerAcre ?? 0,
    );
    expect(population?.accepted).toBe(true);
  });
});

describe('bin entry safety checklist', () => {
  test('the storage view publishes the state-derived confined-space gates', () => {
    const base = buildStartingState(catalog);
    const view = grainStorageView(base);
    expect(view.binEntrySafety?.safeOxygenPct).toBe(21);
    expect(typeof view.binEntrySafety?.oxygenPct).toBe('number');
    expect(typeof view.binEntrySafety?.harnessUsed).toBe('boolean');
    expect(typeof view.binEntrySafety?.standbyObserver).toBe('boolean');
  });
});

describe('storage desk bin entry safety mapping', () => {
  test('passes the checklist through to the storage desk view', async () => {
    const run = await createRun({ seed: 'r26b-bin-entry' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const safety = context.desks?.storage?.binEntrySafety;
    expect(safety?.safeOxygenPct).toBe(21);
  });
});

describe('aeration air equilibrium', () => {
  test('publishes the equilibrium moisture for the last aeration air', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      structures: [
        {
          id: 'BIN-2',
          name: 'South bin',
          capacity: 1000,
          capacityUnit: 'bu',
          condition: 90,
          resaleValueCents: 100_000,
        },
      ],
      inventory: [
        ...base.inventory.filter(
          (lot) => lot.storageStructureId !== 'BIN-2' && lot.id !== 'LOT-2',
        ),
        {
          id: 'LOT-2',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          storageStructureId: 'BIN-2',
          lastAerationAir: { airTemperatureC: 10, relativeHumidityPct: 70 },
        },
      ],
    };
    const view = grainStorageView(state);
    const lot = view.lots.find((entry) => entry.lotId === 'LOT-2');
    expect(lot?.aerationAirEquilibriumPct).toBe(16.8);
  });
});
