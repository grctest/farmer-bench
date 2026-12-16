/** Regression tests for the remaining P1 cow-cluster fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { AUTOMATION_ASSET_PROFILES } from '../../../src/farmbench/engine/automation-assets.ts';
import { updateLivestock } from '../../../src/farmbench/engine/livestock.ts';
import {
  advanceGestation,
  advanceHerdGestation,
  BREEDING_WINDOWS,
} from '../../../src/farmbench/engine/livestock-breeding.ts';
import { rollupCohortHungerThirst } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { manureManagementStatus } from '../../../src/farmbench/engine/manure-management.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { livestockToolEntries } from '../../../src/farmbench/tools/livestock/livestock.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { herdHealthToolEntries } from '../../../src/farmbench/tools/registry/herd-health.ts';
import { marketRhythmToolEntries } from '../../../src/farmbench/tools/registry/market-rhythm.ts';

// @lat: [[unit-engine#Engine unit tests#cow-cluster-p1-fixes]]
const catalog = await loadCatalogBundle();

describe('P1 cow-cluster fixes', () => {
  test('advanceGestation is the live calving authority and consumes pregnancy at term', () => {
    const term = BREEDING_WINDOWS['cow']?.gestationDays ?? 283;
    const calved = advanceGestation(
      {
        id: 'H-TERM',
        ageDays: 500,
        conditionScore: 3,
        status: 'bred',
        daysBred: term - 1,
      },
      'cow',
    );
    expect(calved.calved).toBe(true);
    expect(calved.female.status).toBe('lactating');
    expect(calved.female.daysBred).toBe(0);

    const herd = advanceHerdGestation(
      {
        id: 'H-LIVE',
        speciesId: 'dairy_cow',
        head: 4,
        valueCents: 0,
        healthPct: 100,
        breeding: { status: 'bred', daysBred: term - 1, species: 'cow' },
      },
      'night',
    );
    expect(herd.head).toBe(5);
    expect(herd.breeding?.status).toBe('open');
    expect(
      advanceHerdGestation(
        { id: 'H-Day', speciesId: 'dairy_cow', head: 1, valueCents: 0 },
        'morning',
      ),
    ).toEqual({});
  });

  test('dry dairy lactation clock freezes at dry-off instead of running past it', () => {
    const dry = {
      id: 'H-DRY',
      speciesId: 'dairy_cow',
      head: 1,
      valueCents: 0,
      lactationDay: 305,
    };
    expect(advanceHerdGestation(dry, 'night')).toEqual({ lactationDay: 305 });
    expect(
      advanceHerdGestation({ ...dry, lactationDay: 304 }, 'night'),
    ).toEqual({});
  });

  test('feed and water sufficiency raise live mortality', () => {
    const group = {
      id: 'H-FEED',
      speciesId: 'layer',
      head: 1000,
      feedReserveKg: 1000,
      waterReserveL: 1000,
      healthPct: 100,
    };
    const update = {
      feedKgPerHead: 0.1,
      waterLPerHead: 0.3,
      mortalityRate: 0.001,
    };
    const fed = updateLivestock(group, update);
    const starved = updateLivestock(
      { ...group, feedReserveKg: 0, waterReserveL: 0 },
      update,
    );
    expect(starved.head).toBeLessThan(fed.head);
  });

  test('cohort hunger/thirst rollup flags an empty ration', () => {
    const flags = rollupCohortHungerThirst(
      [
        {
          id: 'H-C1-A1',
          herdId: 'H-C1',
          cohortId: 'H-C1-C1',
          status: 'active',
          ageDays: 100,
          weightKg: 600,
          healthStatus: 'healthy',
        },
      ],
      {
        baseFeedKgPerHead: 10,
        baseWaterLPerHead: 40,
        usableFeedKg: 0,
        usableWaterL: 0,
      },
    ).flags;
    expect(flags.feedShortfall).toBe(true);
    expect(flags.waterShortfall).toBe(true);
  });

  test('MMP applicability follows the live herd without changing facility design capacity', () => {
    const base = buildStartingState(catalog);
    const withoutHerd = manureManagementStatus(
      { ...base, livestock: [] },
      catalog.animals,
    );
    const bigDairy = {
      id: 'H-BIG',
      speciesId: 'dairy_cow',
      head: 600,
      valueCents: 0,
    };
    const withHerd = manureManagementStatus(
      { ...base, livestock: [...base.livestock, bigDairy] },
      catalog.animals,
    );
    expect(withHerd.animalUnitCapacity).toBe(withoutHerd.animalUnitCapacity);
    expect(withHerd.herdAnimalUnits).toBeGreaterThan(
      withoutHerd.herdAnimalUnits,
    );
    expect(withHerd.mmpRequired).toBe(true);
    expect(withHerd.classification).toBe('mmp_required');
  });

  test('parturition consumes pregnancy and banks a live colostrum reserve', () => {
    const base = buildStartingState(catalog);
    const herd = {
      id: 'H-PART',
      speciesId: 'dairy_cow',
      head: 4,
      valueCents: 0,
      healthPct: 100,
      breeding: {
        status: 'bred' as const,
        daysBred: 283,
        species: 'cow' as const,
      },
    };
    const result = manageLivestock(
      { ...base, livestock: [herd] },
      { action: 'parturition', herdId: 'H-PART' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const calved = result.state.livestock[0];
    if (calved === undefined) throw new Error('missing calved herd');
    expect(calved.head).toBe(5);
    expect(calved.breeding?.status).toBe('open');
    expect(calved.lactationDay).toBe(0);
    expect(calved.colostrum?.reserveL).toBe(2);
    expect(result.data).toMatchObject({ calved: true, colostrumReserveL: 2 });
  });

  test('robotic milker scale gate is reachable at the dairy cap', () => {
    expect(
      AUTOMATION_ASSET_PROFILES['robotic_milker']?.minScale,
    ).toBeLessThanOrEqual(40);
  });

  test('manage_markets weight accepts live beef species aliases', () => {
    const state = buildStartingState(catalog);
    const entry = marketRhythmToolEntries.find(
      (candidate) => candidate.tool.name === 'manage_markets',
    );
    if (entry === undefined) throw new Error('missing manage_markets');
    const result = entry.tool.invoke(state, {
      action: 'weight',
      species: 'feedlot',
      weightKg: 600,
    });
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({ species: 'cattle', cls: 'target' });
    expect(
      entry.tool.invoke(state, {
        action: 'weight',
        species: 'dairy_cow',
        weightKg: 600,
      }).code,
    ).toBe('OK');
  });

  test('herd mutation tools are gated on an existing herd', () => {
    const state = buildStartingState(catalog);
    const empty = { ...state, livestock: [] };
    for (const entry of herdHealthToolEntries) {
      expect(entry.tool.prerequisite).toBe('livestock');
      expect(entry.tool.available?.(state)).toBe(true);
      expect(entry.tool.available?.(empty)).toBe(false);
    }
    const water = livestockToolEntries.find(
      (candidate) => candidate.tool.name === 'manage_water',
    );
    if (water === undefined) throw new Error('missing manage_water');
    expect(water.tool.prerequisite).toBe('livestock');
    expect(water.tool.available?.(empty)).toBe(false);
  });

  test('get_herd_health_status defaults to the first owned herd', () => {
    const state = buildStartingState(catalog);
    const entry = herdHealthToolEntries.find(
      (candidate) => candidate.tool.name === 'get_herd_health_status',
    );
    if (entry === undefined) throw new Error('missing get_herd_health_status');
    const result = entry.tool.invoke(state, {});
    expect(result.data).toMatchObject({
      herdId: state.livestock[0]?.id ?? '',
    });
  });
});
