import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applySprayWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { scheduleHerdWorkDay } from '../../../src/farmbench/engine/herd-work.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildPostharvestLine } from '../../../src/farmbench/engine/postharvest.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { registerSprayer } from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestockHusbandry } from '../../../src/farmbench/tools/livestock/registry-livestock-husbandry.ts';
import { cropAnimalExpansionToolEntries } from '../../../src/farmbench/tools/registry/crop-animal-expansion.ts';
import { herdWorkToolEntries } from '../../../src/farmbench/tools/registry/herd-work.ts';
import {
  createOperationWorkOrder,
  createSprayWorkOrder,
} from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-engine#Engine unit tests#v3-crossfile-notes]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function sprayLot(quantity: number): FarmState['inventory'][number] {
  return {
    id: 'L-SPRAY',
    productId: 'herbicide-broadleaf',
    quantity,
    unit: 'L',
    valueCents: 100_000,
  };
}

describe('v3 cross-file spray notes', () => {
  test('standard spray refuses a legal-mirror setback and reserves nothing', () => {
    const state: FarmState = {
      ...base(),
      inventory: [sprayLot(100)],
      neighbours: [
        {
          id: 'N-WATER-NEAR',
          name: 'Near water',
          kind: 'water_body',
          acres: 0,
          distanceKm: 0.005,
          bearing: 'north',
          sensitiveCrop: true,
          waterBody: true,
          standing: 50,
          complaints: 0,
        },
        ...(base().neighbours ?? []),
      ],
      fields: base().fields.map((field) =>
        field.id === 'F-001' ? { ...field, distanceToWaterM: 5 } : field,
      ),
    };
    const blocked = createSprayWorkOrder(
      state,
      {
        fieldId: 'F-001',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2.5,
      },
      { catalog, seed: 'crossfile-standard-block' },
    );
    expect(blocked.code).toBe('LABEL_VIOLATION');
    expect(blocked.state.inventory).toEqual(state.inventory);
    const data = blocked.data as { blocks: readonly { reason: string }[] };
    expect(data.blocks.map((item) => item.reason)).toContain('BUFFER');
  });

  test('booked machine id survives completion and records sprayer residue', () => {
    const registered = registerSprayer(base(), 'sprayer-1', base().clock);
    if (!registered.ok) throw new Error('register failed');
    const state: FarmState = {
      ...registered.state,
      inventory: [sprayLot(100)],
    };
    const effectData = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      sprayerMachineId: 'sprayer-1',
    };
    const created = createOperationWorkOrder(
      state,
      'spray',
      { fieldId: 'F-001', acres: 1 },
      effectData as never,
    );
    const order: WorkOrderState = {
      ...(created.data as WorkOrderState),
      status: 'complete',
      progressPct: 100,
      machineId: null,
    };
    const settled = applySprayWorkOrder(
      state,
      order,
      effectData,
      state.clock,
      'crossfile-residue',
    );
    const machine = settled.extendedSystems?.sprayerHygiene?.machines.find(
      (entry) => entry.machineId === 'sprayer-1',
    );
    expect(machine?.residueProductId).toBe('herbicide-broadleaf');
  });

  test('fractional litre consumption settles to whole-litre lots', () => {
    const state: FarmState = {
      ...base(),
      inventory: [sprayLot(20)],
    };
    const effectData = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1.5,
    };
    const created = createOperationWorkOrder(
      state,
      'spray',
      { fieldId: 'F-001', acres: 5 },
      effectData,
    );
    const order: WorkOrderState = {
      ...(created.data as WorkOrderState),
      status: 'complete',
      progressPct: 100,
      machineId: null,
    };
    const settled = applySprayWorkOrder(
      state,
      order,
      effectData,
      state.clock,
      'crossfile-fractional',
    );
    expect(
      settled.inventory.every((lot) => Number.isSafeInteger(lot.quantity)),
    ).toBe(true);
    expect(settled.inventory[0]?.quantity).toBe(12);
  });
});

