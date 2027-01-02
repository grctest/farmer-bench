import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { activeDomains } from '../../src/farmbench/engine/active-domains.ts';
import { advanceAquacultureNight } from '../../src/farmbench/engine/animal-enterprises.ts';
import {
  milkCollectValueCents,
  milkSettlementValueCents,
  milkSpoilageShare,
} from '../../src/farmbench/engine/dairy-operations.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createLeaseAgreement,
  cropShareSettlement,
  leaseStructureSettlement,
} from '../../src/farmbench/engine/lease-engine.ts';
import {
  cattlePhaseForAgeDays,
  cattlePhaseGainFactor,
  homeGrownRationComponents,
} from '../../src/farmbench/engine/livestock-ration.ts';
import {
  applyFinishedCompost,
  buildCompostPile,
  haulManure,
  registerManureFacility,
} from '../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createStandardSystems,
  standardSystemNames,
} from '../../src/farmbench/engine/systems.ts';
import {
  CANONICAL_SYSTEM_ORDER,
  runTick,
} from '../../src/farmbench/engine/tick.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { speciesIdsForLivestockProduct } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  availableToolsForState,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v2-p2-crossfile]]
const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'p2-crossfile' };

function withHerd(base: FarmState, herd: HerdState): FarmState {
  return { ...base, livestock: [herd] };
}

function tool(name: string, state: FarmState, args: unknown) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
}

describe('cow F15/L1/F18/F20', () => {
  test('cattle phase gain uses FEED_PHASES and reports the phase haircut', () => {
    const base = buildStartingState(catalog);
    const herd: HerdState = {
      ...(base.livestock[0] as HerdState),
      id: 'H-CATTLE',
      speciesId: 'beef_cow_calf',
      head: 10,
      daysSinceBirth: 200,
      feedReserveKg: 0,
    };
    const state: FarmState = {
      ...withHerd(base, herd),
      inventory: [
        {
          id: 'L-FORAGE-1',
          productId: 'hay',
          quantity: 100,
          unit: 'kg',
          valueCents: 1000,
        },
        {
          id: 'L-MIN-1',
          productId: 'mineral-mix',
          quantity: 100,
          unit: 'kg',
          valueCents: 1000,
        },
      ],
    };
    expect(cattlePhaseForAgeDays(200)).toBe('grower');
    expect(cattlePhaseGainFactor('starter', 'grower')).toBeLessThan(1);
    const result = manageLivestock(
      state,
      {
        action: 'feed',
        herdId: herd.id,
        inventoryLotId: 'L-FORAGE-1',
        quantityKg: 50,
        phase: 'starter',
        bunkCmPerHead: 10,
      },
      context,
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      feedPhase: string;
      expectedFeedPhase: string;
      phaseGainFactor: number;
      gainCreditedKg: number;
      bunkAdequate: boolean;
    };
    expect(data.feedPhase).toBe('starter');
    expect(data.expectedFeedPhase).toBe('grower');
    expect(data.phaseGainFactor).toBeLessThan(1);
    // Full credit at booking; the state-derived phase haircut lands at night.
    expect(data.gainCreditedKg).toBe(50);
    expect(typeof data.bunkAdequate).toBe('boolean');
  });

  test('an undelivered parlor cannot gate milk collection', () => {
    const base = buildStartingState(catalog);
    const herd: HerdState = {
      ...(base.livestock[0] as HerdState),
      id: 'H-DAIRY',
      speciesId: 'dairy_cow',
      productUnits: 100,
      lactationDay: 150,
      scc: 100,
    };
    const state: FarmState = {
      ...withHerd(base, herd),
      machinery: {
        machines: [
          {
            machineId: 'M-PARLOR',
            equipmentId: 'milking_parlor',
            condition: 100,
            engineHours: null,
            resaleValueCents: 0,
            parlorStalls: 24,
            availableYearIndex: base.clock.yearIndex,
            availableDay: base.clock.day + 10,
          },
        ],
      },
    };
    expect(
      tool('manage_livestock', state, {
        action: 'collect',
        herdId: herd.id,
        product: 'milk',
      }).code,
    ).toBe('PREREQUISITE');
  });

  test('milk value is collected ledger-neutral and multiplied once at settlement', () => {
    expect(milkCollectValueCents(50, 100)).toBe(5000);
    expect(milkSettlementValueCents(5000, 1.1)).toBe(5500);
    expect(milkSpoilageShare(3, 48)).toBe(0);
    expect(milkSpoilageShare(15, 24)).toBeGreaterThan(0);
  });

  test('cull-cow welfare and residue herds include dairy and beef', () => {
    expect(speciesIdsForLivestockProduct('cull-cow')).toEqual([
      'dairy_cow',
      'beef_cow_calf',
    ]);
  });

  test('a rejected residue sale posts its fine to cash and the ledger', () => {
    const base = buildStartingState(catalog);
    const herd: HerdState = {
      ...(base.livestock[0] as HerdState),
      id: 'H-CULL',
      speciesId: 'dairy_cow',
      head: 10,
      productUnits: 0,
      treatments: [
        {
          id: 'T1',
          groupId: 'H-CULL',
          product: 'antibiotic',
          startedTick: 0,
          withdrawalTicks: 0,
        },
      ],
    };
    const state: FarmState = {
      ...base,
      livestock: [herd],
      inventory: [
        {
          id: 'L-CULL-1',
          productId: 'cull-cow',
          quantity: 1,
          unit: 'head',
          valueCents: 100000,
          origin: { herdId: 'H-CULL', day: 1, yearIndex: 0 },
          residueTestResult: {
            tested: true,
            passed: false,
            reason: 'RESIDUE',
            riskPct: 65,
            fineCents: 30_000,
          },
        },
      ],
    };
    const rejected = findTool('sell_product')!.invoke(
      state,
      { product: 'cull-cow', qty: 1 },
      { ...context, seed: '3' } as never,
    );
    expect(rejected.code).toBe('RESIDUE_REJECTED');
    const data = rejected.data as { fineCents: number; finePosted: boolean };
    expect(data.finePosted).toBe(true);
    expect(rejected.state.finance.cashCents).toBe(
      state.finance.cashCents - data.fineCents,
    );
    expect(rejected.state.ledger.postings.length).toBeGreaterThan(
      state.ledger.postings.length,
    );
  });
});

