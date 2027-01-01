/** Regressions for the v6 weed-program farmer findings (F-41-1..F-41-5). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  DEFAULT_WEED_SEEDBANK,
  protectionProductLabel,
  RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS,
  resistanceStampAfterPass,
  WEED_LADDER_CATALOG_ROW,
} from '../../src/farmbench/engine/application-constraints.ts';
import {
  applyFieldOperationCompletion,
  mechanicalResistanceView,
} from '../../src/farmbench/engine/crop-operations.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  projectWeedSeedbank,
  WEED_SEEDBANK_SEASON_DAYS,
  weedSeedbankProjectionBasis,
} from '../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { fieldWorkToolEntries } from '../../src/farmbench/tools/registry/field-work.ts';
import { observabilityToolEntries } from '../../src/farmbench/tools/registry/observability.ts';
import { schedulerToolEntries } from '../../src/farmbench/tools/registry/scheduler.ts';
import { isBlockingLabelReason } from '../../src/farmbench/tools/work-order-label-checks.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const OTHER_FIELD = 'F-002';
const WEEDER_MACHINE = 'M-V6-WEEDER';
const HOE_MACHINE = 'M-V6-HOE';

function toolEntry<T extends { readonly tool: { readonly name: string } }>(
  entries: readonly T[],
  name: string,
): T['tool'] {
  const entry = entries.find((item) => item.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

function planted(state: FarmState): FarmState {
  return {
    ...state,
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
              gddTarget: 1200,
              baseTempC: 10,
            } as unknown as FarmState['fields'][number]['cropStand'],
          }
        : field,
    ) as FarmState['fields'],
  };
}

function withImplement(
  state: FarmState,
  machineId: string,
  equipmentId: 'mechanical_weeder' | 'row_hoe',
): FarmState {
  const shell = state.machinery.machines[0];
  if (shell === undefined) throw new Error('missing opening machine');
  const { attachmentId: _a, headerId: _h, fuelTankL: _f, ...rest } = shell;
  void _a;
  void _h;
  void _f;
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        { ...rest, machineId, equipmentId, condition: 80 },
      ],
    },
  };
}

function completedWeedOrder(input: {
  readonly id: string;
  readonly fieldId: string;
  readonly machineId: string;
  readonly attachment: string;
  readonly tick: number;
}): WorkOrderState {
  return {
    id: input.id,
    operation: 'weed',
    fieldId: input.fieldId,
    acres: 10,
    machineId: input.machineId,
    lastMachineId: input.machineId,
    configuredAttachmentId: input.attachment,
    operatorId: 'W-owner',
    status: 'complete',
    lastProgressTick: input.tick,
  } as unknown as WorkOrderState;
}

function runWeedPass(
  state: FarmState,
  input: {
    readonly id: string;
    readonly fieldId?: string;
    readonly machineId: string;
    readonly attachment: string;
  },
): FarmState {
  return applyFieldOperationCompletion(
    state,
    completedWeedOrder({
      id: input.id,
      fieldId: input.fieldId ?? FIELD,
      machineId: input.machineId,
      attachment: input.attachment,
      tick: state.clock.ticks,
    }),
    state.clock,
  );
}

function fieldStatusRisk(state: FarmState, fieldId: string) {
  const status = toolEntry(observabilityToolEntries, 'get_field_status');
  const result = status.invoke(
    state,
    { fieldId },
    { catalog, seed: 'v6-weed-program' },
  );
  const row = (
    result.data as {
      readonly fields: readonly {
        readonly fieldId: string;
        readonly weedRisk: {
          readonly projection: readonly number[];
          readonly projectionBasis: {
            readonly label: string;
            readonly seasons: number;
            readonly escapesPerSeason: number;
            readonly controlsPerSeason: number;
            readonly seasonDays: number;
            readonly settlementInput: boolean;
          };
          readonly mechanicalResistance?: {
            readonly factor: number;
            readonly mode: string;
            readonly sameModeStreak: number;
            readonly machineId?: string;
            readonly enablement?: string;
            readonly enablingTool: string;
            readonly nextSameModeFactor: number;
            readonly nextSameModeEfficacyShare: number;
            readonly carrier?: {
              readonly fieldId: string;
              readonly factor: number;
              readonly crossFieldUplift: number;
            };
          };
        };
      }[];
    }
  ).fields.find((candidate) => candidate.fieldId === fieldId);
  return row?.weedRisk;
}

// @lat: [[unit-tools#Tool unit tests#weed program mechanical resistance]]
describe('F-41-1 persisted mechanical resistance is observable before the next pass', () => {
  test('negative: a field with no mechanical pass publishes no stamp', () => {
    const state = planted(buildStartingState(catalog));
    expect(fieldStatusRisk(state, FIELD)?.mechanicalResistance).toBeUndefined();
    expect(
      mechanicalResistanceView(
        state,
        state.fields[0] as FarmState['fields'][number],
      ),
    ).toBeUndefined();
  });

  test('positive: repeated same-mode passes raise factor and streak; a rotated hoe starts at streak 1', () => {
    let state = planted(buildStartingState(catalog));
    state = withImplement(state, WEEDER_MACHINE, 'mechanical_weeder');
    state = withImplement(state, HOE_MACHINE, 'row_hoe');
    state = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD ? { ...field, weedSeedbank: 0.4 } : field,
      ),
    };
    const first = runWeedPass(state, {
      id: 'WO-WEED-1',
      machineId: WEEDER_MACHINE,
      attachment: 'mechanical_weeder',
    });
    const afterFirst = fieldStatusRisk(first, FIELD)?.mechanicalResistance;
    expect(afterFirst?.mode).toBe('weeder');
    expect(afterFirst?.sameModeStreak).toBe(1);
    expect(afterFirst?.factor).toBe(0);
    expect(afterFirst?.machineId).toBe(WEEDER_MACHINE);

    const second = runWeedPass(first, {
      id: 'WO-WEED-2',
      machineId: WEEDER_MACHINE,
      attachment: 'mechanical_weeder',
    });
    const afterSecond = fieldStatusRisk(second, FIELD)?.mechanicalResistance;
    expect(afterSecond?.sameModeStreak).toBe(2);
    expect(afterSecond?.factor).toBe(resistanceStampAfterPass(0, 2));
    expect(afterSecond?.factor).toBeGreaterThan(
      RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS,
    );
    expect(afterSecond?.nextSameModeEfficacyShare).toBeLessThan(1);

    const rotated = runWeedPass(second, {
      id: 'WO-WEED-3',
      machineId: HOE_MACHINE,
      attachment: 'row_hoe',
    });
    const afterRotate = fieldStatusRisk(rotated, FIELD)?.mechanicalResistance;
    expect(afterRotate?.mode).toBe('hoe');
    expect(afterRotate?.sameModeStreak).toBe(1);
    expect(afterRotate?.factor).toBe(0);
  });

  test('negative: a cleanout prevents the cross-field carrier uplift', () => {
    let state = planted(buildStartingState(catalog));
    state = withImplement(state, WEEDER_MACHINE, 'mechanical_weeder');
    const seedField = state.fields[0];
    if (seedField === undefined) throw new Error('missing field');
    state = {
      ...state,
      fields: [
        { ...seedField, weedSeedbank: 0.4 },
        { ...seedField, id: OTHER_FIELD, weedSeedbank: 0.4 },
      ],
    };
    const stamped = runWeedPass(state, {
      id: 'WO-CARRIER-1',
      fieldId: FIELD,
      machineId: WEEDER_MACHINE,
      attachment: 'mechanical_weeder',
    });
    const pushed = runWeedPass(stamped, {
      id: 'WO-CARRIER-1B',
      fieldId: FIELD,
      machineId: WEEDER_MACHINE,
      attachment: 'mechanical_weeder',
    });
    // A second pass on another field with the shared, uncleaned machine picks
    // up the carrier from the first field.
    const carried = runWeedPass(pushed, {
      id: 'WO-CARRIER-2',
      fieldId: OTHER_FIELD,
      machineId: WEEDER_MACHINE,
      attachment: 'mechanical_weeder',
    });
    const viewed = fieldStatusRisk(carried, OTHER_FIELD)?.mechanicalResistance;
    expect(viewed?.carrier?.fieldId).toBe(FIELD);
    expect(viewed?.carrier?.crossFieldUplift).toBeGreaterThan(0);

    const cleaned: FarmState = {
      ...pushed,
      extendedSystems: {
        ...pushed.extendedSystems,
        sprayerHygiene: {
          ...(pushed.extendedSystems?.sprayerHygiene ?? {
            machines: [],
            storage: [],
            rinsate: [],
            pollinatorNotices: [],
          }),
          machines: [
            ...(pushed.extendedSystems?.sprayerHygiene?.machines ?? []),
            {
              machineId: WEEDER_MACHINE,
              lastCleanoutYearIndex: pushed.clock.yearIndex,
              lastCleanoutDay: pushed.clock.day,
            },
          ],
        },
      },
    };
    const afterCleanout = runWeedPass(cleaned, {
      id: 'WO-CARRIER-3',
      fieldId: OTHER_FIELD,
      machineId: WEEDER_MACHINE,
      attachment: 'mechanical_weeder',
    });
    const cleanedView = fieldStatusRisk(
      afterCleanout,
      OTHER_FIELD,
    )?.mechanicalResistance;
    expect(cleanedView?.carrier).toBeUndefined();
    expect(cleanedView?.factor).toBe(0);
  });
});

// @lat: [[unit-tools#Tool unit tests#weed program seedbank projection basis]]
describe('F-41-2 advisory seedbank projection publishes its cadence', () => {
  test('positive: one control per season draws the bank down versus zero controls', () => {
    const withControl = projectWeedSeedbank({
      initial: 0.4,
      seasons: 3,
      escapesPerSeason: 1,
      controlsPerSeason: 1,
    });
    const noControl = projectWeedSeedbank({
      initial: 0.4,
      seasons: 3,
      escapesPerSeason: 1,
      controlsPerSeason: 0,
    });
    expect(withControl[2]).toBeLessThan(noControl[2] as number);
  });

  test('negative: a projection call never mutates the persisted seedbank', () => {
    const state = planted(buildStartingState(catalog));
    const before = state.fields[0]?.weedSeedbank;
    projectWeedSeedbank({ initial: before ?? 0.15, seasons: 3 });
    expect(state.fields[0]?.weedSeedbank).toBe(before);
  });

  test('the read publishes the same basis the projection used', () => {
    const state = planted(buildStartingState(catalog));
    const risk = fieldStatusRisk(state, FIELD);
    expect(risk?.projectionBasis.seasons).toBe(3);
    expect(risk?.projectionBasis.controlsPerSeason).toBe(0);
    expect(risk?.projectionBasis.seasonDays).toBe(WEED_SEEDBANK_SEASON_DAYS);
    expect(risk?.projectionBasis.settlementInput).toBe(false);
    expect(risk?.projectionBasis.label).toContain('uncontrolled growth');
    expect(risk?.projection).toEqual(
      projectWeedSeedbank({
        initial: DEFAULT_WEED_SEEDBANK,
        seasons: 3,
        escapesPerSeason: 1,
        controlsPerSeason: 0,
      }),
    );
    const basis = weedSeedbankProjectionBasis({
      seasons: 1,
      escapesPerSeason: 1,
      controlsPerSeason: 1,
    });
    expect(basis.modelledDaysPerSeason).toBe(2);
    expect(basis.settlementInput).toBe(false);
  });
});

// @lat: [[unit-tools#Tool unit tests#weed program weed ladder catalog]]
describe('F-41-3 weed ladder is bundled in the catalog', () => {
  test('the catalog bundle publishes the weed ladder row', () => {
    expect(catalog.weedLadder).toBeDefined();
    expect(catalog.weedLadder?.rows.length).toBe(
      WEED_LADDER_CATALOG_ROW.rows.length,
    );
    const scout = toolEntry(fieldWorkToolEntries, 'scout_field');
    const result = scout.invoke(
      planted(buildStartingState(catalog)),
      { fieldId: FIELD },
      { catalog, seed: 'v6-weed-program' },
    );
    const data = result.data as {
      readonly weedLadderSource: string;
      readonly weedLadder: readonly { readonly tool: string }[];
    };
    expect(data.weedLadderSource).toBe('catalog');
    expect(data.weedLadder.map((entry) => entry.tool)).toEqual([
      'weeder',
      'hoe',
      'herbicide',
    ]);
  });

  test('negative: a bundle without the row falls back to the constants', () => {
    const scout = toolEntry(fieldWorkToolEntries, 'scout_field');
    const result = scout.invoke(
      planted(buildStartingState(catalog)),
      { fieldId: FIELD },
      {
        catalog: { ...catalog, weedLadder: undefined },
        seed: 'v6-weed-program',
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as { readonly weedLadderSource: string };
    expect(data.weedLadderSource).toBe('constants');
  });
});

// @lat: [[unit-tools#Tool unit tests#weed program stage window label gate]]
describe('F-41-4 STAGE_WINDOW is a priced standard cut and a strict block', () => {
  test('positive: a blight fungicide below the stage window is priced in standard and blocked in strict', () => {
    const label = CROP_PROTECTION_LABELS['fungicide-blight'];
    if (label === undefined) throw new Error('missing blight label');
    const product = protectionProductLabel('fungicide-blight', label);
    const verdict = checkApplicationLabel(product, {
      windMph: 2,
      hoursSinceRain: 24,
      temperatureF: 70,
      day: 100,
      rateLbPerAcre: 1,
      cropStage: 'planted',
      stageLadder: CROP_STAGE_LADDER,
      cropId: 'potato',
      plantBackElapsedDays: 0,
    });
    expect(verdict.reason).toBe('STAGE_WINDOW');
    expect(isBlockingLabelReason('STAGE_WINDOW')).toBe(false);
    expect(isBlockingLabelReason('STAGE_WINDOW', true)).toBe(true);
  });

  test('negative: the same product inside the window books cleanly', () => {
    const label = CROP_PROTECTION_LABELS['fungicide-blight'];
    if (label === undefined) throw new Error('missing blight label');
    const product = protectionProductLabel('fungicide-blight', label);
    expect(
      checkApplicationLabel(product, {
        windMph: 2,
        hoursSinceRain: 24,
        temperatureF: 70,
        day: 100,
        rateLbPerAcre: 1,
        cropStage: 'flowering',
        stageLadder: CROP_STAGE_LADDER,
        cropId: 'potato',
        plantBackElapsedDays: 0,
      }).allowed,
    ).toBe(true);
  });
});

// @lat: [[unit-tools#Tool unit tests#weed program mechanical implement prerequisite]]
describe('F-41-5 start_work_order names the weed implement prerequisite', () => {
  test('the description names the implement, the acquisition tools and the refusal code', () => {
    const start = toolEntry(schedulerToolEntries, 'start_work_order');
    expect(start.description).toContain('operation=weed');
    expect(start.description).toContain('mechanical_weeder');
    expect(start.description).toContain('buy_machine');
    expect(start.description).toContain('get_machinery_status');
  });

  test('positive: with no weed implement owned the call refuses with ownedImplements and enablingTool', () => {
    const state = planted(buildStartingState(catalog));
    const start = toolEntry(schedulerToolEntries, 'start_work_order');
    const result = start.invoke(
      state,
      { fieldId: FIELD, operation: 'weed', tool: 'weeder' },
      { catalog, seed: 'v6-weed-program' },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = result.data as {
      readonly ownedImplements: readonly string[];
      readonly enablingTool: string;
    };
    expect(Array.isArray(data.ownedImplements)).toBe(true);
    expect(data.enablingTool).toBe('get_machinery_status');
  });

  test('negative: with the implement owned the order books', () => {
    const state = withImplement(
      planted(buildStartingState(catalog)),
      WEEDER_MACHINE,
      'mechanical_weeder',
    );
    const start = toolEntry(schedulerToolEntries, 'start_work_order');
    const result = start.invoke(
      state,
      { fieldId: FIELD, operation: 'weed', tool: 'weeder' },
      { catalog, seed: 'v6-weed-program' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly resolvedTool?: string;
      readonly order?: { readonly operation?: string };
    };
    expect(data.resolvedTool ?? data.order?.operation).toBeDefined();
  });
});