describe('v3 cross-file livestock notes', () => {
  test('herd-work drench uses the recorded FEC when no override is given', () => {
    const state = base();
    const scheduled = scheduleDrench(state);
    const herdIndex = state.livestock.findIndex((item) => item.id === 'H-001');
    if (herdIndex < 0) throw new Error('missing herd');
    const livestock = [...state.livestock];
    livestock[herdIndex] = {
      ...(livestock[herdIndex] as FarmState['livestock'][number]),
      speciesId: 'beef_cow_calf',
      parasiteProgramme: {
        fecEpg: 800,
        lastFecYearIndex: state.clock.yearIndex,
        lastFecDay: state.clock.day,
      },
    };
    const result = invokeHerdWork(
      { ...scheduled, livestock },
      'drench',
      'wormer',
    );
    expect(result.code).toBe('OK');
    expect((result.data as { efficacy: number }).efficacy).toBe(0.95);
  });

  test('assisted birth banks a feedable colostrum reserve', () => {
    const state = base();
    const herdIndex = state.livestock.findIndex((item) => item.id === 'H-001');
    if (herdIndex < 0) throw new Error('missing herd');
    const livestock = [...state.livestock];
    const herd = livestock[herdIndex] as FarmState['livestock'][number];
    livestock[herdIndex] = {
      ...herd,
      speciesId: 'beef_cow_calf',
      breeding: {
        status: 'bred',
        daysBred: 280,
        species: 'cow',
      },
    };
    const result = manageLivestockHusbandry(
      { ...state, livestock },
      { action: 'assist_birth', method: 'section' },
      livestock[herdIndex] as FarmState['livestock'][number],
      herdIndex,
      { catalog, seed: 'crossfile-birth' },
    );
    expect(result).not.toBeNull();
    if (result === null) throw new Error('assist birth returned null');
    expect(result.code).toBe('OK');
    const birthed = result.state.livestock[herdIndex];
    expect(birthed?.colostrum?.reserveL ?? 0).toBeGreaterThan(0);
    expect((result.data as { operatorSkill: number }).operatorSkill).toBe(1);
  });
});

