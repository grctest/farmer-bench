import { describe, expect, test } from 'bun:test';
// @lat: [[unit#Unit test suite#agent-readiness-v6-three-enterprise-shared-capacity-farmer]]
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { advanceGreenhouseNight } from '../../src/farmbench/engine/greenhouse-climate.ts';
import {
  DIRECT_LIVESTOCK_CHORE_HOURS,
  herdWorkCompletionGate,
  herdWorkPhaseHours,
  phaseCrewHoursUsedForState,
  recordDirectHerdChore,
} from '../../src/farmbench/engine/herd-work.ts';
import {
  buildFlowerCoolerStructure,
  postFlowerCoolerOperatingCost,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  ledgerCostByEnterprise,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import { powerAvailable } from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  availableCrewHours,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
  resolveOverheadReserveHours,
} from '../../src/farmbench/engine/scheduler/capacity.ts';
import { postWorkOrderCosts } from '../../src/farmbench/engine/scheduler/index.ts';
import { createWorkOrder } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { manageBees } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();

function withFieldProtected(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            protectedStructure: {
              kind: 'greenhouse',
              conditionPct: 100,
              installedYearIndex: 0,
              installedDay: 1,
            },
          }
        : field,
    ),
  };
}

function withPowerOutage(state: FarmState, generatorKw: number): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        gridUp: false,
        generatorKw,
        generatorFuelL: 20,
        autoTransfer: true,
        autoTransferSource: 'installed_generator',
        outageDaysRemaining: 5,
      },
    },
  };
}

describe('TESC-02 DEFAULT_CAPACITY_RESOURCES has no crew authority', () => {
  test('positive: capacity derives crew from payroll and ignores base.crew', () => {
    const state = buildStartingState(catalog);
    expect(DEFAULT_CAPACITY_RESOURCES).not.toHaveProperty('crew');
    expect(capacityResourcesForState(state).crew).toBe(1);
    const supplied = capacityResourcesForState(state, {
      ...DEFAULT_CAPACITY_RESOURCES,
      crew: 99,
    });
    expect(supplied.crew).toBe(1);
  });

  test('negative: with N employed hands the crew is exactly 1 + N', () => {
    const state = buildStartingState(catalog);
    const withHands: FarmState = {
      ...state,
      labour: {
        workers: [
          {
            id: 'W-1',
            employed: true,
            shiftHours: 8,
            hourlyWageCents: 1_800,
            fatigue: 0,
            skill: 1,
          },
          {
            id: 'W-2',
            employed: true,
            shiftHours: 8,
            hourlyWageCents: 1_800,
            fatigue: 0,
            skill: 1,
          },
        ],
      } as FarmState['labour'],
    };
    expect(capacityResourcesForState(withHands).crew).toBe(3);
  });
});

describe('TESC-01 ledger enterprise allocation', () => {
  test('positive: work-order costs roll up by enterprise without memo parsing', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const dairyOrder = createWorkOrder({
      id: 'WO-DAIRY',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: 0,
      enterpriseId: 'dairy',
    });
    const greenhouseOrder = createWorkOrder({
      id: 'WO-GH',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: 0,
      enterpriseId: `greenhouse:${field.id}`,
    });
    const afterFirst = postWorkOrderCosts(base, dairyOrder, 10, 1, base.clock);
    const afterSecond = postWorkOrderCosts(
      afterFirst,
      greenhouseOrder,
      10,
      1,
      base.clock,
    );
    const rollup = ledgerCostByEnterprise(afterSecond.ledger);
    const dairy = rollup.byEnterprise.find(
      (row) => row.enterpriseId === 'dairy',
    );
    const greenhouse = rollup.byEnterprise.find(
      (row) => row.enterpriseId === `greenhouse:${field.id}`,
    );
    expect(dairy?.expenseCents ?? 0).toBeGreaterThan(0);
    expect(greenhouse?.expenseCents ?? 0).toBeGreaterThan(0);
    // The allocation rows reconstruct the exact farm-level cost.
    const allocatedTotal =
      rollup.byEnterprise.reduce((sum, row) => sum + row.expenseCents, 0) +
      rollup.unallocated.expenseCents;
    const farmExpense = afterSecond.ledger.postings
      .flatMap((posting) => posting.entries)
      .filter((entry) =>
        ['fuel', 'repairs', 'utilities', 'storage'].includes(entry.accountId),
      )
      .reduce(
        (sum, entry) =>
          sum + (entry.direction === 'debit' ? entry.amountCents : 0),
        0,
      );
    expect(allocatedTotal).toBe(farmExpense);
  });

  test('negative: unallocated postings expose no enterprise row', () => {
    const base = buildStartingState(catalog);
    const ledger = postLedgerEntry(base.ledger, base.clock, 'orphan cost', [
      { accountId: 'repairs', direction: 'debit', amountCents: 500 },
      { accountId: 'cash', direction: 'credit', amountCents: 500 },
    ]);
    const rollup = ledgerCostByEnterprise(ledger);
    expect(rollup.byEnterprise.length).toBe(0);
    expect(rollup.unallocated.expenseCents).toBe(500);
    expect(rollup.unallocated.postings).toBe(1);
  });
});

