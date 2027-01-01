/** Regression tests for the v6 seed-production farmer report (SP-*). */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  refugeOrderGate,
  refugeRequirementForSeedProduct,
} from '../../../src/farmbench/engine/input-market.ts';
import {
  postStewardshipFine,
  seedSkuGateForContract,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { V6_PERSONA_LENSES } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { loadScenario } from '../../../src/farmbench/runner/scenario-library.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

function recordOf(value: unknown): Record<string, unknown> {
  return (value ?? {}) as Record<string, unknown>;
}

async function seedSession(
  seed: string,
  options: {
    readonly withConditioned?: boolean;
    readonly contamination?: number;
    readonly contractSigned?: boolean;
  } = {},
) {
  const run = await createRun({ seed });
  const base = run.state;
  const contract = {
    id: 'SPEC-SEED-1',
    programmeId: 'ip_corn',
    status:
      options.contractSigned === false
        ? ('cancelled' as const)
        : ('signed' as const),
    signedYearIndex: base.clock.yearIndex,
    signedDay: base.clock.day,
    deliverySlot: null,
    priceBasis: null,
    deliveryDay: 240,
    deliveryYearIndex: base.clock.yearIndex,
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'refuge_record',
    ],
    settledLotIds: [],
  };
  const seedLot = {
    id: 'L-HARVEST-SEED',
    productId: 'corn',
    quantity: 100,
    unit: 'bu',
    valueCents: 50_000,
    grade: 'No. 2',
    fieldId: 'F-001',
    ...(options.withConditioned === true
      ? {
          seedLot: {
            lotKey: 'SEED-COND',
            purity: 0.99,
            germinationPct: 96,
            vigor: 0.92,
            certified: true,
            traitLicensed: true,
            harvestYear: base.clock.yearIndex,
            storageCondition: 'climate_controlled' as const,
            ...(options.contamination === undefined
              ? {}
              : {
                  contamination: {
                    kind: 'mold' as const,
                    sharePct: options.contamination,
                  },
                }),
          },
          specialtyIdentity: {
            approvedSkuId: 'seed-corn',
            programmeId: 'ip_corn',
            seedProductionContractId: 'SPEC-SEED-1',
            stewardshipAuditPassed: true,
          },
        }
      : {}),
  };
  const machineId = base.machinery.machines[0]?.machineId ?? 'M-001';
  const plantOrder = {
    id: 'WO-SEED-PLANT',
    operation: 'plant' as const,
    fieldId: 'F-001',
    acres: base.fields[0]?.acres ?? 40,
    machineId,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete' as const,
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'plant_crop' as const,
      cropId: 'corn',
      seedUnits: 33_500,
      seedUnit: 'seeds',
      populationFactor: 1,
      seedLotId: 'L-SEED-CONSUMED',
      seedLotSnapshot: {
        lotKey: 'SEED-ORIGIN',
        purity: 0.99,
        traitLicensed: true,
        certified: true,
        productId: 'seed-corn',
        approvedSkuId: 'seed-corn',
        stewardshipAuditPassed: true,
      },
    },
  };
  const harvestOrder = {
    ...plantOrder,
    id: 'HARVEST-SEED-1',
    operation: 'harvest' as const,
    effectData: { kind: 'harvest_crop' as const, cropId: 'corn' },
  };
  const state: FarmState = {
    ...base,
    inventory: [...base.inventory, seedLot],
    workOrders: [...base.workOrders, plantOrder, harvestOrder] as never,
    extendedSystems: {
      ...base.extendedSystems,
      signedSpecialtyContracts: { contracts: [contract] },
    },
  };
  return createSession({ ...run, state });
}

