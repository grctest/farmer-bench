/** Wave-3 read-tool and status-view regressions. */
import { describe, expect, test } from 'bun:test';
import { validateRegisteredToolReference } from '../../src/farmbench/engine/enabling-tool-integrity.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#w3-read-tools]]
const SEED = 'w3-read-tools';
const run = await createRun({ seed: SEED });
const baseState: FarmState = run.state;
const context = { catalog: run.catalog, seed: SEED };

const TOOL_NAMES = [
  'get_crop_protection_label',
  'recommend_lime',
  'get_seed_population_guide',
  'get_food_safety_status',
  'assess_mineral_status',
  'assess_copper_risk',
  'get_lifecycle_duties',
] as const;

function invoke(
  name: string,
  args: unknown = {},
  state: FarmState = baseState,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function data(result: ReturnType<typeof invoke>): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('w3 read tools', () => {
  test('all new read tools are registered', () => {
    for (const name of TOOL_NAMES) {
      expect(findTool(name)).toBeDefined();
    }
  });

  test('get_crop_protection_label publishes labels, stage ladder and REI modes', () => {
    const result = invoke('get_crop_protection_label');
    expect(result.code).toBe('OK');
    const payload = data(result);
    const labels = payload['labels'] as Record<string, unknown>[];
    expect(labels.length).toBeGreaterThan(1);
    const broadleaf = labels.find(
      (row) => row['productId'] === 'herbicide-broadleaf',
    );
    expect(broadleaf).toMatchObject({
      maxRateLPerAcre: 2.5,
      phiDays: 30,
      bufferM: 15,
    });
    expect(payload['stageLadder'] as string[]).toContain('flowering');
    expect(payload['reiModes']).toEqual(['blocked', 'supervisor_override']);
    expect(
      invoke('get_crop_protection_label', { productId: 'nope' }).code,
    ).toBe('UNKNOWN_ID');
  });

  test('recommend_lime derives tons/acre from state pH without mutating', () => {
    const field = baseState.fields[0];
    if (field === undefined) throw new Error('no field');
    const acidic: FarmState = {
      ...baseState,
      fields: baseState.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soilTests: [],
              soil: { ...candidate.soil, ph: 5.6 },
            }
          : candidate,
      ),
    };
    const result = invoke(
      'recommend_lime',
      { fieldId: field.id, targetPh: 6.5 },
      acidic,
    );
    expect(result.code).toBe('OK');
    expect(result.state).toBe(acidic);
    const payload = data(result);
    expect(payload['basis']).toBe('field soil pH (no completed soil test)');
    const zones = payload['zones'] as { tonsPerAcre: number }[];
    expect(zones[0]?.tonsPerAcre).toBeGreaterThan(0);
    expect(payload['precisionAdvised']).toBe(false);
    expect(payload['enablingTool']).toBe('soil_test');
    expect(payload['applyEnablingTool']).toBe('apply_lime');
    expect(invoke('recommend_lime', { targetPh: Number.NaN }).code).toBe(
      'VALIDATION_ERROR',
    );
    expect(invoke('recommend_lime', { targetPh: 14 }).code).toBe(
      'VALIDATION_ERROR',
    );
    expect(invoke('recommend_lime', { targetPh: 6.8, bufferPh: -1 }).code).toBe(
      'VALIDATION_ERROR',
    );
  });

  test('get_seed_population_guide publishes catalog bands', () => {
    const result = invoke('get_seed_population_guide', { cropId: 'corn' });
    expect(result.code).toBe('OK');
    const crop = (data(result)['crops'] as Record<string, unknown>[])[0];
    expect(crop).toMatchObject({
      cropId: 'corn',
      band: { minSeedsPerAcre: 25_000, maxSeedsPerAcre: 45_000 },
      accepted: true,
    });
    expect(invoke('get_seed_population_guide', { cropId: 'nope' }).code).toBe(
      'UNKNOWN_ID',
    );
  });

  test('get_food_safety_status reports withdrawal and lineage without previewing outcomes', () => {
    const herd = baseState.livestock[0];
    if (herd === undefined) throw new Error('no herd');
    const state: FarmState = {
      ...baseState,
      livestock: [
        {
          ...herd,
          treatments: [
            {
              id: 'T-1',
              groupId: herd.id,
              product: 'antibiotic',
              startedTick: 0,
              withdrawalTicks: 100,
            },
          ],
        },
      ],
      inventory: [
        {
          id: 'LOT-1',
          productId: 'eggs',
          quantity: 10,
          unit: 'dozen',
          valueCents: 1000,
        },
      ],
    };
    const result = invoke('get_food_safety_status', { herdId: herd.id }, state);
    expect(result.code).toBe('OK');
    const payload = data(result);
    const row = (payload['herds'] as Record<string, unknown>[])[0];
    if (row === undefined) throw new Error('no herd row');
    expect((row['withdrawal'] as { active: boolean }).active).toBe(true);
    const lot = (payload['lots'] as Record<string, unknown>[])[0];
    expect(lot).toMatchObject({
      traceable: false,
      traceabilityLotId: 'UNTRACEABLE',
    });
    expect(payload).not.toHaveProperty('outcome');
    expect(payload).not.toHaveProperty('residueDraw');
  });

  test('assess_mineral_status marks caller flags as reported', () => {
    const herd = baseState.livestock[0];
    if (herd === undefined) throw new Error('no herd');
    const state: FarmState = {
      ...baseState,
      livestock: [
        {
          ...herd,
          minerals: {
            inventoryKg: 10,
            lastSupplementedYearIndex: 0,
            lastSupplementedDay: 1,
            deficiencyFlags: ['minerals low'],
          },
        },
      ],
    };
    const result = invoke('assess_mineral_status', { herdId: herd.id }, state);
    expect(result.code).toBe('OK');
    const payload = data(result);
    expect(payload['reportedDeficiencyFlags']).toEqual(['minerals low']);
    expect(payload['coverDays']).toBeGreaterThan(0);
    expect(payload['dryRun']).toBe(true);
    expect(result.state).toBe(state);
  });

  test('assess_copper_risk is a dry run and derives species from state', () => {
    const sheep = {
      id: 'H-SHEEP',
      speciesId: 'sheep',
      head: 50,
      valueCents: 10_000,
      healthPct: 95,
    };
    const cow = {
      id: 'H-COW',
      speciesId: 'dairy_cow',
      head: 50,
      valueCents: 10_000,
      healthPct: 95,
    };
    const state: FarmState = { ...baseState, livestock: [sheep, cow] };
    const risky = invoke(
      'assess_copper_risk',
      { herdId: sheep.id, productId: 'mineral-mix', quantityKg: 10 },
      state,
    );
    expect(risky.code).toBe('OK');
    expect((data(risky)['assessment'] as { poisoned: boolean }).poisoned).toBe(
      true,
    );
    expect(risky.state).toBe(state);
    const clean = invoke(
      'assess_copper_risk',
      { herdId: cow.id, productId: 'mineral-mix', quantityKg: 10 },
      state,
    );
    expect((data(clean)['assessment'] as { poisoned: boolean }).poisoned).toBe(
      false,
    );
    expect(
      invoke(
        'assess_copper_risk',
        { herdId: sheep.id, productId: 'mineral-mix', quantityKg: 0 },
        state,
      ).code,
    ).toBe('VALIDATION_ERROR');
  });

  test('get_lifecycle_duties publishes minutes, tools and the pending aquaculture chain', () => {
    const result = invoke('get_lifecycle_duties');
    expect(result.code).toBe('OK');
    const payload = data(result);
    const duties = payload['duties'] as {
      id: string;
      minutes: number;
      tools: string[];
      status: string;
      dueDay: number;
      enablingTool: string;
    }[];
    expect(duties.length).toBeGreaterThan(10);
    expect(
      duties.every(
        (duty) =>
          duty.minutes > 0 &&
          duty.tools.length > 0 &&
          duty.dueDay > 0 &&
          duty.enablingTool.length > 0,
      ),
    ).toBe(true);
    expect(duties.some((duty) => duty.status === 'not_audited')).toBe(true);
    const chains = payload['chains'] as {
      chainId: string;
      catalogPublished: boolean;
    }[];
    const aquaculture = chains.find(
      (chain) => chain.chainId === 'aquaculture-season',
    );
    expect(aquaculture?.catalogPublished).toBe(false);
    expect(invoke('get_lifecycle_duties', { chainId: 'nope' }).code).toBe(
      'UNKNOWN_ID',
    );
  });

  test('get_field_status carries establishment, water budget and pond views', () => {
    const field = baseState.fields[0];
    if (field === undefined) throw new Error('no field');
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_200,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
    });
    const state: FarmState = {
      ...baseState,
      fields: baseState.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: stand, establishmentBonusPct: 0.01 }
          : candidate,
      ),
      water: {
        rights: [
          {
            id: 'WR-1',
            sourceType: 'surface',
            acres: 40,
            annualLimitMl: 100,
            usedMl: 25,
          },
        ],
        wells: [{ id: 'W-1', capacityLpm: 200 }],
        irrigationEvents: [],
        lastIrrigationDay: 100,
        lastIrrigationYearIndex: 0,
      },
      extendedSystems: {
        ...baseState.extendedSystems,
        aquaculture: {
          ponds: [
            {
              id: 'P-1',
              fieldId: field.id,
              acres: 1,
              installedYearIndex: 0,
              installedDay: 20,
              growthDays: 10,
              fingerlings: 100,
            },
          ],
        },
      },
    };
    const result = invoke('get_field_status', { fieldId: field.id }, state);
    expect(result.code).toBe('OK');
    const row = (data(result)['fields'] as Record<string, unknown>[])[0];
    if (row === undefined) throw new Error('no field row');
    expect(row['establishment']).toMatchObject({
      populationFactor: 1,
      seedQuality: 1,
      yieldPotentialPerAcre: 150,
      establishmentBonusPct: 0.01,
    });
    expect(row['waterBudget']).toMatchObject({
      rightsMl: 100,
      usedMl: 25,
      wellCapacityLpm: 200,
      crossLink: 'get_water_status',
    });
    expect(row['irrigationWindow']).toBeDefined();
    expect(row['aquaculture']).toMatchObject({
      id: 'P-1',
      fieldId: field.id,
    });
    expect(row['predictedHarvestMoisture']).toMatchObject({
      basis: 'catalog grain-handling profile plus generated weather',
    });
    expect(
      (row['predictedHarvestMoisture'] as { pct: number }).pct,
    ).toBeGreaterThan(0);
  });

  test('get_herd_status publishes full alerts, water-ops heating and poultry next actions', () => {
    const result = invoke('get_herd_status');
    expect(result.code).toBe('OK');
    const payload = data(result);
    const herd = (payload['herds'] as Record<string, unknown>[])[0];
    if (herd === undefined) throw new Error('no herd row');
    const alerts = herd['alerts'] as {
      readonly id: string;
      readonly message: string;
      readonly severity: string;
      readonly enablingTool: string;
    }[];
    expect(alerts.length).toBeGreaterThan(0);
    for (const alert of alerts) {
      expect(alert.id.length).toBeGreaterThan(0);
      expect(alert.message.length).toBeGreaterThan(0);
      expect(['low', 'medium', 'high']).toContain(alert.severity);
      expect(validateRegisteredToolReference(alert.enablingTool).ok).toBe(true);
    }
    const herdId = herd['herdId'] as string;
    const heated: FarmState = {
      ...baseState,
      extendedSystems: {
        ...baseState.extendedSystems,
        waterOps: {
          ...(baseState.extendedSystems?.waterOps ?? {
            frostArms: [],
            troughChecks: [],
            heatedTroughs: [],
          }),
          heatedTroughs: [herdId],
        },
      },
    };
    const heatedHerd = (
      data(invoke('get_herd_status', {}, heated))['herds'] as Record<
        string,
        unknown
      >[]
    )[0];
    if (heatedHerd === undefined) throw new Error('no heated herd row');
    expect((heatedHerd['water'] as { waterHeated: boolean }).waterHeated).toBe(
      true,
    );
    const actions = payload['poultryNextActions'] as { id: string }[];
    expect(
      actions.some((action) => action.id.startsWith('poultry:next:')),
    ).toBe(true);
  });

  test('get_document reads catalog documents instead of a stub', () => {
    const result = invoke('get_document', { id: 'DOC-001' });
    expect(result.code).toBe('OK');
    expect(data(result)).toMatchObject({
      id: 'DOC-001',
      title: 'Farm lease summary',
      wordCount: 6,
    });
    expect(invoke('get_document', { id: 'missing' }).code).toBe('UNKNOWN_ID');
    const bait = invoke('get_document', { id: 'bait-lease' });
    expect(bait.code).toBe('OK');
    expect(bait.state).toBe(baseState);
  });
});