describe('v3 cross-file observation and filing notes', () => {
  test('observation publishes a state-derived tax position and tax deadlines', () => {
    const state = base();
    const observation = buildObservation({
      ...state,
      clock: { ...state.clock, day: 320 },
    });
    expect(observation.tax?.filedThisYear).toBe(false);
    expect(
      observation.deadlines.some(
        (item) =>
          item.kind === 'estimated_tax_payment' &&
          item.enablingTool === 'pay_estimated_tax',
      ),
    ).toBe(true);
    expect(
      observation.deadlines.some((item) => item.kind === 'tax_return'),
    ).toBe(true);
  });

  test('perennial payback is pushed into observation', () => {
    const state = base();
    const fields = state.fields.map((field) =>
      field.id === 'F-001'
        ? {
            ...field,
            perennialBlock: {
              cropId: 'apple',
              trainingSystem: 'open_center',
              establishedYearIndex: state.clock.yearIndex,
              establishedDay: 1,
              yieldHistory: [],
            },
          }
        : field,
    );
    const observation = buildObservation({ ...state, fields });
    expect(
      observation.alerts.some(
        (alert) => alert.id === 'perennial:F-001:payback',
      ),
    ).toBe(true);
  });

  test('terminated cover is no longer advertised as ready', () => {
    const state = base();
    const fields = state.fields.map((field) =>
      field.id === 'F-001'
        ? {
            ...field,
            intercrop: {
              companionId: 'clover',
              plantedYearIndex: state.clock.yearIndex,
              plantedDay: 1,
              terminatedYearIndex: state.clock.yearIndex,
              terminatedDay: state.clock.day - 1,
              grazing: [],
            },
          }
        : field,
    );
    const terminated: FarmState = { ...state, fields };
    const observation = buildObservation(terminated);
    expect(
      observation.alerts.some(
        (alert) => alert.id === 'field:F-001:cover_ready',
      ),
    ).toBe(false);
    const levers = visibleProfitOpportunities(terminated).map(
      (item) => item.id,
    );
    expect(levers).not.toContain('terminate_intercrop');
    expect(levers).not.toContain('graze_cover_crop');
  });

  test('graze lever appears for a mature cover with a ruminant herd', () => {
    const state = base();
    const mature = { ...state.clock, day: state.clock.day + 35 };
    const fields = state.fields.map((field) =>
      field.id === 'F-001'
        ? {
            ...field,
            intercrop: {
              companionId: 'clover',
              plantedYearIndex: state.clock.yearIndex,
              plantedDay: state.clock.day,
              grazing: [],
            },
          }
        : field,
    );
    const livestock = state.livestock.map((herd) =>
      herd.id === 'H-001' ? { ...herd, speciesId: 'beef_cow_calf' } : herd,
    );
    const levers = visibleProfitOpportunities({
      ...state,
      clock: mature,
      fields,
      livestock,
    }).map((item) => item.id);
    expect(levers).toContain('graze_cover_crop');
  });

  test('protected, postharvest and transplant views are published when present', () => {
    const state = base();
    const observation = buildObservation({
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        protectedStructures: [
          {
            id: 'PROTECTED-F-001',
            fieldId: 'F-001',
            kind: 'cold_frame',
            installedYearIndex: state.clock.yearIndex,
            installedDay: 1,
          },
        ],
        postharvest: {
          lines: [
            {
              id: 'PH-1',
              kind: 'wash_pack',
              installedYearIndex: state.clock.yearIndex,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
        transplants: {
          batches: [
            {
              id: 'TR-1',
              fieldId: 'F-001',
              cropId: 'potato',
              cells: 100,
              readyYearIndex: state.clock.yearIndex,
              readyDay: 1,
              readyThroughYearIndex: state.clock.yearIndex,
              readyThroughDay: 30,
            },
          ],
        },
      },
    });
    expect(observation.protected?.coveredFieldIds).toEqual(['F-001']);
    expect(observation.postharvest?.lineCount).toBe(1);
    expect(observation.transplants?.readyBatches).toBeGreaterThanOrEqual(0);
  });

  test('process_harvest_lot returns the graded lot id', () => {
    const state = base();
    const funded: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 20_000_000 },
    };
    const built = buildPostharvestLine(funded, 'wash_pack', state.clock);
    if (!built.ok) throw new Error('line build failed');
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    const lotId = 'L-GRADE-SRC';
    const withLot: FarmState = {
      ...built.state,
      inventory: [
        ...built.state.inventory,
        {
          id: lotId,
          productId: 'potato',
          quantity: 100,
          unit: 'kg',
          valueCents: 10_000,
        },
      ],
    };
    const entry = cropAnimalExpansionToolEntries.find(
      (candidate) => candidate.tool.name === 'process_harvest_lot',
    );
    if (entry === undefined) throw new Error('missing tool');
    const result = entry.tool.invoke(
      withLot,
      { lotId, lineId },
      { catalog, seed: 'crossfile-grade' },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { lotId: string }).lotId).toBe(`${lotId}-GRADED`);
  });
});

function scheduleDrench(state: FarmState): FarmState {
  const result = scheduleHerdWorkDay(
    state,
    'H-001',
    'drench',
    state.clock.day,
    state.clock,
  );
  if (!result.ok) throw new Error('schedule failed');
  return result.state;
}

function invokeHerdWork(state: FarmState, action: string, product: string) {
  const entry = herdWorkToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_herd_work',
  );
  if (entry === undefined) throw new Error('missing tool');
  const session = state.extendedSystems?.herdWork?.sessions.find(
    (item) => item.kind === 'drench',
  );
  return entry.tool.invoke(
    state,
    { action, sessionId: session?.id ?? '', product },
    { seed: 'crossfile-fec' },
  );
}