describe('F8 tool availability', () => {
  test('prerequisites gate mutation tools without hiding buy_livestock', async () => {
    const run = await createRun({ seed: '1' });
    const noHerd = availableToolsForState(
      { ...run.state, livestock: [] },
      'morning',
    ).map((entry) => entry.name);
    for (const name of [
      'manage_livestock',
      'mix_tmr',
      'send_to_processing',
      'manage_herd_work',
    ]) {
      expect(noHerd).not.toContain(name);
    }
    expect(noHerd).toContain('buy_livestock');
  });

  test('hire_contractor is hidden when external labor is disabled', async () => {
    const run = await createRun({ seed: '1' });
    const disabled: FarmState = {
      ...run.state,
      runConfig: { ...run.state.runConfig, allowExternalLabor: false },
    };
    expect(
      availableToolsForState(disabled, 'morning').map((entry) => entry.name),
    ).not.toContain('hire_contractor');
  });
});

describe('IE-5 home-grown ration handoff', () => {
  test('home-grown forage lots are discovered and auto-selected', () => {
    const base = buildStartingState(catalog);
    const herd: HerdState = {
      ...(base.livestock[0] as HerdState),
      id: 'H-BEEF',
      speciesId: 'beef_cow_calf',
      productUnits: 0,
      feedReserveKg: 0,
    };
    const state: FarmState = {
      ...withHerd(base, herd),
      inventory: [
        {
          id: 'L-PASTURE-0-1-5',
          productId: 'hay',
          quantity: 80,
          unit: 'kg',
          valueCents: 800,
        },
      ],
    };
    expect(homeGrownRationComponents(state)).toEqual([
      { lotId: 'L-PASTURE-0-1-5', productId: 'hay' },
    ]);
    const fed = manageLivestock(
      state,
      { action: 'feed', herdId: herd.id, quantityKg: 20 },
      context,
    );
    expect(fed.code).toBe('OK');
    expect(fed.state.inventory[0]?.quantity).toBe(60);
  });
});

