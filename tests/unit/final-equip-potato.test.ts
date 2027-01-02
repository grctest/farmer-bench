/** Final equipment regressions: potato partial booking and hired-out work evidence. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { completedHarvestWorkEvidence } from '../../src/farmbench/engine/finance.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { NO_WORK_EVIDENCE } from '../../src/farmbench/tools/registry/finance.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';
import { createHarvestWorkOrder } from '../../src/farmbench/tools/registry-work-order-harvest.ts';

// @lat: [[unit#Unit test suite#final-equip-potato]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  const state = buildStartingState(catalog);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stand = {
    id: 'STAND-POTATO',
    cropId: 'potato',
    stage: 'mature',
    yieldUnit: 'cwt',
    plantingDay: 100,
    plantingYear: 0,
    gddTarget: 900,
    gddAccrued: 900,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 500,
    biologicalYieldPerAcre: 400,
    cumulativeQuality: 0.95,
    dailyQuality: 1,
    qualityHistory: [],
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1200,
      harvestCostCentsPerUnit: 120,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  };
  return {
    ...state,
    // Booking a potato harvest must fall inside the catalog Aug 15-Oct 15
    // window (run days 168-229); day 200 is mid-September.
    clock: { ...state.clock, day: 200 },
    fields: [
      {
        ...field,
        id: 'F-001',
        trafficable: true,
        // The opening field carries two 20-acre zones; mirror the mature
        // potato stand onto each so a half-field lift books one zone.
        zones: field.zones?.map((zone) => ({
          ...zone,
          trafficable: true,
          cropStand: { ...stand, id: `${stand.id}-${zone.id}` } as never,
        })),
        cropStand: stand as never,
      },
    ],
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

function withOffer(state: FarmState): FarmState {
  return {
    ...state,
    programsState: {
      applications: ['custom_offer:JOB-1:1000:2:0'],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function completedHarvest(state: FarmState): FarmState {
  return {
    ...state,
    workOrders: [
      {
        id: 'WO-HARVEST-DONE',
        operation: 'harvest',
        fieldId: 'F-001',
        acres: 5,
        machineId: null,
        lastMachineId: 'M-PH2',
        operatorId: 'W-owner',
        priority: 1,
        createdTick: 0,
        dueDay: null,
        status: 'complete',
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 2,
        startedTick: 0,
        lastProgressTick: 2,
        lastProgressHours: 2,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: { kind: 'harvest_crop', cropId: 'potato' },
      } as never,
    ],
  };
}

describe('partial potato fields can be booked', () => {
  test('a 5-of-10-acre lift books only the requested acres and is marked partial', () => {
    const state = baseState();
    const fieldAcres = state.fields[0]?.acres ?? 40;
    const result = createHarvestWorkOrder(
      state,
      { fieldId: 'F-001', acres: fieldAcres / 2, frostOverride: true },
      { catalog, seed: 'final-equip-potato' } as never,
    );
    expect(result.code === 'OK' || result.code === 'QUEUED').toBe(true);
    expect(result.state.workOrders.at(-1)?.acres).toBe(fieldAcres / 2);
    expect(dataOf(result)['partial']).toBe(true);
    expect(dataOf(result)['bookedAcres']).toBe(fieldAcres / 2);
    expect(result.state.fields[0]?.cropStand?.cropId).toBe('potato');
  });

  test('zero and over-field acres are refused without a work order', () => {
    const state = baseState();
    const fieldAcres = state.fields[0]?.acres ?? 40;
    const zero = createHarvestWorkOrder(state, { fieldId: 'F-001', acres: 0 }, {
      catalog,
      seed: 'final-equip-potato',
    } as never);
    expect(zero.code).toBe('VALIDATION_ERROR');
    const over = createHarvestWorkOrder(
      state,
      { fieldId: 'F-001', acres: fieldAcres + 1 },
      { catalog, seed: 'final-equip-potato' } as never,
    );
    expect(over.code).toBe('CAPACITY_EXCEEDED');
    expect(over.state.workOrders).toHaveLength(state.workOrders.length);
  });
});

describe('hired-out income requires completed harvest work', () => {
  test('a posted offer with no machine work is refused with NO_WORK_EVIDENCE', () => {
    const state = withOffer(baseState());
    const postingsBefore = state.ledger.postings.length;
    const result = invoke('record_ancillary_income', state, {
      offerId: 'JOB-1',
      ownerHours: 2,
    });
    expect(result.code).toBe(NO_WORK_EVIDENCE);
    expect(result.state).toBe(state);
    expect(result.state.ledger.postings).toHaveLength(postingsBefore);
    expect(completedHarvestWorkEvidence(state).ok).toBe(false);
  });

  test('a completed machine-bound harvest order pays the offered rate once', () => {
    const state = withOffer(completedHarvest(baseState()));
    const evidence = completedHarvestWorkEvidence(state);
    expect(evidence.ok).toBe(true);
    expect(evidence.hours).toBe(2);
    const result = invoke('record_ancillary_income', state, {
      offerId: 'JOB-1',
      ownerHours: 2,
    });
    expect(result.code).toBe('OK');
    expect(result.state.ledger.postings.length).toBeGreaterThan(
      state.ledger.postings.length,
    );
    expect(
      dataOf(result)['recordedCents'] ??
        result.state.extendedSystems?.ancillary?.incomeCents,
    ).toBeGreaterThan(0);
  });
});
