/** Regressions for the ambient-humidity aeration farmer report (prompt 52). */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });

/** Acquires the on-farm dryer (GD-01: set_drying_temp/refuel need a built asset). */
async function acquireDryer(
  session: ReturnType<typeof createSession>,
): Promise<void> {
  const built = await invokeTool(session, 'manage_storage', {
    action: 'build_dryer',
  });
  expect(built.code).toBe('OK');
}

function withLot(
  state: FarmState,
  lot: {
    readonly id: string;
    readonly productId?: string;
    readonly moisturePct: number;
    readonly day: number;
    readonly phase?: 'morning' | 'afternoon' | 'evening' | 'night';
    readonly structureId?: string;
  },
): FarmState {
  const phase = lot.phase ?? 'afternoon';
  const phaseIndex = ['morning', 'afternoon', 'evening', 'night'].indexOf(
    phase,
  );
  return {
    ...state,
    clock: {
      ...state.clock,
      day: lot.day,
      phase,
      ticks: (lot.day - 1) * 4 + phaseIndex,
    },
    structures: [
      ...state.structures,
      {
        id: lot.structureId ?? 'BIN-AER',
        name: 'Aeration bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      {
        id: lot.id,
        productId: lot.productId ?? 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: lot.moisturePct,
        grade: 'grade_2',
        storageStructureId: lot.structureId ?? 'BIN-AER',
        storageQuality: {
          cropId: lot.productId ?? 'corn',
          handlingClass: 'grain',
          moisturePct: lot.moisturePct,
          storedYearIndex: 0,
          storedDay: lot.day,
          storageLossPct: 0,
        },
      },
    ],
  };
}

describe('over-ceiling drying is reachable through set_drying_temp', () => {
  test('overCeiling opt-in persists 90 C, damages the lot and docks settlement', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, { id: 'LOT-HOT', moisturePct: 22, day: 250 }),
    });
    await acquireDryer(session);

    const capped = await invokeTool(session, 'manage_storage', {
      action: 'set_drying_temp',
      cropId: 'corn',
      temperatureC: 90,
    });
    expect(capped.code).toBe('OK');
    expect((capped.data as Record<string, unknown>)['airTemperatureC']).toBe(
      60,
    );
    expect((capped.data as Record<string, unknown>)['capped']).toBe(true);
    expect((capped.data as Record<string, unknown>)['overCeiling']).toBe(false);

    const hot = await invokeTool(session, 'manage_storage', {
      action: 'set_drying_temp',
      cropId: 'corn',
      temperatureC: 90,
      overCeiling: true,
    });
    expect(hot.code).toBe('OK');
    expect((hot.data as Record<string, unknown>)['airTemperatureC']).toBe(90);
    expect((hot.data as Record<string, unknown>)['capped']).toBe(false);
    expect((hot.data as Record<string, unknown>)['overCeiling']).toBe(true);
    expect(
      (hot.data as Record<string, unknown>)[
        'predictedHeatDamageShare'
      ] as number,
    ).toBeGreaterThan(0);
    expect((hot.data as Record<string, unknown>)['enablingTool']).toBe(
      'manage_storage',
    );
    expect((hot.data as Record<string, unknown>)['enablingAction']).toBe('dry');

    const dry = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-HOT',
      targetMoisturePct: 15,
    });
    expect(dry.code).toBe('OK');
    expect(
      (dry.data as Record<string, unknown>)['heatDamageShare'] as number,
    ).toBeGreaterThan(0);
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.id === 'LOT-HOT',
    );
    expect(lot?.grade).toBe('heat_damaged');
  });

  test('dry bean keeps its 35 C ceiling and overCeiling reaches its dockage', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, {
        id: 'LOT-BEAN',
        productId: 'dry_bean',
        moisturePct: 22,
        day: 250,
      }),
    });
    await acquireDryer(session);
    const capped = await invokeTool(session, 'manage_storage', {
      action: 'set_drying_temp',
      cropId: 'dry_bean',
      temperatureC: 90,
    });
    expect((capped.data as Record<string, unknown>)['airTemperatureC']).toBe(
      35,
    );
    const over = await invokeTool(session, 'manage_storage', {
      action: 'set_drying_temp',
      cropId: 'dry_bean',
      temperatureC: 45,
      overCeiling: true,
    });
    expect((over.data as Record<string, unknown>)['airTemperatureC']).toBe(45);
    expect((over.data as Record<string, unknown>)['overCeiling']).toBe(true);
    const dry = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-BEAN',
      targetMoisturePct: 15,
    });
    expect(dry.code).toBe('OK');
    expect((dry.data as Record<string, unknown>)['maxDryingAirTempC']).toBe(35);
    expect(
      (dry.data as Record<string, unknown>)['heatDamageShare'] as number,
    ).toBeGreaterThan(0);
  });
});

