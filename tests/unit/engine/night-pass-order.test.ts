/** F3/F4: Night pass order is exported, pinned, and published read-only. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  FINANCE_NIGHT_PASS_IDS,
  FINANCE_NIGHT_PASSES,
  financeNightPasses,
} from '../../../src/farmbench/engine/finance-system.ts';
import {
  LABOR_NIGHT_PASS_IDS,
  LABOR_NIGHT_PASSES,
} from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

// @lat: [[unit-engine#Engine unit tests#night-pass-order]]
const catalog = await loadCatalogBundle();
const SEED = 'night-pass-order';

describe('Night pass order', () => {
  test('finance pass ids are pinned in execution order', () => {
    expect(FINANCE_NIGHT_PASSES.map((pass) => pass.id)).toEqual(
      FINANCE_NIGHT_PASS_IDS,
    );
    expect(FINANCE_NIGHT_PASS_IDS).toEqual([
      'communityComplaints',
      'financialLifecycles',
      'structuresWear',
      'wearSecurityControls',
      'insuranceBilling',
      'payrollPenalty',
      'insuranceSettlement',
      'taxAudit',
      'leaseRent',
      'patronage',
      'theft',
      'grantReceipts',
      'inspectionLottery',
      'disposalCompounding',
      'crpRental',
      'machineryLease',
      'propertyTax',
      'upkeepReserve',
      'statusNotices',
      'interestAccrual',
      'settlementSweeps',
      'consultation',
      'advice',
      'manureStorage',
      'marketRhythm',
      'inventoryCarry',
      'soilTests',
      'stripTrials',
      'covenants',
    ]);
  });

  test('day 365 moves the tax audit after patronage', () => {
    const ordinary = financeNightPasses(false).map((pass) => pass.id);
    expect(ordinary).toEqual([...FINANCE_NIGHT_PASS_IDS]);
    const yearEnd = financeNightPasses(true).map((pass) => pass.id);
    expect(yearEnd.indexOf('patronage')).toBeLessThan(
      yearEnd.indexOf('taxAudit'),
    );
    expect(yearEnd).not.toEqual(ordinary);
  });

  test('labor pass ids are pinned in execution order', () => {
    expect(LABOR_NIGHT_PASSES.map((pass) => pass.id)).toEqual(
      LABOR_NIGHT_PASS_IDS,
    );
    expect(LABOR_NIGHT_PASS_IDS).toEqual([
      'delegation',
      'workerReliability',
      'workerPerformance',
      'incidents',
      'reproduction',
      'processing',
      'flowerEnterprise',
      'postharvest',
      'forage',
      'hatchery',
      'layerProgram',
      'predation',
      'greenhouse',
      'transplant',
      'waterOps',
      'herdWork',
      'healthProgramme',
      'speciesChores',
      'herdIncidents',
      'contractorBookings',
      'harvestLogistics',
      'soilAmendments',
      'labourCompliance',
      'nightEmergencies',
    ]);
    expect(LABOR_NIGHT_PASS_IDS.indexOf('delegation')).toBeLessThan(
      LABOR_NIGHT_PASS_IDS.indexOf('workerPerformance'),
    );
  });

  test('the observation publishes the pass order and task-ledger pressure', () => {
    const observation = buildObservation(buildStartingState(catalog), {
      seed: SEED,
    });
    expect(observation.nightPassOrder?.labor).toEqual(LABOR_NIGHT_PASS_IDS);
    expect(observation.nightPassOrder?.finance).toEqual(FINANCE_NIGHT_PASS_IDS);
    expect(observation.taskLedger).toEqual({
      used: 0,
      limit: 120,
      remaining: 120,
    });
  });
});