describe('IE-9 manure return flow', () => {
  function manureState(): FarmState {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const registered = registerManureFacility(base, 'FAC-1', 'stockpile', 1000);
    if (!registered.ok) throw new TypeError(registered.code);
    const piled = buildCompostPile(
      {
        ...registered.state,
        extendedSystems: {
          ...registered.state.extendedSystems,
          manureStorage: {
            ...(registered.state.extendedSystems?.manureStorage as object),
            facilities: [
              {
                id: 'FAC-1',
                kind: 'stockpile' as const,
                capacityKg: 1000,
                levelKg: 500,
                conditionPct: 100,
              },
            ],
            windrows: [],
            hauls: [],
          },
        },
      },
      'FAC-1',
      400,
      registered.state.clock,
    );
    if (!piled.ok) throw new TypeError(piled.code);
    const windrow = piled.state.extendedSystems?.manureStorage?.windrows[0];
    if (windrow === undefined) throw new TypeError('missing windrow');
    return {
      ...piled.state,
      extendedSystems: {
        ...piled.state.extendedSystems,
        manureStorage: {
          ...(piled.state.extendedSystems?.manureStorage as object),
          facilities:
            piled.state.extendedSystems?.manureStorage?.facilities ?? [],
          hauls: piled.state.extendedSystems?.manureStorage?.hauls ?? [],
          windrows: [{ ...windrow, cured: true }],
        },
      },
    };
  }

  test('finished compost applies feedstock nutrients and posts the real charge', () => {
    const state = manureState();
    const fieldId = state.fields[0]?.id ?? '';
    const before = state.ledger.postings.length;
    const nitrogenBefore = state.fields[0]?.soil.nitrogenKgHa ?? 0;
    const applied = applyFinishedCompost(
      state,
      'COMPOST-0-1-0',
      fieldId,
      state.clock,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(state.fields[0]?.soil.nitrogenKgHa).toBe(nitrogenBefore);
    expect(applied.state.fields[0]?.soil.nitrogenKgHa ?? 0).toBeGreaterThan(
      nitrogenBefore,
    );
    expect(applied.state.ledger.postings.length).toBeGreaterThan(before);
    expect(applied.data.costCents).toBeGreaterThan(0);
    expect(applied.data.nutrients).toBeDefined();
  });

  test('selling hauled manure mints a kg lot that the bulk sale tool settles', () => {
    const base = manureState();
    const stored = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        manureStorage: {
          ...(base.extendedSystems?.manureStorage as object),
          facilities: [
            {
              id: 'FAC-1',
              kind: 'stockpile' as const,
              capacityKg: 1000,
              levelKg: 200,
              conditionPct: 100,
            },
          ],
          windrows: [],
          hauls: [],
        },
      },
    };
    const hauled = haulManure(stored, 'FAC-1', 100, 0, stored.clock, true);
    expect(hauled.ok).toBe(true);
    if (!hauled.ok || hauled.data.lotId === undefined) return;
    const lot = hauled.state.inventory.find(
      (candidate) => candidate.id === hauled.data.lotId,
    );
    expect(lot?.productId).toBe('manure');
    expect(lot?.unit).toBe('kg');
    const cashBefore = hauled.state.finance.cashCents;
    const sold = tool('sell_bulk_lot', hauled.state, {
      inventoryLotId: hauled.data.lotId,
      quantityKg: 50,
    });
    expect(sold.code).toBe('OK');
    // Haul already credited the sale; the bulk tool retires the settled lot
    // without paying twice.
    expect((sold.data as { revenueCents: number }).revenueCents).toBe(0);
    expect(sold.state.finance.cashCents).toBe(cashBefore);
    expect(
      sold.state.inventory.find((candidate) => candidate.id === lot?.id)
        ?.quantity,
    ).toBe(0);
  });
});

describe('IE-10/aquaculture tick seams', () => {
  test('agronomy runs before livestock and apiary; aquaculture is additive', () => {
    const index = (name: string) =>
      CANONICAL_SYSTEM_ORDER.indexOf(name as never);
    expect(index('agronomy')).toBeLessThan(index('livestock'));
    expect(index('agronomy')).toBeLessThan(index('apiary'));
    const base = buildStartingState(catalog);
    const names = standardSystemNames({
      animals: catalog.animals,
      apiary: catalog.apiary,
    });
    expect(names).toContain('aquaculture');
    expect(createStandardSystems().map((system) => system.name)).toContain(
      'aquaculture',
    );
    expect(base).toBeDefined();
  });

  test('agronomy leaves pond fields untouched', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        aquaculture: {
          ponds: [
            {
              id: 'POND-1',
              fieldId: field.id,
              acres: 1,
              installedYearIndex: 0,
              installedDay: 1,
            },
          ],
        },
      },
    };
    const options = {
      animals: catalog.animals,
      apiary: catalog.apiary,
      crops: catalog.crops,
    };
    const next = runTick(
      state,
      createStandardSystems(options),
      { seed: 'p2' },
      standardSystemNames(options),
    );
    expect(
      next.fields.find((candidate) => candidate.id === field.id)?.soil,
    ).toEqual(field.soil);
  });

  test('the night aquaculture system publishes pond notices', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'night' },
      extendedSystems: {
        ...base.extendedSystems,
        aquaculture: {
          ponds: [
            {
              id: 'POND-1',
              fieldId: field.id,
              acres: 1,
              installedYearIndex: 0,
              installedDay: 1,
              fingerlings: 100,
              stockedYearIndex: 0,
              stockedDay: 1,
            },
          ],
        },
      },
    };
    const advanced = advanceAquacultureNight(state, state.clock, 'p2');
    expect(
      advanced.notices.some((notice) => notice.code.startsWith('POND_')),
    ).toBe(true);
  });
});

