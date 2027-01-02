/** Regression tests for the grape vineyard block and its block/structure pairing. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { COLLATERAL_PLEDGE_PREFIX } from '../../src/farmbench/engine/lender.ts';
import {
  blockStructureId,
  PERENNIAL_PROFILES,
  perennialBlockView,
  sellPerennialFruitLot,
} from '../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#asset-fixes-perennial-grape]]
const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';
const SEED = 'scenario-crops-only';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data?: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog }) as ToolResult;
}

function dataOf(result: { readonly data?: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/** Funded starting state with one bare field ready for a new block. */
function openFieldState(day = 1): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day },
    finance: { ...base.finance, cashCents: 10_000_000 },
    fields: base.fields.map((field) => {
      if (field.id !== FIELD_ID) return field;
      const { cropStand: _stand, ...bare } = field;
      void _stand;
      return bare;
    }),
  };
}

function establishGrape(day = 1): FarmState {
  const established = invoke('establish_perennial_block', openFieldState(day), {
    fieldId: FIELD_ID,
    cropId: 'grape',
    trainingSystem: 'open_center',
    acres: 1,
  });
  expect(established.code).toBe('OK');
  return established.state;
}

describe('grape vineyard block readiness', () => {
  test('establishment carries the 2.2M cent NAV structure and passes invariants', () => {
    const state = establishGrape();
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    expect(field?.perennialBlock?.cropId).toBe('grape');
    const structure = state.structures.find(
      (candidate) => candidate.id === blockStructureId(FIELD_ID),
    );
    expect(structure).toBeDefined();
    expect(structure?.resaleValueCents).toBe(2_200_000);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('a three-year-bearing grape block refuses harvest in crop year 0', () => {
    const state = establishGrape();
    const harvest = invoke('harvest_perennial_block', state, {
      fieldId: FIELD_ID,
    });
    expect(harvest.code).toBe('NOT_BEARING');
    expect(PERENNIAL_PROFILES.grape.bearingAgeYears).toBe(3);
  });

  test('dormant pruning succeeds once per season inside the 345-60 window', () => {
    const inWindow = establishGrape(350);
    const first = invoke('prune_perennial_block', inWindow, {
      fieldId: FIELD_ID,
    });
    expect(first.code).toBe('OK');
    const second = invoke('prune_perennial_block', first.state, {
      fieldId: FIELD_ID,
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(second)['expectedWindow']).toEqual({
      startDay: 345,
      endDay: 60,
    });
  });

  test('thinning persists the caller crop load inside the 110-170 window', () => {
    const state = establishGrape(120);
    const thinned = invoke('thin_perennial_fruit', state, {
      fieldId: FIELD_ID,
      cropLoadPct: 80,
    });
    expect(thinned.code).toBe('OK');
    const field = thinned.state.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    expect(field?.perennialBlock?.cropLoadPct).toBe(80);
  });

  test('the block card exposes the bearing year and structure value', () => {
    const state = establishGrape();
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    if (field === undefined) throw new TypeError('missing field');
    const view = perennialBlockView(state, field);
    expect(view).toBeDefined();
    if (view === undefined) return;
    expect(view.bearingYearIndex).toBe(state.clock.yearIndex + 2);
    expect(view.trainingSystemYieldFactor).toBeGreaterThan(0);
    expect(view.structureValueCents).toBe(2_200_000);
    expect(view.yearsToBearing).toBe(2);
  });

  test('removal releases the structure and keeps invariants green', () => {
    const state = establishGrape();
    const removed = invoke('remove_perennial_block', state, {
      fieldId: FIELD_ID,
    });
    expect(removed.code).toBe('OK');
    expect(
      removed.state.structures.some(
        (candidate) => candidate.id === blockStructureId(FIELD_ID),
      ),
    ).toBe(false);
    expect(() => assertStateInvariants(removed.state)).not.toThrow();
  });
});

describe('grape block/structure invariant', () => {
  test('a block whose PERENNIAL structure is missing throws', () => {
    const state = establishGrape();
    const orphaned = {
      ...state,
      structures: state.structures.filter(
        (candidate) => candidate.id !== blockStructureId(FIELD_ID),
      ),
    };
    expect(() => assertStateInvariants(orphaned)).toThrow(/PERENNIAL-F-001/);
  });

  test('a PERENNIAL structure with no block throws', () => {
    const state = openFieldState();
    const ghost: FarmState = {
      ...state,
      structures: [
        ...state.structures,
        {
          id: blockStructureId(FIELD_ID),
          name: 'Ghost vineyard',
          capacity: 1,
          capacityUnit: 'ac',
          condition: 100,
          resaleValueCents: 2_200_000,
          fullResaleValueCents: 2_200_000,
        },
      ],
    };
    expect(() => assertStateInvariants(ghost)).toThrow(/perennial block/);
  });
});

describe('perennial rejection payloads are actionable', () => {
  test('a quality-refused fruit lot names the disposal tool', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'FRUIT-F-001-0',
          productId: 'grape',
          quantity: 1_000,
          unit: 'lb',
          valueCents: 45_000,
          grade: 'sample',
        },
      ],
    };
    const refused = sellPerennialFruitLot(state, 'FRUIT-F-001-0', state.clock);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('QUALITY_REFUSED');
    expect(refused.data?.['enablingTool']).toBe('dispose_perennial_fruit');
  });

  test('a lien-gated sale names pay_off_lien in the handler data', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'FRUIT-F-001-0',
          productId: 'grape',
          quantity: 1_000,
          unit: 'lb',
          valueCents: 45_000,
          grade: 'US No. 1',
        },
      ],
      programsState: {
        applications: [`${COLLATERAL_PLEDGE_PREFIX}FRUIT-F-001-0`],
        funds: {},
      },
    };
    const sold = invoke('sell_perennial_fruit', state, {
      lotId: 'FRUIT-F-001-0',
    });
    expect(sold.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(dataOf(sold)['enablingTool']).toBe('pay_off_lien');
    expect(sold.state).toBe(state);
  });

  test('an empty sell_perennial_fruit call is a boundary VALIDATION_ERROR', () => {
    const tool = findTool('sell_perennial_fruit');
    if (tool === undefined) throw new Error('missing tool');
    const validated = validateToolArgs(tool, {});
    expect(validated.ok).toBe(false);
    if (validated.ok) return;
    expect(validated.issues.length).toBeGreaterThan(0);
    expect(validated.issues.some((issue) => issue.path === '/')).toBe(true);
  });
});
