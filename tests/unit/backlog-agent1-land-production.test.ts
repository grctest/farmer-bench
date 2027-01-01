/** Backlog agent 1: land/crop/weather/water/storage/machinery production fixes. */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../src/farmbench/core/calendar.ts';
import { blowoutProbabilityForField } from '../../src/farmbench/engine/agronomy-field-weather.ts';
import { runNightAutomations } from '../../src/farmbench/engine/automation.ts';
import { buyAutomationAsset } from '../../src/farmbench/engine/automation-assets.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { applyZoneDECommit } from '../../src/farmbench/engine/crop-zone-commit.ts';
import {
  ZONE_GDD_BASE_C,
  ZONE_GDD_TARGETS,
} from '../../src/farmbench/engine/crop-zones.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../src/farmbench/engine/flower-contract.ts';
import { buildFlowerCoolerStructure } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  type FieldDrainage,
} from '../../src/farmbench/engine/tile-drainage.ts';
import { frostHarvestGateForField } from '../../src/farmbench/engine/water-operations.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function wealthy(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
  };
}

function flowerStand(day = 160) {
  const crop = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (crop === undefined) throw new Error('missing cut_flowers catalog row');
  return {
    ...createCropStand({
      cropId: 'cut_flowers',
      baseTempC: 5,
      upperTempC: 30,
      gddTarget: 650,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 6_000,
      yieldUnit: FLOWER_SALE_UNIT,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 650,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 4,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'flowering' as const,
    gddAccrued: 650,
    biologicalYieldPerAcre: 6_000,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
      windows: (crop.cutting?.windows ?? []) as readonly FlowerCutWindow[],
      yearIndex: 0,
      day,
    }),
  };
}

function zonedFlowerState(options: { readonly cooler?: boolean } = {}) {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const stand = flowerStand();
  const state: FarmState = {
    ...base,
    clock: clockAtTick((160 - 1) * PHASES_PER_DAY),
    fields: [
      {
        ...field,
        acres: 1,
        zones: [
          {
            id: 'Z-01',
            acres: 0.5,
            standStatus: 'active' as const,
            cropStand: stand,
          },
          {
            id: 'Z-02',
            acres: 0.5,
            standStatus: 'active' as const,
            cropStand: stand,
          },
        ],
        zoneSoils: {},
        zoneHistories: {},
        fieldHistory: [],
      },
    ],
  };
  return options.cooler === true
    ? buildFlowerCoolerStructure(state, { clock: state.clock })
    : state;
}

function zonedHarvestOrder(state: FarmState) {
  return {
    id: 'WO-ZONE-FLOWERS',
    operation: 'harvest',
    fieldId: state.fields[0]?.id ?? 'F-001',
    acres: 1,
    zones: [
      { id: 'Z-01', acres: 0.5 },
      { id: 'Z-02', acres: 0.5 },
    ],
    machineId: null,
    operatorId: null,
    status: 'complete',
    effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
  } as unknown as Parameters<typeof applyZoneDECommit>[1];
}

describe('FFZ-02 zone GDD table covers flower crops', () => {
  test('cut_flowers and sunflower_flowers publish catalog GDD targets and bases', () => {
    expect(ZONE_GDD_TARGETS['cut_flowers']).toBe(650);
    expect(ZONE_GDD_TARGETS['sunflower_flowers']).toBe(720);
    expect(ZONE_GDD_BASE_C['cut_flowers']).toBe(5);
    expect(ZONE_GDD_BASE_C['sunflower_flowers']).toBe(6.7);
  });
});