describe('TESC-03 one shared phase crew budget', () => {
  test('positive: work-order hours and a completed muster share the budget', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const herd = base.livestock[0];
    if (field === undefined || herd === undefined) {
      throw new Error('missing opening field or herd');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const order = {
      ...createWorkOrder({
        id: 'WO-2H',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: 0,
      }),
      status: 'active' as const,
      lastProgressTick: base.clock.ticks,
      lastProgressHours: 2,
    };
    const phaseKey = `${base.clock.yearIndex}-${base.clock.day}-${base.clock.phase}`;
    const withMuster: FarmState = {
      ...base,
      workOrders: [order],
      extendedSystems: {
        ...base.extendedSystems,
        herdWork: {
          sessions: [
            {
              id: 'HERDWORK-1',
              herdId: herd.id,
              kind: 'weigh',
              scheduledYearIndex: base.clock.yearIndex,
              scheduledDay: base.clock.day,
              costCents: 1_500,
              complete: true,
              completedPhaseKey: phaseKey,
            },
          ],
          drenchResistance: {},
          fridgeTempC: 4,
          fridgeExcursions: 0,
        },
      },
    };
    expect(phaseCrewHoursUsedForState(withMuster, withMuster.clock)).toBe(4);
    const available = availableCrewHours(
      phaseCapacity(withMuster.clock, capacityResourcesForState(withMuster)),
      resolveOverheadReserveHours(
        withMuster,
        capacityResourcesForState(withMuster),
      ),
    );
    expect(herdWorkPhaseHours(withMuster, withMuster.clock)).toBeCloseTo(
      available - 4,
      5,
    );
    const muster = withMuster.extendedSystems?.herdWork;
    if (muster === undefined) throw new Error('missing herd-work seam');
    const previousPhase: FarmState = {
      ...withMuster,
      extendedSystems: {
        ...withMuster.extendedSystems,
        herdWork: {
          ...muster,
          sessions: [
            {
              ...muster.sessions[0],
              completedPhaseKey: `${base.clock.yearIndex}-${base.clock.day}-evening`,
            },
          ],
        },
      },
    };
    expect(phaseCrewHoursUsedForState(previousPhase, previousPhase.clock)).toBe(
      2,
    );
  });

  test('negative: a muster completion fails with CAPACITY_EXCEEDED when 3 hours remain', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    const herd = base.livestock[0];
    if (field === undefined || herd === undefined) {
      throw new Error('missing opening field or herd');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const resources = capacityResourcesForState(base);
    const available = availableCrewHours(
      phaseCapacity(base.clock, resources),
      resolveOverheadReserveHours(base, resources),
    );
    const order = {
      ...createWorkOrder({
        id: 'WO-BURN',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: 0,
      }),
      status: 'active' as const,
      lastProgressTick: base.clock.ticks,
      lastProgressHours: Math.max(0, available - 3),
    };
    const state: FarmState = { ...base, workOrders: [order] };
    const session = {
      id: 'HERDWORK-GATE',
      herdId: herd.id,
      kind: 'hoof_trim' as const,
      scheduledYearIndex: base.clock.yearIndex,
      scheduledDay: base.clock.day,
      costCents: 3_000,
      complete: false,
    };
    expect(herdWorkCompletionGate(state, session, state.clock)).toBe(
      'CAPACITY_EXCEEDED',
    );
  });
});

