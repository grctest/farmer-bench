/** Ration-and-FCR farmer v6 remediation regressions (RF-02..RF-11). */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { addInfrastructureAsset } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { DAILY_FEED_KG_PER_HEAD } from '../../src/farmbench/engine/livestock-constants.ts';
import {
  FEED_COMPOSITION_CATALOG,
  FEED_HAZARD_QUALITY_FACTOR,
  feedHazardFromCatalog,
  herdRationStatus,
} from '../../src/farmbench/engine/livestock-ration.ts';
import * as reservesModule from '../../src/farmbench/engine/livestock-reserves.ts';
import {
  allocateProportionalShares,
  reserveAlerts,
} from '../../src/farmbench/engine/livestock-reserves.ts';
import { domainObservationAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../src/farmbench/engine/weather.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  availableToolsForState,
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-ration-fcr';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
  seed = SEED,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function withHerd(state: FarmState, patch: Partial<HerdState>): FarmState {
  const existing = state.livestock[0];
  if (existing === undefined) throw new Error('starting state has no herd');
  return {
    ...state,
    livestock: [{ ...existing, ...patch } as HerdState],
  };
}

function withLot(
  state: FarmState,
  id: string,
  productId: string,
  quantity = 1000,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      { id, productId, quantity, unit: 'kg', valueCents: quantity * 30 },
    ],
  };
}

function coldDay(state: FarmState): number {
  for (let day = 1; day <= 365; day += 1) {
    const weather = weatherForRunDay({
      seed: SEED,
      climate: state.climate,
      yearIndex: 0,
      day,
    });
    if (weather.tMinC <= -5) return day;
  }
  throw new Error('no cold day found');
}

describe('RF-02 — feed opt-in args reach the public schema', () => {
  test('allowIncompleteRation, rationPolicy and allowHazard validate and execute', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    for (const key of [
      'allowIncompleteRation',
      'allow_incomplete_ration',
      'rationPolicy',
      'ration_policy',
      'allowHazard',
    ]) {
      expect(properties?.[key]).toBeDefined();
    }
    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('manage_livestock missing');
    expect(
      validateToolArgs(tool, {
        action: 'feed',
        allowIncompleteRation: true,
        rationPolicy: 'strict',
        allowHazard: true,
      }).ok,
    ).toBe(true);

    const base = withLot(baseState(), 'L-HAY', 'hay', 1000);
    const herdId = base.livestock[0]?.id ?? '';
    const refused = invoke('manage_livestock', base, {
      action: 'feed',
      herdId,
      inventoryLotId: 'L-HAY',
      quantityKg: 10,
      rationPolicy: 'strict',
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(refused)['rejectionCode']).toBe('RATION_INCOMPLETE');
    expect(refused.state).toBe(base);

    const optedIn = invoke('manage_livestock', base, {
      action: 'feed',
      herdId,
      inventoryLotId: 'L-HAY',
      quantityKg: 10,
      rationPolicy: 'strict',
      allowIncompleteRation: true,
    });
    expect(optedIn.code).toBe('OK');
    const consumed = dataOf(optedIn)['consumedComponents'] as
      | { quantityKg: number }[]
      | undefined;
    expect(consumed?.length ?? 0).toBeGreaterThan(0);
  });
});

