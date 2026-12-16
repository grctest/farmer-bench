/** Wave A P-05-4: storage assumptions are labelled and intake rules match the engine. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyForageWorkOrderCompletion,
  FORAGE_STORAGE_CAPACITY_KG,
  forageCutBlockReason,
} from '../../../src/farmbench/engine/forage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { PROVISIONAL_WARM_GRAIN_TEMP_C } from '../../../src/farmbench/tools/registry/observability.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-storage-intake-assumptions]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-storage-intake-assumptions';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function rows(value: unknown): readonly Record<string, unknown>[] {
  return value as readonly Record<string, unknown>[];
}

function grainLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ENH-TEMP-LOT',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    moisturePct: 20,
    ...overrides,
  };
}

function forageStateWithFullBarn(
  state: FarmState,
  withWindrow = false,
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      forage: {
        fields: withWindrow
          ? [
              {
                fieldId: field.id,
                cropId: 'alfalfa',
                cutYearIndex: state.clock.yearIndex,
                cutDay: Math.max(0, state.clock.day - 5),
                moisturePct: 18,
                qualityPct: 90,
                rainHits: 0,
                status: 'ready',
              },
            ]
          : [],
        lots: [
          {
            id: 'FORAGE-FULL',
            inventoryLotId: 'L-FORAGE-FULL',
            fieldId: field.id,
            cropId: 'alfalfa',
            storageId: 'barn',
            harvestedYearIndex: state.clock.yearIndex,
            harvestedDay: state.clock.day,
            moisturePct: 18,
            qualityPct: 90,
            quantityKg: FORAGE_STORAGE_CAPACITY_KG.barn,
            valueCentsPerKg: 18,
            depleted: false,
          },
        ],
        tests: [],
      },
    },
  };
}

function baleOrder(state: FarmState): WorkOrderState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-ENH-BALE',
    operation: 'bale_forage',
    fieldId: field.id,
    acres: 2,
    machineId: 'M-BALER',
    operatorId: 'W-owner',
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'forage_field',
      operation: 'bale_forage',
      cropId: 'alfalfa',
      storageId: 'barn',
    },
  };
}

describe('storage grain-temperature assumption is labelled', () => {
  test('a lot without a bin reading reports the provisional 25 C as an estimate', () => {
    const state = { ...baseState(), inventory: [grainLot()] };
    const result = invoke('get_storage_status', state, {});
    expect(result.code).toBe('OK');
    expect(data(result)['provisionalGrainTemperatureC']).toBe(
      PROVISIONAL_WARM_GRAIN_TEMP_C,
    );
    const lot = rows(data(result)['lots'])[0];
    expect(lot).toMatchObject({
      grainTemperatureC: PROVISIONAL_WARM_GRAIN_TEMP_C,
      grainTemperatureSource: 'provisional_assumption',
      grainTemperatureIsEstimate: true,
    });
  });

  test('a recorded lot temperature is preferred and labelled as a reading', () => {
    const state = {
      ...baseState(),
      inventory: [grainLot({ grainTemperatureC: 38 })],
    };
    const result = invoke('get_storage_status', state, {});
    const lot = rows(data(result)['lots'])[0];
    expect(lot).toMatchObject({
      grainTemperatureC: 38,
      grainTemperatureSource: 'lot_reading',
      grainTemperatureIsEstimate: false,
    });
  });
});

describe('storage intake rule matches the engine refusal', () => {
  test('a full barn is reported as blocking bale intake but not mowing', () => {
    const state = forageStateWithFullBarn(baseState());
    const result = invoke('get_storage_status', state, {});
    const rules = data(result)['intakeRules'] as {
      readonly baleIntake: {
        readonly refusalCode: string;
        readonly enablingTool: string;
        readonly blocksMowing: boolean;
        readonly blocksRaking: boolean;
        readonly storage: readonly {
          readonly storageId: string;
          readonly atCapacity: boolean;
        }[];
      };
      readonly mowing: { readonly blockedByStorage: boolean };
      readonly raking: { readonly blockedByStorage: boolean };
    };
    expect(rules.baleIntake.refusalCode).toBe('STORAGE_FULL');
    expect(rules.baleIntake.enablingTool).toBe('manage_forage');
    expect(rules.baleIntake.blocksMowing).toBe(false);
    expect(rules.baleIntake.blocksRaking).toBe(false);
    expect(
      rules.baleIntake.storage.find((item) => item.storageId === 'barn')
        ?.atCapacity,
    ).toBe(true);
    expect(rules.mowing.blockedByStorage).toBe(false);
    expect(rules.raking.blockedByStorage).toBe(false);
  });

  test('the engine refuses the bale with STORAGE_FULL while the cut stays allowed', () => {
    const full = forageStateWithFullBarn(baseState(), true);
    const after = applyForageWorkOrderCompletion(
      full,
      baleOrder(full),
      {
        kind: 'forage_field',
        operation: 'bale_forage',
        cropId: 'alfalfa',
        storageId: 'barn',
      },
      full.clock,
      SEED,
    );
    expect(
      after.notices.some(
        (notice) =>
          notice.code === 'FORAGE_BALE_BLOCKED' &&
          notice.message.includes('STORAGE_FULL'),
      ),
    ).toBe(true);

    const field = full.fields[0];
    if (field === undefined) throw new Error('missing field');
    const fieldWithoutStand = Object.fromEntries(
      Object.entries(field).filter(([key]) => key !== 'cropStand'),
    ) as FarmState['fields'][number];
    const pastureState: FarmState = {
      ...forageStateWithFullBarn(baseState()),
      fields: [
        {
          ...fieldWithoutStand,
          pastureAcres: field.acres,
          forageKgHa: 2_000,
        },
      ],
    };
    expect(
      forageCutBlockReason(
        pastureState,
        field.id,
        'cover_mix',
        1,
        pastureState.clock,
      ),
    ).toBeNull();
  });
});

describe('configure-before-bind stays a structured workflow', () => {
  test('configuring an implement before an order is bound is accepted for planning', async () => {
    const run = await createRun({ seed: 'enh-configure-before-bind' });
    const session = createSession(run);
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');
    expect((configured.data as { plannedOnly?: boolean }).plannedOnly).toBe(
      true,
    );
  });

  test('activation without the attachment refuses with configure_machine named', async () => {
    const run = await createRun({ seed: 'enh-configure-before-bind-refusal' });
    const session = createSession(run);
    const started = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(started.code).toBe('OK');
    const orderId = (started.data as { id: string }).id;
    const refused = await invokeTool(session, 'activate_work_order', {
      id: orderId,
      machineId: 'utility_tractor_75',
      operatorId: 'W-owner',
    });
    expect(refused.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect((refused.data as { enablingTool?: string }).enablingTool).toBe(
      'configure_machine',
    );
  });
});