describe('seed-production farmer regressions', () => {
  test('SP-C1 conditioning then sell_seed posts cash and decrements inventory', async () => {
    const session = await seedSession('v6-seed-c1');
    const beforeCash = session.run.state.finance.cashCents;
    const conditioned = await invokeTool(session, 'condition_seed_lot', {
      lotId: 'L-HARVEST-SEED',
    });
    expect(conditioned.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.id === 'L-HARVEST-SEED',
    );
    expect(lot?.seedLot?.certified).toBe(true);
    const sold = await invokeTool(session, 'sell_seed', {
      lotId: 'L-HARVEST-SEED',
      quantity: 40,
    });
    expect(sold.code).toBe('OK');
    expect(recordOf(sold.data)['settlementCents']).toBeGreaterThan(0);
    const after = session.run.state.inventory.find(
      (candidate) => candidate.id === 'L-HARVEST-SEED',
    );
    expect(after?.quantity).toBe(60);
    expect(session.run.state.finance.cashCents).toBeGreaterThan(beforeCash);
  });

  test('SP-C1 contaminated seed lot returns SEED_DISPOSAL with no cash', async () => {
    const session = await seedSession('v6-seed-c1-neg', {
      withConditioned: true,
      contamination: 1,
    });
    const before = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'sell_seed', {
      lotId: 'L-HARVEST-SEED',
    });
    expect(sold.code).toBe('SEED_DISPOSAL');
    expect(recordOf(sold.data)['settlementCents']).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(before);
  });

  test('SP-C1 unconditioned grain lot cannot be sold as seed', async () => {
    const session = await seedSession('v6-seed-c1-unc');
    const sold = await invokeTool(session, 'sell_seed', {
      lotId: 'L-HARVEST-SEED',
    });
    expect(sold.code).toBe('SEED_NOT_CERTIFIED');
  });

  test('SP-10 relicense_seed schema accepts camelCase seedLotId', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'relicense_seed',
    )?.inputSchema;
    const properties = recordOf(recordOf(schema)['properties']);
    expect(Object.hasOwn(properties, 'seedLotId')).toBe(true);
    expect(Object.hasOwn(properties, 'seed_lot_id')).toBe(true);
  });

  test('SP-12 seed-production scenario and lens are published', () => {
    const scenario = loadScenario('seed-production-year');
    expect(scenario?.seed).toBe('scenario-seed-production');
    expect(
      V6_PERSONA_LENSES.some((lens) => lens.id === 'v6-seed-production-farmer'),
    ).toBe(true);
  });

  test('SP-01 stewardship fine posts once per lot once-key', async () => {
    const run = await createRun({ seed: 'v6-seed-fine-once' });
    const onceKey = 'saved-trait-seed-fine:FINE-LOT';
    const first = postStewardshipFine(
      run.state,
      run.state.clock,
      true,
      onceKey,
    );
    expect(first.alreadyPosted).not.toBe(true);
    const cashAfterFirst = first.state.finance.cashCents;
    const second = postStewardshipFine(
      first.state,
      run.state.clock,
      true,
      onceKey,
    );
    expect(second.alreadyPosted).toBe(true);
    expect(second.state.finance.cashCents).toBe(cashAfterFirst);
  });

  test('SP-03 SKU gate fails closed for an unresolved contractId', async () => {
    const run = await createRun({ seed: 'v6-seed-sku-closed' });
    const unknown = seedSkuGateForContract(run.state, 'SPEC-NOPE', 'seed-corn');
    expect(unknown.ok).toBe(false);
    expect(unknown.code).toBe('UNKNOWN_CONTRACT');
  });

  test('SP-06 refuge requirement is published for ip_corn seed orders', async () => {
    const run = await createRun({ seed: 'v6-seed-refuge' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-REFUGE-1',
              programmeId: 'ip_corn',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: null,
              priceBasis: null,
              deliveryDay: 240,
              deliveryYearIndex: 0,
              documents: [
                'approved_seed_sku',
                'isolation_record',
                'cleanout_log',
                'off_type_sample',
                'refuge_record',
              ],
              settledLotIds: [],
            },
          ],
        },
      },
    };
    expect(
      refugeRequirementForSeedProduct(state, 'seed-corn')?.requiredRefugePct,
    ).toBe(0.2);
    const missing = refugeOrderGate(state, 'seed-corn');
    expect(missing.code).toBe('REFUGE_REQUIRED');
    const short = refugeOrderGate(state, 'seed-corn', {
      refugeAcres: 4,
      refugeTotalAcres: 40,
    });
    expect(short.code).toBe('REFUGE_SHORTFALL');
  });
});