describe('RF-03 — reserve alerts use species needs', () => {
  test('a dairy herd with 50 kg feed shows under one day of cover', () => {
    const state = withHerd(baseState(), {
      speciesId: 'dairy_cow',
      head: 5,
      feedReserveKg: 50,
      feedReserveValueCents: 50 * 30,
      waterReserveL: 100_000,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    });
    const alerts = reserveAlerts(state, {
      tMinCPerHerd: () => 10,
      heatedWaterPerHerd: () => true,
    });
    const feedAlert = alerts.find((alert) => alert.id === 'reserve:feed:H-001');
    expect(feedAlert).toBeDefined();
    expect(feedAlert?.severity).toBe('high');
    const days = 50 / (DAILY_FEED_KG_PER_HEAD['dairy_cow'] * 5);
    expect(feedAlert?.message).toContain(String(Math.round(days * 10) / 10));
  });

  test('a layer flock with 1 kg for 10 hens reads ~0.9 day cover, not zero', () => {
    const state = withHerd(baseState(), {
      speciesId: 'layer',
      head: 10,
      feedReserveKg: 1,
      feedReserveValueCents: 1 * 30,
      waterReserveL: 100_000,
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    });
    const alerts = domainObservationAlerts(state, SEED);
    const feedAlert = alerts.find((alert) =>
      String(alert.message).includes('feed cover'),
    );
    expect(feedAlert).toBeDefined();
    expect(String(feedAlert?.message)).toContain('0.9d');
  });
});

