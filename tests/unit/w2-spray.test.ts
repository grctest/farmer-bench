/** W2 spray regressions: per-mode resistance gate, advice parity and ticket buffer. */
import '../../src/farmbench/engine/facade.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  fieldMoaResistance,
  sprayModeOfAction,
  weedCompletionCharges,
} from '../../src/farmbench/engine/agronomy.ts';
import {
  CROP_PROTECTION_LABELS,
  weedToolEconomics,
} from '../../src/farmbench/engine/application-constraints.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createNeighbourState } from '../../src/farmbench/engine/community.ts';
import { applySprayDriftComplaints } from '../../src/farmbench/engine/crop-interventions.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../src/farmbench/engine/ledger.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { productMode } from '../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  driftDepositionFactor,
  driftSetbackDistanceM,
  fieldLocationFromId,
  fieldWeather,
} from '../../src/farmbench/engine/weather.ts';
import { fieldWorkToolEntries } from '../../src/farmbench/tools/registry/field-work.ts';
import { createSprayWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#w2-spray]]
const FIELD = 'F-001';
const SEED = 'w2-spray';
const catalog = await loadCatalogBundle();

async function base(): Promise<FarmState> {
  const run = await createRun({ seed: SEED, catalog });
  const state = run.state;
  return {
    ...state,
    finance: { ...state.finance, cashCents: 10_000_000 },
    inventory: [
      ...state.inventory,
      {
        id: 'L-W2-HB',
        productId: 'herbicide-broadleaf',
        quantity: 10_000,
        unit: 'L',
        valueCents: 1_000_000,
      },
      {
        id: 'L-W2-HG',
        productId: 'herbicide-grass',
        quantity: 10_000,
        unit: 'L',
        valueCents: 1_000_000,
      },
    ],
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: {
              cropId: 'corn',
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'vegetative',
              gddAccrued: 200,
            } as unknown as CropStand,
            scoutingHistory: [
              {
                id: 'SCOUT-W2',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                pressure: 0.9,
                uncertainty: 0.08,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.5,
                  currentPressure: 0.9,
                  profileId: 'waterhemp',
                },
              },
            ],
          }
        : field,
    ),
  };
}