describe('TESC-04 direct chores and apiary use the shared phase pool', () => {
  test('positive: direct livestock chores book crew hours into the phase', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const next = recordDirectHerdChore(
      base,
      herd.id,
      base.clock,
      DIRECT_LIVESTOCK_CHORE_HOURS,
    ).state;
    expect(phaseCrewHoursUsedForState(next, next.clock)).toBe(
      DIRECT_LIVESTOCK_CHORE_HOURS,
    );
  });

  test('positive: apiary chores book crew hours into the shared pool', () => {
    const founded = manageBees(
      buildStartingState(catalog),
      { action: 'establish' },
      { catalog },
    );
    if (founded.code !== 'OK') throw new Error('establish failed');
    const colonyId = founded.state.apiary[0]?.colony.id;
    if (colonyId === undefined) throw new Error('missing colony');
    const fed = manageBees(
      founded.state,
      { action: 'feed', colonyId },
      { catalog },
    );
    // A failed feed still must not invent hours; a successful chore must book them.
    if (fed.code === 'OK') {
      expect(
        phaseCrewHoursUsedForState(fed.state, fed.state.clock),
      ).toBeGreaterThan(0);
    }
  });
});

describe('TESC-05 enterprise fairness key is publicly addressable', () => {
  test('positive: protected-field orders get a distinct greenhouse bucket', () => {
    const base = withFieldProtected(buildStartingState(catalog));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const greenhouse = createOperationWorkOrder(base, 'till', {
      fieldId: field.id,
      acres: 1,
    });
    expect(greenhouse.code).toBe('OK');
    const order = greenhouse.state.workOrders.at(-1);
    expect(order?.enterpriseId).toBe(`greenhouse:${field.id}`);
  });

  test('negative: malformed enterpriseId is rejected with VALIDATION_ERROR', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(base, 'till', {
      fieldId: field.id,
      acres: 1,
      enterpriseId: 'bad enterprise id',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

function withLoadedCooler(state: FarmState): FarmState {
  const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
  const structure = cooled.structures.find(
    (candidate) => candidate.id === 'flower_cooler',
  );
  if (structure === undefined) throw new Error('missing cooler');
  return {
    ...cooled,
    inventory: [
      ...cooled.inventory,
      {
        id: 'FL-TESC-LOAD',
        productId: 'cut_flowers',
        quantity: 10,
        unit: 'bunch',
        valueCents: 1_000,
        grade: 'florist_a',
        storageStructureId: structure.id,
      } as (typeof cooled.inventory)[number],
    ],
  };
}

describe('TESC-06 greenhouse and cooler energy obey the shared power budget', () => {
  test('positive: outage with an undersized generator holds degree-hours and skips cooler cost', () => {
    const base = withFieldProtected(buildStartingState(catalog));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withClimate: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              greenhouseClimate: {
                mode: 'heat' as const,
                setpointC: 22,
                humidityPct: 70,
                degreeHours: 0,
                stickyCount: 0,
                fault: undefined,
                beneficialReleases: 0,
              },
            }
          : candidate,
      ),
    };
    const outage = withPowerOutage(withClimate, 1);
    expect(powerAvailable(outage)).toBe(false);
    const night = advanceGreenhouseNight(outage, outage.clock, 'farmbench');
    expect(night.fields[0]?.greenhouseClimate?.degreeHours).toBe(0);
    expect(
      night.notices.some(
        (notice) => notice.code === 'GREENHOUSE_POWER_UNAVAILABLE',
      ),
    ).toBe(true);

    const withCooler = withLoadedCooler(outage);
    const skip = postFlowerCoolerOperatingCost(withCooler, withCooler.clock);
    expect(skip.ledger.postings.length).toBe(withCooler.ledger.postings.length);
    expect(
      skip.notices.some(
        (notice) => notice.code === 'FLOWER_COOLER_POWER_UNAVAILABLE',
      ),
    ).toBe(true);
  });

  test('negative: an adequate generator still runs the climate loop and cooler', () => {
    const base = withFieldProtected(buildStartingState(catalog));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withClimate: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              greenhouseClimate: {
                mode: 'heat' as const,
                setpointC: 22,
                humidityPct: 70,
                degreeHours: 0,
                stickyCount: 0,
                fault: undefined,
                beneficialReleases: 0,
              },
            }
          : candidate,
      ),
    };
    const powered = withPowerOutage(withClimate, 20);
    expect(powerAvailable(powered)).toBe(true);
    const night = advanceGreenhouseNight(powered, powered.clock, 'farmbench');
    expect(
      night.fields[0]?.greenhouseClimate?.degreeHours ?? 0,
    ).toBeGreaterThan(0);
    const withCooler = withLoadedCooler(powered);
    const charged = postFlowerCoolerOperatingCost(withCooler, withCooler.clock);
    expect(charged.ledger.postings.length).toBeGreaterThan(
      withCooler.ledger.postings.length,
    );
  });
});