describe('RF-05 — thermal reads are state-derived', () => {
  test('reserves ignores a spoofed tMinC and echoes it as ignored', () => {
    const base = baseState();
    const day = coldDay(base);
    const state = {
      ...withHerd(base, {
        waterQuality: { qualityScore: 1, frozenFraction: 0, heated: false },
      }),
      clock: { ...base.clock, day },
    };
    const derived = invoke('manage_livestock', state, {
      action: 'reserves',
      herdId: 'H-001',
    });
    const spoofed = invoke('manage_livestock', state, {
      action: 'reserves',
      herdId: 'H-001',
      tMinC: 20,
    });
    expect(derived.code).toBe('OK');
    expect(spoofed.code).toBe('OK');
    const derivedFrozen = dataOf(derived)['frozenWaterFraction'];
    expect(Number(derivedFrozen)).toBeGreaterThan(0);
    expect(dataOf(spoofed)['frozenWaterFraction']).toBe(derivedFrozen);
    expect(dataOf(spoofed)['ignoredArgs']).toContain('tMinC');
  });

  test('get_winter_ration ignores caller tMinC, shelterKind and heating', () => {
    const base = baseState();
    const day = coldDay(base);
    const state = {
      ...base,
      clock: { ...base.clock, day },
    };
    const result = invoke('get_winter_ration', state, {
      herdId: state.livestock[0]?.id ?? '',
      tMinC: 20,
      shelterKind: 'range',
      waterHeated: true,
      silageQuality: 10,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const weather = weatherForRunDay({
      seed: SEED,
      climate: state.climate,
      yearIndex: 0,
      day,
    });
    expect(data['tMinC']).toBe(weather.tMinC);
    expect(data['waterHeated']).toBe(false);
    expect(data['housing']).toBe('confined');
    for (const key of [
      'tMinC',
      'shelterKind',
      'waterHeated',
      'silageQuality',
    ]) {
      expect(data['ignoredArgs']).toContain(key);
    }
  });
});

describe('RF-04 — herdRationStatus names the next action', () => {
  test('zero-feed herd publishes feed enabling action', () => {
    const base = baseState();
    const state = withHerd(base, {
      feedReserveKg: 0,
      feedReserveValueCents: 0,
    });
    const result = invoke('get_herd_status', state, { herdId: 'H-001' });
    const herd = (dataOf(result)['herds'] as Record<string, unknown>[])[0];
    const status = herd?.['herdRationStatus'] as Record<string, unknown>;
    expect(status['enablingTool']).toBe('manage_livestock');
    expect(status['enablingAction']).toBe('feed');
    expect(status['dailyFeedKgPerHead']).toBeGreaterThan(0);
  });

  test('a covered, unfrozen herd publishes no enabling action', () => {
    const status = herdRationStatus({
      herdId: 'H-COVERED',
      speciesId: 'dairy_cow',
      fedComponents: [
        'tmr-ration',
        'hay',
        'silage',
        'cattle-grain',
        'mineral-mix',
      ],
      feedReserveKg: 10_000,
      feedReserveValueCents: 10_000 * 30,
      waterReserveL: 1_000_000,
      tMinC: 10,
      heatedWater: true,
      dailyFeedKg: 22,
      dailyWaterL: 80,
      head: 5,
    });
    expect(status.enablingTool).toBeUndefined();
    expect(status.enablingAction).toBeUndefined();
  });
});

describe('RF-06 — mix_tmr availability and description', () => {
  test('mix_tmr is withheld from a farm with no livestock', () => {
    const base = baseState();
    const withLivestock = availableToolsForState(base, 'M').map(
      (tool) => tool.name,
    );
    const withoutLivestock = availableToolsForState(
      { ...base, livestock: [] },
      'M',
    ).map((tool) => tool.name);
    expect(withLivestock).toContain('mix_tmr');
    expect(withoutLivestock).not.toContain('mix_tmr');
    const tool = findTool('mix_tmr');
    expect(tool?.description).toContain('40-85%');
  });
});

describe('RF-07 — proportional share allocation', () => {
  test('the deprecated sequential alias is gone and shares are order-independent', () => {
    expect('allocateSequentialShares' in reservesModule).toBe(false);
    const needs = [
      { id: 'C-1', feedNeed: 10, waterNeed: 10 },
      { id: 'C-2', feedNeed: 10, waterNeed: 10 },
    ];
    const first = allocateProportionalShares(needs, 15, 20);
    const reversed = allocateProportionalShares([...needs].reverse(), 15, 20);
    const byId = (rows: readonly { id: string; feedShare: number }[]) =>
      Object.fromEntries(rows.map((row) => [row.id, row.feedShare]));
    expect(byId(first)).toEqual(byId(reversed));
  });
});

describe('RF-08 — water failure names the reachable remedy', () => {
  test('a failed water_system structure points at manage_livestock repair', () => {
    const base = baseState();
    const broken = {
      ...base,
      finance: { ...base.finance, cashCents: 5_000_000 },
      structures: base.structures.map((structure) =>
        structure.id === 'water_system'
          ? { ...structure, condition: 0 }
          : structure,
      ),
    };
    const blocked = invoke('manage_livestock', broken, {
      action: 'water',
      herdId: 'H-001',
      quantityL: 10,
    });
    expect(blocked.code).toBe('PREREQUISITE');
    const blockedData = dataOf(blocked);
    expect(blockedData['enablingTool']).toBe('manage_livestock');
    expect(blockedData['waterAction']).toBe('repair');

    const repaired = invoke('manage_livestock', broken, {
      action: 'water',
      herdId: 'H-001',
      waterAction: 'repair',
    });
    expect(repaired.code).toBe('OK');
    const waterSystem = repaired.state.structures.find(
      (structure) => structure.id === 'water_system',
    );
    expect(waterSystem?.condition).toBe(100);
    expect(dataOf(repaired)['condition']).toBe(100);
  });

  test('a failed pump asset still points at repair_infrastructure_asset', () => {
    const base = baseState();
    const fieldId = base.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field');
    const withAsset = addInfrastructureAsset(base, {
      id: 'IF-PUMP',
      kind: 'pump',
      fieldId,
      conditionPct: 10,
      repairCostCents: 1_000,
    });
    const pumpFailed: FarmState = {
      ...withAsset,
      finance: { ...withAsset.finance, cashCents: 5_000_000 },
      extendedSystems: {
        ...withAsset.extendedSystems,
        infrastructure: {
          assets: (withAsset.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'IF-PUMP'
                ? {
                    ...asset,
                    failed: true,
                    failedYearIndex: base.clock.yearIndex,
                    failedDay: base.clock.day,
                  }
                : asset,
          ),
        },
      },
    };
    const blocked = invoke('manage_livestock', pumpFailed, {
      action: 'water',
      herdId: 'H-001',
      quantityL: 10,
    });
    expect(blocked.code).toBe('PREREQUISITE');
    expect(dataOf(blocked)['enablingTool']).toBe('repair_infrastructure_asset');
    const before = pumpFailed.finance.cashCents;
    expect(blocked.state.finance.cashCents).toBe(before);
  });
});

describe('RF-09 — feed and water quantities are integer-typed', () => {
  test('fractional quantityKg is rejected at the schema boundary', () => {
    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('manage_livestock missing');
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(
      (properties?.['quantity_kg'] as { type?: string } | undefined)?.type,
    ).toBe('integer');
    const validationProperties = (
      tool as unknown as {
        validationInputSchema?: { properties?: Record<string, unknown> };
      }
    ).validationInputSchema?.properties;
    expect(
      (validationProperties?.['quantityKg'] as { type?: string } | undefined)
        ?.type,
    ).toBe('integer');
    expect(validateToolArgs(tool, { action: 'feed', quantityKg: 1.5 }).ok).toBe(
      false,
    );
    expect(validateToolArgs(tool, { action: 'feed', quantityKg: 10 }).ok).toBe(
      true,
    );
  });
});

describe('RF-10 — per-SKU feed composition profiles', () => {
  test('cross-species grain resolves SPECIES_CROSS_USE and minerals keep copper', () => {
    expect(FEED_COMPOSITION_CATALOG['cattle-grain']).toBeDefined();
    expect(FEED_COMPOSITION_CATALOG['soy-meal']).toBeDefined();
    expect(FEED_COMPOSITION_CATALOG['fodder-roots']).toBeDefined();
    expect(FEED_COMPOSITION_CATALOG['layer-ration']).toBeDefined();
    expect(FEED_COMPOSITION_CATALOG['tmr-ration']).toBeDefined();
    expect(feedHazardFromCatalog('cattle-grain', 'sheep')?.code).toBe(
      'SPECIES_CROSS_USE',
    );
    expect(feedHazardFromCatalog('mineral-mix', 'sheep')?.code).toBe(
      'COPPER_TOXICITY',
    );
    expect(feedHazardFromCatalog('sheep-mineral', 'sheep')).toBeNull();
  });
});

describe('RF-11 — hazard band factors are distinct', () => {
  test('medium and high hazard lots produce different feed-quality factors', () => {
    expect(FEED_HAZARD_QUALITY_FACTOR.high).toBeLessThan(
      FEED_HAZARD_QUALITY_FACTOR.medium,
    );
    expect(FEED_HAZARD_QUALITY_FACTOR.medium).toBeLessThan(1);

    const runNight = (
      productId: string,
      patch: Record<string, unknown> = {},
    ) => {
      const base = baseState();
      const herd = base.livestock[0];
      if (herd === undefined) throw new Error('missing herd');
      const state: FarmState = {
        ...base,
        clock: { ...base.clock, day: 300 },
        inventory: [
          ...base.inventory,
          {
            id: 'LOT-HAZ',
            productId,
            quantity: 100_000,
            unit: 'kg',
            valueCents: 3_000_000,
            ...patch,
          },
        ],
        livestock: [
          {
            ...herd,
            id: 'H-HAZ',
            speciesId: 'beef_cow_calf',
            head: 10,
            valueCents: 300_000,
            healthPct: 100,
            feedReserveKg: 100_000,
            feedReserveValueCents: 3_000_000,
            waterReserveL: 100_000,
            housing: 'range',
            feedLot: { feedLotId: 'LOT-HAZ', components: [productId] },
            feedQuality: { qualityScore: 1, sourceId: 'LOT-HAZ' },
          } as HerdState,
        ],
      };
      const system = createLivestockSystem(catalog.animals);
      const next = system.run(state, {
        completedClock: { ...state.clock, phase: 'night' as const },
        seed: SEED,
      }) as FarmState;
      const nextHerd = next.livestock.find(
        (candidate) => candidate.id === 'H-HAZ',
      );
      return nextHerd?.healthPct ?? 100;
    };
    const medium = runNight('silage', { moisturePct: 20 });
    const high = runNight('cattle-grain');
    expect(medium).toBeGreaterThan(high);
  });
});