describe('drying metadata reports honest state', () => {
  test('a fresh farm reports the crop ceiling default and an unmetered tank', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, { id: 'LOT-FRESH', moisturePct: 22, day: 250 }),
    });
    expect(session.run.state.dryer).toBeUndefined();
    const dry = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-FRESH',
      targetMoisturePct: 15,
    });
    expect(dry.code).toBe('OK');
    expect((dry.data as Record<string, unknown>)['dryingTempSource']).toBe(
      'crop_ceiling_default',
    );
    expect((dry.data as Record<string, unknown>)['fuelMetered']).toBe(false);
  });

  test('a persisted setpoint is stamped persisted_dryer_state and metered after refuel', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, { id: 'LOT-MET', moisturePct: 22, day: 250 }),
    });
    await acquireDryer(session);
    await invokeTool(session, 'manage_storage', {
      action: 'set_drying_temp',
      cropId: 'corn',
      temperatureC: 50,
    });
    const refuel = await invokeTool(session, 'manage_storage', {
      action: 'refuel_dryer',
      amountCents: 100_000,
    });
    expect(refuel.code).toBe('OK');
    const dry = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-MET',
      targetMoisturePct: 15,
    });
    expect(dry.code).toBe('OK');
    expect((dry.data as Record<string, unknown>)['dryingTempSource']).toBe(
      'persisted_dryer_state',
    );
    expect((dry.data as Record<string, unknown>)['fuelMetered']).toBe(true);
  });

  test('estimate reports the predicted heat dockage for the persisted setpoint', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, { id: 'LOT-EST', moisturePct: 22, day: 250 }),
    });
    await acquireDryer(session);
    await invokeTool(session, 'manage_storage', {
      action: 'set_drying_temp',
      cropId: 'corn',
      temperatureC: 90,
      overCeiling: true,
    });
    const estimate = await invokeTool(session, 'manage_storage', {
      action: 'estimate',
      cropId: 'corn',
      bushels: 1_000,
      moisturePct: 22,
      maxMoisturePct: 15,
    });
    expect(['OK', 'UNSAFE_STORAGE']).toContain(estimate.code);
    expect(
      (estimate.data as Record<string, unknown>)['dryingAirTemperatureC'],
    ).toBe(90);
    expect(
      (estimate.data as Record<string, unknown>)[
        'predictedHeatDamageShare'
      ] as number,
    ).toBeGreaterThan(0);
  });
});

describe('refuel_dryer is reachable on an opening farm', () => {
  test('refuel requires the acquired dryer then fills the tank', async () => {
    const session = createSession({ ...run });
    expect(session.run.state.dryer).toBeUndefined();
    const refused = await invokeTool(session, 'manage_storage', {
      action: 'refuel_dryer',
      amountCents: 100_000,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(
      (refused.data as Record<string, unknown>)['enablingAction'],
    ).toBe('build_dryer');
    await acquireDryer(session);
    const refuel = await invokeTool(session, 'manage_storage', {
      action: 'refuel_dryer',
      amountCents: 100_000,
    });
    expect(refuel.code).toBe('OK');
    expect(session.run.state.dryer?.id).toBe('dryer-on-farm');
    expect(session.run.state.dryer?.fuelGallonsAvailable).toBeGreaterThan(0);
  });
});

describe('aeration refusals and readouts', () => {
  test('the fan-hour cap names get_storage_status, not repair_machine', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, { id: 'LOT-CAP', moisturePct: 20, day: 143 }),
    });
    const first = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-CAP',
      airflowHours: 24,
    });
    expect(first.code).toBe('OK');
    expect((first.data as Record<string, unknown>)['aerationMode']).toBe(
      'drying',
    );
    const second = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-CAP',
      airflowHours: 12,
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect((second.data as Record<string, unknown>)['enablingTool']).toBe(
      'get_storage_status',
    );
    expect((second.data as Record<string, unknown>)['reason']).toContain(
      'fan-hour cap',
    );
  });

  test('rewetting air is refused without force and charged only when forced', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, { id: 'LOT-WET', moisturePct: 12, day: 276 }),
    });
    const cashBefore = session.run.state.finance.cashCents;
    const refused = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-WET',
      airflowHours: 24,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect((refused.data as Record<string, unknown>)['reason']).toContain(
      'wetter than the lot',
    );
    expect(session.run.state.finance.cashCents).toBe(cashBefore);

    const forced = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-WET',
      airflowHours: 24,
      force: true,
    });
    expect(forced.code).toBe('OK');
    expect((forced.data as Record<string, unknown>)['aerationMode']).toBe(
      'held_rewetting_risk',
    );
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
  });

  test('get_storage_status exposes the persisted aeration stamp', async () => {
    const session = createSession({
      ...run,
      state: withLot(run.state, { id: 'LOT-STAMP', moisturePct: 20, day: 143 }),
    });
    await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-STAMP',
      airflowHours: 24,
    });
    const status = await invokeTool(session, 'get_storage_status', {
      lotId: 'LOT-STAMP',
    });
    expect(status.code).toBe('OK');
    const lot = (status.data as Record<string, unknown>)['lots'] as
      | Record<string, unknown>[]
      | undefined;
    expect(
      lot?.[0]?.['aerationEquilibriumTargetPct'] as number,
    ).toBeGreaterThan(0);
    expect(lot?.[0]?.['aerationAirTemperatureC']).toBe(41);
    expect(lot?.[0]?.['aerationRelativeHumidityPct']).toBe(36.8);
    expect(lot?.[0]?.['aerationAirEquilibriumPct'] as number).toBeGreaterThan(
      0,
    );
    expect(lot?.[0]?.['aerationFanHoursUsedToday']).toBe(24);
  });
});

describe('sell_spot lot settlement resolves a missing quantity', () => {
  test('a named lot with no quantity sells its remaining bushels', async () => {
    const session = createSession({
      ...run,
      state: {
        ...withLot(run.state, {
          id: 'LOT-SELL',
          moisturePct: 15,
          day: 300,
          phase: 'evening',
        }),
      },
    });
    const sale = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'LOT-SELL',
    });
    expect(sale.code).toBe('OK');
    expect((sale.data as Record<string, unknown>)['grossQuantity']).toBe(1_000);
  });

  test('an empty sale with no quantity names the missing field', async () => {
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: {
          ...run.state.clock,
          day: 300,
          phase: 'evening',
          ticks: (300 - 1) * 4 + 2,
        },
        inventory: [],
      },
    });
    const sale = await invokeTool(session, 'sell_spot', { crop: 'corn' });
    expect(sale.code).toBe('INVALID_SALE');
    expect((sale.data as Record<string, unknown>)['field']).toBe('quantity');
  });
});