function tool(name: string) {
  const entry = fieldWorkToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

/** A booked spray order, rewritten as a completed pass carrying its mode. */
function completedSpray(
  state: FarmState,
  productId: string,
  index: number,
): WorkOrderState {
  const booked = createSprayWorkOrder(
    state,
    { fieldId: FIELD, productId, rateLPerAcre: 2.5 },
    { catalog, seed: SEED },
  );
  if (booked.code !== 'OK' && booked.code !== 'QUEUED') {
    throw new Error(`spray booking failed: ${booked.code}`);
  }
  const order = booked.data as WorkOrderState;
  if (order.effectData?.kind !== 'spray_field') {
    throw new Error('booked order has no spray effect');
  }
  const effect = order.effectData;
  return {
    ...order,
    id: `WO-W2-${index}`,
    status: 'complete',
    lastProgressTick: state.clock.ticks,
    effectData: {
      ...effect,
      productId,
      modeOfAction: productMode(productId) ?? productId,
    } as WorkOrderEffectData,
  };
}

async function streak(
  count: number,
  alternate: boolean,
): Promise<WorkOrderState[]> {
  const state = await base();
  // Completed passes are pinned to an older tick so the current-day
  // re-treatment interval does not mask the resistance gate under test.
  const earlierOrdinalTick = 36;
  return Array.from({ length: count }, (_, index) => ({
    ...completedSpray(
      state,
      alternate && index % 2 === 1 ? 'herbicide-grass' : 'herbicide-broadleaf',
      index,
    ),
    lastProgressTick: earlierOrdinalTick,
  }));
}

describe('w2 per-mode resistance gate', () => {
  test('same-mode streak compounds while rotating modes stays clean', async () => {
    const same = await streak(10, false);
    const mixed = await streak(10, true);
    expect(sprayModeOfAction(same[0]?.effectData as never)).toBe('broadleaf');
    expect(sprayModeOfAction(mixed[1]?.effectData as never)).toBe('grass');
    expect(fieldMoaResistance(same, FIELD)).toBeGreaterThanOrEqual(0.9);
    expect(fieldMoaResistance(mixed, FIELD)).toBe(0);
  });

  test('gate blocks the streak and admits the rotation', async () => {
    const state = await base();
    const same = await streak(10, false);
    const mixed = await streak(10, true);
    const args = {
      fieldId: FIELD,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    };
    const ctx = { catalog, seed: SEED };
    const blocked = tool('spray_field').invoke(
      { ...state, workOrders: same },
      args,
      ctx,
    );
    expect(blocked.code).toBe('RESISTANCE_LIMIT');
    expect(
      (blocked.data as Record<string, unknown>)['resistance'],
    ).toBeGreaterThanOrEqual(0.9);
    const allowed = tool('spray_field').invoke(
      { ...state, workOrders: mixed },
      args,
      ctx,
    );
    expect(['OK', 'QUEUED', 'DUPLICATE_SPRAY']).toContain(allowed.code);
  });

  test('scouting advice mirrors the same resistance decision', async () => {
    const state = await base();
    const same = await streak(10, false);
    const blockedState = { ...state, workOrders: same };
    const scouted = tool('scout_field').invoke(
      blockedState,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const data = scouted.data as Record<string, unknown>;
    expect(data['resistanceLimit']).toBe(true);
    expect(data['advice']).toBe(
      'resistance limit: rotate to another mode of action, or run a mechanical weed pass (start_work_order operation=weed) to lower the accumulated resistance before another spray',
    );
    const clean = tool('scout_field').invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    expect((clean.data as Record<string, unknown>)['resistanceLimit']).toBe(
      false,
    );
  });

  test('booked spray effects store the label mode of action', async () => {
    const state = await base();
    const booked = tool('spray_field').invoke(
      state,
      { fieldId: FIELD, productId: 'herbicide-broadleaf', rateLPerAcre: 1 },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = booked.state.workOrders.at(-1);
    expect(order?.effectData).toMatchObject({
      kind: 'spray_field',
      modeOfAction: 'broadleaf',
    });
  });

  test('publishes resistance, seedbank and late-application details', async () => {
    const state = await base();
    const booked = tool('spray_field').invoke(
      state,
      { fieldId: FIELD, productId: 'herbicide-grass', rateLPerAcre: 1 },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const data = booked.data as Record<string, unknown>;
    expect(typeof data['resistance']).toBe('number');
    expect(typeof data['seedbankPct']).toBe('number');
    expect(data['growthStage']).toBe('vegetative');
    expect(data['lateApplication']).toBeUndefined();
    const flowering: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              cropStand: {
                ...(field.cropStand as CropStand),
                stage: 'flowering',
              } as CropStand,
            }
          : field,
      ),
    };
    const late = tool('spray_field').invoke(
      flowering,
      { fieldId: FIELD, productId: 'herbicide-grass', rateLPerAcre: 1 },
      { catalog, seed: SEED },
    );
    expect((late.data as Record<string, unknown>)['lateApplication']).toBe(
      true,
    );
  });
});

describe('w2 weed and ticket wiring', () => {
  test('weed completion charges the published tool ladder once', async () => {
    const baseState = await base();
    const hoeMachine = {
      machineId: 'M-ROW-HOE',
      equipmentId: 'row_hoe',
      condition: 100,
      engineHours: 0,
      resaleValueCents: 100_000,
      fullConditionValueCents: 100_000,
    };
    const state: FarmState = {
      ...baseState,
      machinery: {
        ...baseState.machinery,
        machines: [...baseState.machinery.machines, hoeMachine],
      },
    };
    const template = completedSpray(state, 'herbicide-broadleaf', 0);
    const weedOrder: WorkOrderState = {
      ...template,
      operation: 'weed',
      status: 'complete',
      machineId: hoeMachine.machineId,
      configuredAttachmentId: 'row_hoe',
      effectData: { kind: 'till_soil', depthCm: 15, passes: 1 },
      lastProgressTick: state.clock.ticks,
    };
    const charges = weedCompletionCharges(
      { ...state, workOrders: [weedOrder] },
      state.clock,
    );
    expect(charges).toEqual([
      {
        orderId: weedOrder.id,
        cents: Math.round(
          weedToolEconomics('hoe').costCentsPerAcre * weedOrder.acres,
        ),
      },
    ]);
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      `Weed control (${weedOrder.id})`,
      [
        { accountId: 'crop_protection', direction: 'debit', amountCents: 100 },
        { accountId: 'cash', direction: 'credit', amountCents: 100 },
      ],
    );
    expect(
      weedCompletionCharges(
        { ...state, workOrders: [weedOrder], ledger },
        state.clock,
      ),
    ).toEqual([]);
  });

  test('a ticket buffer widens the setback and cuts deposition', async () => {
    const state = await base();
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const order = completedSpray(state, 'herbicide-broadleaf', 0);
    const effect = order.effectData;
    if (effect?.kind !== 'spray_field') throw new Error('missing spray effect');
    const appliedAt =
      order.lastProgressTick === null
        ? state.clock
        : clockAtTick(order.lastProgressTick);
    const weather = fieldWeather(
      dailyWeather(SEED, appliedAt.day),
      SEED,
      field.id,
      appliedAt.day,
    );
    const cardinal = (['north', 'east', 'south', 'west'] as const).reduce(
      (best, bearing) => {
        const bearingDeg = { north: 0, east: 90, south: 180, west: 270 }[
          bearing
        ];
        const windDeg = weather.windDirectionDeg;
        const bestDeg = { north: 0, east: 90, south: 180, west: 270 }[best];
        const diff = Math.abs(((bearingDeg - windDeg + 540) % 360) - 180);
        const bestDiff = Math.abs(((bestDeg - windDeg + 540) % 360) - 180);
        return diff < bestDiff ? bearing : best;
      },
      'north' as 'north' | 'east' | 'south' | 'west',
    );
    const neighbour = createNeighbourState({
      id: 'N-W2',
      name: 'Downwind farm',
      kind: 'farm',
      distanceKm: 0.5,
      bearing: cardinal,
      sensitiveCrop: true,
    });
    const sourceM = fieldLocationFromId(field.id);
    const bearingRad =
      ({ north: 0, east: 90, south: 180, west: 270 }[cardinal] * Math.PI) / 180;
    const distanceM = neighbour.distanceKm * 1000;
    const targetM = {
      xM: sourceM.xM + Math.sin(bearingRad) * distanceM,
      yM: sourceM.yM + Math.cos(bearingRad) * distanceM,
    };
    const label = CROP_PROTECTION_LABELS[effect.productId]?.bufferM ?? 0;
    const labelBuffer = driftSetbackDistanceM({
      baseBufferM: label,
      windMs: weather.windMs,
    });
    const ticketBuffer = driftSetbackDistanceM({
      baseBufferM: 1_000,
      windMs: weather.windMs,
    });
    const geometry = {
      windMs: weather.windMs,
      windDirectionDeg: weather.windDirectionDeg,
      sourceM,
      targetM,
    };
    expect(
      driftDepositionFactor({ ...geometry, bufferM: labelBuffer }),
    ).toBeGreaterThan(0);
    expect(driftDepositionFactor({ ...geometry, bufferM: ticketBuffer })).toBe(
      0,
    );

    const withNeighbours: FarmState = { ...state, neighbours: [neighbour] };
    const ticketEffect: WorkOrderEffectData = { ...effect, bufferM: 1_000 };
    const labelResult = applySprayDriftComplaints(
      withNeighbours,
      order,
      field,
      effect,
      state.clock,
      SEED,
    );
    const ticketResult = applySprayDriftComplaints(
      withNeighbours,
      order,
      field,
      ticketEffect,
      state.clock,
      SEED,
    );
    expect(ticketResult.neighbours?.[0]?.complaints ?? 0).toBe(0);
    expect(labelResult.neighbours?.[0]?.complaints ?? 0).toBeGreaterThanOrEqual(
      ticketResult.neighbours?.[0]?.complaints ?? 0,
    );
  });
});