describe('IE-11/IE-12 validation and NAV', () => {
  test('domain capabilities are derived for pond-enabled state', () => {
    const base = buildStartingState(catalog);
    expect(activeDomains(base)).not.toContain('aquaculture');
    expect(
      activeDomains({
        ...base,
        extendedSystems: {
          ...base.extendedSystems,
          aquaculture: {
            ponds: [
              {
                id: 'POND-1',
                fieldId: '',
                acres: 1,
                installedYearIndex: 0,
                installedDay: 1,
              },
            ],
          },
        },
      }),
    ).toContain('aquaculture');
  });

  test('remaining fixed lease rent lowers NAV', () => {
    const base = buildStartingState(catalog);
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-P2',
      acres: 40,
      annualRentCentsPerAcre: 10000,
      parcelId: 'hill_quarter_160',
    });
    const withLease: FarmState = {
      ...base,
      leases: { agreements: [...(base.leases?.agreements ?? []), lease] },
    };
    expect(computeNav(withLease).total).toBeLessThan(computeNav(base).total);
  });
});

describe('lease formulas and CRP eligibility', () => {
  test('canonical crop-share and trigger formulas reach the settlement path', () => {
    expect(cropShareSettlement(100_000, 0.5, 20_000)).toEqual({
      landlordCents: 40_000,
      tenantCents: 40_000,
    });
    expect(
      leaseStructureSettlement({
        structure: 'flex',
        annualRentCents: 100_000,
        revenueCents: 200_000,
        triggerCents: 150_000,
        bonusSharePct: 50,
      }).landlordCents,
    ).toBe(125_000);
  });

  test('an active lease makes a leased parcel CRP-eligible', () => {
    const run = baseRunForLease();
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-CRP',
      acres: 10,
      annualRentCentsPerAcre: 1000,
      parcelId: 'crp_ready_strip_35',
    });
    const state: FarmState = {
      ...run,
      land: {
        ...run.land,
        parcels: [
          ...run.land.parcels,
          {
            parcelId: 'crp_ready_strip_35',
            acres: 10,
            soilClass: 'B',
            tenure: 'leased' as const,
            annualRentCents: lease.annualRentCents,
          },
        ],
      },
      leases: { agreements: [lease] },
      programsState: {
        applications: ['acreage_report:0:cover_mix:10:1'],
        funds: {},
      },
    };
    expect(
      tool('enroll_crp', state, {
        parcelId: 'crp_ready_strip_35',
        leaseId: 'LEASE-CRP',
      }).code,
    ).toBe('OK');
  });

  function baseRunForLease(): FarmState {
    return buildStartingState(catalog);
  }
});

describe('sheep F8 grazing tools', () => {
  test('check_rotation and graze_paddock are registered', () => {
    expect(findTool('check_rotation')).toBeDefined();
    expect(findTool('graze_paddock')).toBeDefined();
    const base = buildStartingState(catalog);
    expect(tool('check_rotation', base, { paddockId: 'missing' }).code).toBe(
      'UNKNOWN_ID',
    );
  });
});

describe('IE-11 scheduler forecast', () => {
  test('paused orders report a predicted clear tick from live weather', async () => {
    const run = await createRun({ seed: '1' });
    const order = {
      id: 'WO-PAUSED',
      operation: 'till',
      fieldId: run.state.fields[0]?.id ?? '',
      acres: 1,
      priority: 1,
      createdTick: 0,
      dueDay: null,
      status: 'paused_weather',
      progressPct: 0,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      startedTick: null,
      lastProgressTick: null,
      pausedReason: 'weather',
      pausedDay: run.state.clock.day,
      pausedYearIndex: run.state.clock.yearIndex,
      machineId: null,
      operatorId: null,
      resumeConditions: { min_soil_temp: -100 },
    } as unknown as WorkOrderState;
    const state: FarmState = {
      ...run.state,
      workOrders: [order],
    };
    const result = tool('get_action_capacity', state, {});
    const data = result.data as {
      pausedOrders: readonly { predictedClearTick: number | null }[];
    };
    expect(data.pausedOrders[0]?.predictedClearTick).not.toBeNull();
  });
});