describe('FFZ-01 zoned flower cut settles at the ambient tier without a cooler', () => {
  test('without a cooler the zone cut mints an ambient lot', () => {
    const state = zonedFlowerState();
    const order = zonedHarvestOrder(state);
    const staged: FarmState = {
      ...state,
      workOrders: [...state.workOrders, order],
    };
    const next = applyZoneDECommit(
      staged,
      order,
      'Z-01',
      state.clock,
      catalog.crops,
    );
    const ordinary = next.workOrders.find(
      (candidate) => candidate.id === 'WO-ZONE-FLOWERS',
    );
    expect(ordinary?.status).toBe('complete');
    expect(
      next.notices.some((notice) => notice.code === 'COOLING_REQUIRED'),
    ).toBe(false);
    const lots = next.inventory.filter(
      (lot) => lot.productId === 'cut_flowers',
    );
    expect(lots).toHaveLength(1);
    expect(lots[0]?.storageQuality?.holdingMode).toBe('no_cooler');
    expect(lots[0]?.storageQuality?.holdingTempC).toBeUndefined();
  });
});

describe('TD-01 install_tile honours bounded caller design', () => {
  test('caller spacing/depth/coefficient are applied and out-of-band rejected', () => {
    const state = wealthy();
    const fieldId = state.fields[0]?.id ?? '';
    const installed = tool('install_tile').invoke(
      state,
      {
        fieldId,
        spacingM: 20,
        depthM: 1.5,
        drainageCoefficientMmPerDay: 20,
      },
      { catalog },
    );
    expect(installed.code).toBe('OK');
    const tile = installed.state.fields.find((field) => field.id === fieldId)
      ?.drainage?.tile;
    expect(tile?.spacingM).toBe(20);
    expect(tile?.depthM).toBe(1.5);
    expect(tile?.drainageCoefficientMmPerDay).toBe(20);

    const rejected = tool('install_tile').invoke(
      wealthy(),
      { fieldId, spacingM: 999 },
      { catalog },
    );
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});

describe('TD-09 blowout probability prices tile age', () => {
  test('a persisted install year raises the probability as the tile ages', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const drainage: FieldDrainage = {
      acres: field.acres,
      tileInstalled: true,
      tile: { ...DEFAULT_TILE_SYSTEM },
      wetSpotFraction: 0.1,
      waterwayFraction: 0.05,
      installYearIndex: 0,
    };
    const withDrainage = {
      ...field,
      drainage: { ...field.drainage, ...drainage },
    };
    const young = blowoutProbabilityForField({
      field: withDrainage,
      rainMm: 25,
      windMs: 13,
      storm: true,
      yearIndex: 1,
    });
    const old = blowoutProbabilityForField({
      field: withDrainage,
      rainMm: 25,
      windMs: 13,
      storm: true,
      yearIndex: 10,
    });
    expect(old).toBeGreaterThan(young);
  });
});

describe('TD-08 automation Night leaves pond depth to agronomy', () => {
  test('the drainage night pass does not overwrite pondDepthMm', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          drainage: {
            acres: field.acres,
            tileInstalled: true,
            tile: { ...DEFAULT_TILE_SYSTEM },
            wetSpotFraction: 0.1,
            waterwayFraction: 0.05,
            pondDepthMm: 7,
          },
        },
      ],
    };
    const night = { ...state.clock, phase: 'night' as const };
    const { state: next } = runNightAutomations(state, night, 'td08');
    expect(next.fields[0]?.drainage?.pondDepthMm).toBe(7);
  });
});

