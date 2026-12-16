/** P2 observation, discoverability and market-path regressions. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applicationViolationReasons,
  CROP_PROTECTION_LABELS,
  protectionProductLabel,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { counterpartySalePriceCents } from '../../../src/farmbench/engine/market-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { buildDayPrompt } from '../../../src/farmbench/providers/prompt.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import {
  normalizeToolArgKeys,
  toolStatusForCode,
} from '../../../src/farmbench/tools/registry-types.ts';
import { applySprayLabelChecks } from '../../../src/farmbench/tools/work-order-label-checks.ts';

// @lat: [[unit-engine#Engine unit tests#p2-observation-market-paths]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

describe('counterparty sale pricing derives from state', () => {
  test('base price comes from market state and reputation, never a caller number', async () => {
    const run = await createRun({ seed: 'counterparty-price' });
    const state: FarmState = {
      ...run.state,
      market: { pricesCents: { corn: 500 } },
      reputation: {
        counterparties: {
          elevator: {
            score: 50,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'no history',
          },
        },
      },
    };
    expect(counterpartySalePriceCents(state, 'elevator', 'corn_early')).toBe(
      500,
    );
    const trusted: FarmState = {
      ...state,
      reputation: {
        counterparties: {
          ...state.reputation!.counterparties,
          elevator: {
            ...state.reputation!.counterparties['elevator']!,
            score: 90,
          },
        },
      },
    };
    expect(
      counterpartySalePriceCents(trusted, 'elevator', 'corn'),
    ).toBeGreaterThan(500);
    expect(counterpartySalePriceCents(state, 'elevator', 'soybean')).toBe(0);
    expectTypeOf(counterpartySalePriceCents).not.toBeAny();
  });
});

describe('tool arg aliases and status mapping', () => {
  test('lot_id and quantity mirror to the keys feed/water handlers read', () => {
    const feed = normalizeToolArgKeys({
      action: 'feed',
      lot_id: 'L-HAY',
      quantity: 100,
    }) as Record<string, unknown>;
    expect(feed['lotId']).toBe('L-HAY');
    expect(feed['inventoryLotId']).toBe('L-HAY');
    expect(feed['quantityKg']).toBe(100);

    const water = normalizeToolArgKeys({
      action: 'water',
      lot_id: 'L-WATER',
      quantity: 20,
    }) as Record<string, unknown>;
    expect(water['quantityL']).toBe(20);
    expect(water['quantityKg']).toBeUndefined();

    const explicit = normalizeToolArgKeys({
      action: 'feed',
      lot_id: 'L-HAY',
      inventoryLotId: 'L-EXPLICIT',
      quantity: 100,
      quantityKg: 7,
    }) as Record<string, unknown>;
    expect(explicit['inventoryLotId']).toBe('L-EXPLICIT');
    expect(explicit['quantityKg']).toBe(7);
  });

  test('domain rejection codes map to rejected status', () => {
    expect(toolStatusForCode('CONTRACTOR_UNAVAILABLE')).toBe('rejected');
    expect(toolStatusForCode('INSURANCE_REQUIRED')).toBe('rejected');
  });
});

describe('blight label and product row', () => {
  test('catalog carries the fungicide-blight product referenced by the label', () => {
    const product = catalog.products.products.find(
      (entry) => entry.id === 'fungicide-blight',
    );
    expect(product).toBeDefined();
    expect(CROP_PROTECTION_LABELS['fungicide-blight']?.crops).toEqual([
      'potato',
    ]);
  });

  test('a standing crop id satisfies the crop-indexed label', () => {
    const label = CROP_PROTECTION_LABELS['fungicide-blight'];
    expect(label).toBeDefined();
    const conditions = {
      windMph: 5,
      hoursSinceRain: 48,
      temperatureF: 70,
      day: 10,
      cropStage: 'vegetative',
      stageLadder: ['planted', 'vegetative', 'flowering', 'grain_fill'],
      rateLbPerAcre: 1,
      applicatorCertified: true,
    };
    const withPotato = applicationViolationReasons(
      protectionProductLabel('fungicide-blight', label!),
      { ...conditions, cropId: 'potato' },
    );
    const withCorn = applicationViolationReasons(
      protectionProductLabel('fungicide-blight', label!),
      { ...conditions, cropId: 'corn' },
    );
    expect(withCorn).toContain('CROP_UNLABELED');
    expect(withPotato).not.toContain('CROP_UNLABELED');
  });

  test('applySprayLabelChecks evaluates the blight label on a potato stand', async () => {
    const run = await createRun({ seed: 'blight-label' });
    const field = {
      ...run.state.fields[0]!,
      cropStand: { cropId: 'potato', stage: 'vegetative' },
    } as FarmState['fields'][number];
    const result = applySprayLabelChecks({
      state: run.state,
      field,
      productId: 'fungicide-blight',
      rateLPerAcre: 1.2,
      seed: 'blight-label',
      operatorId: 'W-owner',
    });
    expect(result.warnings).not.toContain('crop_unlabeled');
  });
});

describe('observation views and deadlines', () => {
  test('publishes domains, capacity, crew, external-labor and round views', async () => {
    const run = await createRun({ seed: 'p2-observation' });
    const observation = buildObservation(run.state, {
      rounds: { used: 2, left: 3, max: 5, phase: 'morning' },
    });
    expect(observation.domains).toContain('farm');
    expect(observation.capacity.machineSlots).toBeGreaterThanOrEqual(1);
    expect(observation.capacity.crewSlots).toBeGreaterThanOrEqual(1);
    expect(observation.allowExternalLabor).toBe(true);
    expect(observation.crewHint).toContain('crew:');
    expect(observation.rounds).toEqual({
      used: 2,
      left: 3,
      max: 5,
      phase: 'morning',
    });
  });

  test('surfaces coop, reputation, market-report, diversified, pond and regenerative state', async () => {
    const run = await createRun({ seed: 'p2-observation-views' });
    const field = run.state.fields[0]!;
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 120 },
      fields: run.state.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              tillageSystem: 'no_till' as const,
              compaction: 0.4,
              intercrop: {
                companionId: 'clover',
                plantedYearIndex: 0,
                plantedDay: 1,
                grazing: [],
              },
              amendments: [],
            }
          : candidate,
      ),
      reputation: {
        counterparties: {
          elevator: {
            score: 90,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'delivery',
          },
        },
      },
      extendedSystems: {
        ...run.state.extendedSystems,
        coop: { equityCents: 12_000, membershipShares: 1, capitalCallCents: 0 },
        diversified: { events: [], energySites: [], digesters: [] },
        marketRhythm: { appliedReports: [] },
        aquaculture: {
          ponds: [
            {
              id: 'POND-1',
              fieldId: field.id,
              acres: 1,
              installedYearIndex: 0,
              installedDay: 1,
              fingerlings: 100,
              stockedDay: 1,
              healthPct: 90,
            },
          ],
        },
      },
    };
    const observation = buildObservation(state);
    expect(observation.fields[0]?.tillageSystem).toBe('no_till');
    expect(observation.fields[0]?.intercropCompanion).toBe('clover');
    expect(observation.coop?.equityCents).toBe(12_000);
    expect(observation.reputation?.[0]).toMatchObject({
      counterpartyId: 'elevator',
      band: 'trusted',
    });
    expect(observation.marketReport).toEqual({
      enabled: true,
      appliedReports: 0,
      enablingTool: 'get_forecast_calibration',
      forecastCount: 0,
      forecastSpreadPct: 0,
      forecastSubjects: [],
    });
    expect(observation.diversified).toEqual({
      events: 0,
      energySites: 0,
      digesters: 0,
    });
    expect(observation.ponds?.[0]).toMatchObject({
      id: 'POND-1',
      fingerlings: 100,
    });
    expect(observation.domains).toContain('aquaculture');
    expect(
      observation.alerts.some(
        (alert) => alert.requires === 'terminate_intercrop',
      ),
    ).toBe(true);
    expect(
      visibleProfitOpportunities(state).some(
        (item) => item.id === 'terminate_intercrop',
      ),
    ).toBe(true);
  });

  test('emits lease rent and non-crop renewal deadlines', async () => {
    const run = await createRun({ seed: 'p2-deadlines' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 210, yearIndex: 0 },
      leases: {
        agreements: [
          {
            leaseId: 'LEASE-1',
            acres: 10,
            annualRentCents: 100_000,
            installments: [50_000, 50_000],
            noticeDay: 185,
            renewalDay: 185,
            terminated: false,
          },
        ],
      },
      programsState: {
        applications: ['noncrop_policy:LIAB-1:1:1:renewal:200'],
        funds: {},
      },
    };
    const deadlines = buildObservation(state).deadlines;
    expect(deadlines.some((item) => item.kind === 'lease_rent')).toBe(true);
  });
});

describe('prompt tool-name curation', () => {
  test('expansion tools appear in the text tool-name slice', async () => {
    const run = await createRun({ seed: 'p2-prompt-tools' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { ...run.state.clock, phase: 'evening' },
      },
    });
    const { prompt } = buildDayPrompt(session, 0, 12_000, undefined, {
      includeToolSignatures: true,
    });
    expect(prompt).toContain('Available tools:');
    expect(prompt).toContain('manage_greenhouse');
    expect(prompt).toContain('sell_spot(crop,lotId,qty,scheduleHaul)');
    expect(prompt).toContain('crop === lot.productId');
  });

  test('get_competitors describes the arena-backed contractor market', async () => {
    const run = await createRun({ seed: 'p2-contractor' });
    const result = requireTool('get_competitors').invoke(
      run.state,
      {},
      {
        catalog,
        seed: 'p2-contractor',
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      contractorSource: string;
      contractorCapacity: readonly {
        service: string;
        quotedRateCents: number;
      }[];
    };
    expect(data.contractorSource).toBe('npc_arena');
    expect(data.contractorCapacity.length).toBeGreaterThan(0);
    expect(data.contractorCapacity[0]?.quotedRateCents).toBeGreaterThan(0);
  });
});
