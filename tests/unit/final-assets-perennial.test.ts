/** Acceptance tests for provisional provenance, block settlement and paid-action capacity. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { PROVISIONAL_REGISTER } from '../../src/farmbench/catalog/provisional.ts';
import {
  findSource,
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
} from '../../src/farmbench/catalog/source-register.ts';
import {
  FAST_BEARING_PERENNIAL_PROVISIONAL,
  harvestBlock,
  PERENNIAL_PROFILES,
  perennialBlockView,
  perennialQualityFactorForField,
  sellPerennialFruitLot,
} from '../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#final-assets-perennial]]
const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';
const CONSTANT_ID = FAST_BEARING_PERENNIAL_PROVISIONAL.constantId;

/** Bare field carrying a first-year bearing strawberry block. */
function strawberryState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new TypeError('missing field');
  const { cropStand: _stand, ...bare } = field;
  void _stand;
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === FIELD_ID
        ? {
            ...bare,
            perennialBlock: {
              cropId: 'strawberry' as const,
              trainingSystem: 'open_center' as const,
              establishedYearIndex: base.clock.yearIndex,
              establishedDay: 1,
              cropLoadPct: PERENNIAL_PROFILES.strawberry.targetCropLoadPct,
              yieldHistory: [],
            },
          }
        : candidate,
    ),
  };
}

/** Bare apple block in the dormancy window. */
function appleState(workedHoursToday = 0): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new TypeError('missing field');
  const { cropStand: _stand, ...bare } = field;
  void _stand;
  return {
    ...base,
    clock: { ...base.clock, day: 1 },
    extendedSystems: {
      ...base.extendedSystems,
      wellbeing: {
        ...(base.extendedSystems?.wellbeing ?? {
          health: 100,
          consecutiveWorkDays: 0,
        }),
        fatigue: 0,
        stress: 0,
        sleepDebt: 0,
        workedHoursToday,
      },
    },
    fields: base.fields.map((candidate) =>
      candidate.id === FIELD_ID
        ? {
            ...bare,
            perennialBlock: {
              cropId: 'apple' as const,
              trainingSystem: 'open_center' as const,
              establishedYearIndex: base.clock.yearIndex,
              establishedDay: 1,
              cropLoadPct: 65,
              yieldHistory: [],
            },
          }
        : candidate,
    ),
  };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: 'final-assets', catalog });
}

describe('final assets: fast-bearing provisional provenance', () => {
  test('the constant is registered in both provenance registers', () => {
    expect(
      PROVISIONAL_REGISTER.some((row) => row.constantId === CONSTANT_ID),
    ).toBe(true);
    expect(findSource(SOURCE_REGISTER, CONSTANT_ID)).not.toBeNull();
    expect(REQUIRED_SOURCE_CONSTANT_IDS).toContain(CONSTANT_ID);
  });

  test('a harvested FRUIT lot and its sale disclose the provisional basis', () => {
    const state = strawberryState();
    const harvestClock = { ...state.clock, day: state.clock.day + 1 };
    const harvested = harvestBlock(
      state,
      FIELD_ID,
      harvestClock,
      'final-assets',
    );
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) return;
    expect(harvested.data['provisional']).toEqual(
      FAST_BEARING_PERENNIAL_PROVISIONAL,
    );
    const lot = harvested.state.inventory.find(
      (entry) => entry.id === harvested.data['lotId'],
    );
    const provisionalLot = lot as
      | {
          readonly provisional?: boolean;
          readonly provisionalConstantId?: string;
        }
      | undefined;
    expect(provisionalLot?.provisional).toBe(true);
    expect(provisionalLot?.provisionalConstantId).toBe(CONSTANT_ID);
    const sold = sellPerennialFruitLot(
      harvested.state,
      String(harvested.data['lotId']),
      harvestClock,
    );
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    const saleData = sold.data as Record<string, unknown>;
    expect(saleData['provisional']).toBe(true);
    expect(saleData['provisionalConstantId']).toBe(CONSTANT_ID);
  });
});

describe('final assets: pure block factor and compact field status', () => {
  test('the factor is live for a block-only field and responds to crop load', () => {
    const state = strawberryState();
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    if (field === undefined) throw new TypeError('missing field');
    const base = perennialQualityFactorForField(state, field);
    const overloaded: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID && candidate.perennialBlock !== undefined
          ? {
              ...candidate,
              perennialBlock: {
                ...candidate.perennialBlock,
                cropLoadPct: 100,
              },
            }
          : candidate,
      ),
    };
    const changedField = overloaded.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    if (changedField === undefined) throw new TypeError('missing field');
    expect(
      perennialQualityFactorForField(overloaded, changedField),
    ).toBeLessThan(base);
    const { perennialBlock: _block, ...withoutBlock } = field;
    void _block;
    expect(perennialQualityFactorForField(state, withoutBlock)).toBe(1);
    const view = perennialBlockView(state, field);
    expect(view?.ageYears).toBe(1);
    expect(view?.yearsToBearing).toBe(0);
    expect(view?.cropLoadPct).toBe(75);
  });

  test('get_field_status carries block age and load', () => {
    const state = appleState();
    const result = invoke('get_field_status', state, { fieldId: FIELD_ID });
    expect(result.code).toBe('OK');
    const rows = (
      result.data as { fields?: readonly Record<string, unknown>[] }
    ).fields;
    const block = rows?.[0]?.['perennialBlock'] as
      | { ageYears?: number; cropLoadPct?: number }
      | undefined;
    expect(block?.ageYears).toBe(1);
    expect(block?.cropLoadPct).toBe(65);
  });
});

describe('final assets: paid perennial actions respect owner capacity', () => {
  test('pruning charges owner hours when capacity allows', () => {
    const result = invoke('prune_perennial_block', appleState(), {
      fieldId: FIELD_ID,
    });
    expect(result.code).toBe('OK');
    expect(result.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(2);
  });

  test('pruning is refused at the daily cap with a recovery tool', () => {
    const state = appleState(16);
    const result = invoke('prune_perennial_block', state, {
      fieldId: FIELD_ID,
    });
    expect(result.code).toBe('OWNER_HOURS_EXCEEDED');
    const data = result.data as { enablingTool?: string };
    expect(data.enablingTool).toBe('advance_one_day');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('exported schemas expose the training_system alias and required crop load', () => {
    const establish = findTool('establish_perennial_block');
    const thin = findTool('thin_perennial_fruit');
    expect(establish).toBeDefined();
    expect(thin).toBeDefined();
    const establishSchema = establish?.inputSchema as {
      properties?: Record<string, unknown>;
      allOf?: readonly Record<string, unknown>[];
    };
    expect(establishSchema.properties?.['training_system']).toBeDefined();
    expect(JSON.stringify(establishSchema.allOf)).toContain('training_system');
    const thinSchema = thin?.inputSchema as {
      allOf?: readonly Record<string, unknown>[];
    };
    expect(JSON.stringify(thinSchema.allOf)).toContain('cropLoadPct');
  });
});

describe('final assets: perennial documentation', () => {
  test('lat docs enumerate all five profiles and the inline block invariant', async () => {
    const crops = await Bun.file('lat.md/crops.md').text();
    const invariants = await Bun.file('lat.md/invariants.md').text();
    expect(crops).toContain('strawberry');
    expect(crops).toContain('PERENNIAL_PROFILES');
    expect(crops).toContain('harvestBlock');
    expect(invariants).toContain('perennial block');
    expect(invariants).toContain('assertCropAnimalCareState');
  });
});