describe('VA-07 line capacity follows shared structure condition', () => {
  test('a half-conditioned line processes only half its rated capacity', () => {
    const base = wealthy();
    const built = buildPostharvestLine(base, 'wash_pack', base.clock);
    if (!built.ok) throw new Error(`build failed ${built.code}`);
    const lineId = built.state.extendedSystems?.postharvest?.lines[0]?.id;
    if (lineId === undefined) throw new Error('missing line id');
    const condition50: FarmState = {
      ...built.state,
      structures: built.state.structures.map((structure) =>
        structure.id === lineId ? { ...structure, condition: 50 } : structure,
      ),
      inventory: [
        {
          id: 'LOT-VA07',
          productId: 'potato',
          quantity: 10_000,
          unit: 'kg',
          valueCents: 100_000,
        },
        ...built.state.inventory,
      ],
    };
    const processed = processHarvestLot(
      condition50,
      'LOT-VA07',
      lineId,
      condition50.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new Error('processing failed');
    const graded = processed.state.inventory.find((lot) =>
      lot.id.startsWith('LOT-VA07-GRADED'),
    );
    expect(graded?.quantity).toBeLessThanOrEqual(2_000);
  });
});

describe('F-07-05 elevator allows a second partial settlement', () => {
  function withLot(id: string): FarmState {
    const base = wealthy();
    return {
      ...base,
      inventory: [
        ...base.inventory.filter((lot) => lot.id !== id),
        {
          id,
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          grade: 'US No. 1',
          storageStructureId: 'elevator',
        },
      ],
    };
  }

  test('two same-day partial settlements post distinct tickets', () => {
    const state = withLot('L-F0705');
    const first = tool('settle_elevator').invoke(
      state,
      { lotId: 'L-F0705', quantityBu: 40 },
      { catalog },
    );
    expect(first.code).toBe('OK');
    const second = tool('settle_elevator').invoke(
      first.state,
      { lotId: 'L-F0705', quantityBu: 40 },
      { catalog },
    );
    expect(second.code).toBe('OK');
    const firstTicket =
      first.data && (first.data as { ticketId?: string }).ticketId;
    const secondTicket =
      second.data && (second.data as { ticketId?: string }).ticketId;
    expect(firstTicket).toBeDefined();
    expect(secondTicket).toBeDefined();
    expect(firstTicket).not.toBe(secondTicket);
    const replay = tool('settle_elevator').invoke(
      second.state,
      { ticketId: secondTicket },
      { catalog },
    );
    expect(replay.code).toBe('ALREADY_SETTLED');
  });
});

describe('GAT-10 farm-wide automation kinds cannot be duplicated via linkedId', () => {
  test('a second generator with a different link is refused', () => {
    const rich = wealthy();
    const first = buyAutomationAsset(
      rich,
      'generator_auto_transfer',
      'F-001',
      rich.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error('first purchase failed');
    const second = buyAutomationAsset(
      first.state,
      'generator_auto_transfer',
      'F-002',
      rich.clock,
    );
    expect(second).toMatchObject({ ok: false, code: 'ALREADY_INSTALLED' });
  });

  test('an unknown linkedId for a scoped kind is refused', () => {
    const rich = wealthy();
    const result = buyAutomationAsset(
      rich,
      'auto_feeder',
      'NO-SUCH-HERD',
      rich.clock,
    );
    expect(result).toMatchObject({ ok: false, code: 'UNKNOWN_ID' });
  });
});

describe('IPM-07 scout_field persists the noised observation and precision', () => {
  test('stored pressure and uncertainty match the published projection', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const state: FarmState = {
      ...base,
      clock: clockAtTick((160 - 1) * PHASES_PER_DAY),
      fields: [{ ...field, cropStand: flowerStand() }],
    };
    const result = tool('scout_field').invoke(
      state,
      { fieldId: field.id },
      { catalog, seed: 'ipm-07-scout' },
    );
    expect(result.code).toBe('OK');
    const entry = result.state.fields[0]?.scoutingHistory?.[0];
    expect(entry).toBeDefined();
    const data = result.data as {
      readonly noiseMultiplier: number;
      readonly weeds: number;
      readonly insects: number;
      readonly disease: number;
    };
    const expectedUncertainty =
      Math.round(
        Math.min(
          1,
          Math.max(0, 1 - Math.max(0.05, 1 - 0.55 * data.noiseMultiplier)),
        ) * 1000,
      ) / 1000;
    expect(entry?.uncertainty).toBeCloseTo(expectedUncertainty, 5);
    const observedMax = Math.max(data.weeds, data.insects, data.disease);
    expect(entry?.pressure).toBeCloseTo(observedMax, 1);
  });
});

describe('OBS-02 frost harvest gate has one authority', () => {
  test('a tender field below threshold gates with an override warning', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const withStand = {
      ...field,
      cropStand: {
        ...flowerStand(),
        cropId: 'corn',
        stage: 'mature' as const,
      },
    };
    const verdict = frostHarvestGateForField(withStand, -5);
    expect(verdict.gated).toBe(true);
    expect(verdict.requiresOverride).toBe(true);
  });
});
