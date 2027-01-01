/** Regression tests for the identity-preserved contract grain farmer (v6 F25-02..F25-17). */
import { describe, expect, test } from 'bun:test';
import { hasOpenContractForCrop } from '../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { mintOrderedSeedLot } from '../../src/farmbench/engine/input-market.ts';
import { applySpecialtyDeliveryMisses } from '../../src/farmbench/engine/market-system.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

function recordOf(value: unknown): Record<string, unknown> {
  return (value ?? {}) as Record<string, unknown>;
}

describe('identity-preserved contract grain farmer regressions', () => {
  test('F25-06 signed specialty contract satisfies the harvest contract gate', async () => {
    const run = await createRun({ seed: 'v6-ip-contract-gate' });
    const base = run.state;
    expect(hasOpenContractForCrop(base, 'barley')).toBe(false);
    const withContract: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-MALT-1',
              programmeId: 'malting_barley',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: null,
              priceBasis: null,
              deliveryDay: 240,
              deliveryYearIndex: 0,
              documents: [],
              settledLotIds: [],
            },
          ],
        },
      },
    };
    expect(hasOpenContractForCrop(withContract, 'barley')).toBe(true);
    expect(hasOpenContractForCrop(withContract, 'corn')).toBe(false);
  });

  test('F25-10 saved-seed order rejects caller purity and trait licence', async () => {
    const run = await createRun({ seed: 'v6-ip-saved-order' });
    const session = createSession(run);
    const res = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 10,
      savedSeed: true,
      purity: 0.99,
      traitLicensed: true,
    });
    expect(res.code).toBe('VALIDATION_ERROR');
    const minted = mintOrderedSeedLot('SAVED-1', run.state.clock, {
      savedSeed: true,
      purity: 0.99,
      traitLicensed: true,
    });
    expect(minted.seedLot?.purity).toBe(0.95);
    expect(minted.seedLot?.traitLicensed).toBe(false);
  });

  test('F25-07 relicense_seed clears the stewardship audit and charges once', async () => {
    const run = await createRun({ seed: 'v6-ip-relicense' });
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SAVED',
          productId: 'seed-corn',
          quantity: 10,
          unit: 'seeds',
          valueCents: 1_000,
          seedLot: {
            lotKey: 'SAVED-KEY',
            certified: false,
            traitLicensed: false,
          },
          specialtyIdentity: { stewardshipAuditPassed: false },
        },
      ],
    };
    const session = createSession({ ...run, state });
    const before = state.finance.cashCents;
    const first = await invokeTool(session, 'relicense_seed', {
      seedLotId: 'L-SAVED',
    });
    expect(first.code).toBe('OK');
    expect(recordOf(first.data)['fineCents']).toBe(50_000);
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.id === 'L-SAVED',
    );
    expect(lot?.seedLot?.traitLicensed).toBe(true);
    expect(lot?.specialtyIdentity?.stewardshipAuditPassed).toBe(true);
    const cashAfterFirst = session.run.state.finance.cashCents;
    expect(cashAfterFirst).toBe(before - 50_000);
    const second = await invokeTool(session, 'relicense_seed', {
      seedLotId: 'L-SAVED',
    });
    expect(second.code).toBe('OK');
    expect(recordOf(second.data)['fineCents']).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
  });

  test('F25-03 sample_lot cannot label a programme without a signed contract', async () => {
    const run = await createRun({ seed: 'v6-ip-sample' });
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-CORN',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 45_000,
          grade: 'No.2',
        },
      ],
    };
    const session = createSession({ ...run, state });
    const free = await invokeTool(session, 'sample_lot', {
      lotId: 'L-CORN',
      programmeId: 'ethanol_processor',
    });
    expect(free.code).toBe('SPECIALTY_PROGRAMME_REQUIRED');
    const sign = await invokeTool(session, 'sign_specialty_contract', {
      programmeId: 'ethanol_processor',
    });
    expect(sign.code).toBe('OK');
    const contractId = recordOf(sign.data)['contractId'];
    const sampled = await invokeTool(session, 'sample_lot', {
      lotId: 'L-CORN',
      contractId,
      programmeId: 'ethanol_processor',
    });
    expect(sampled.code).toBe('OK');
  });

  test('F25-09/F25-12 signed contracts post one miss and leave no orphan scheduled row', async () => {
    const run = await createRun({ seed: 'v6-ip-miss' });
    const session = createSession(run);
    const sign = await invokeTool(session, 'sign_specialty_contract', {
      programmeId: 'ip_corn',
      quantity: 100,
      deliveryDay: 240,
    });
    expect(sign.code).toBe('OK');
    const contractId = recordOf(sign.data)['contractId'] as string;
    expect(
      session.run.state.scheduled.some(
        (item) => item.id === `SPEC-DELIVERY-${contractId}`,
      ),
    ).toBe(false);
    const state = session.run.state;
    const clock = { ...state.clock, day: 243 };
    const before = state.finance.cashCents;
    const next = applySpecialtyDeliveryMisses(state, clock);
    expect(next.finance.cashCents).toBeLessThan(before);
    expect(
      next.notices.some((notice) => notice.code === 'DELIVERY_WINDOW_MISSED'),
    ).toBe(true);
    const second = applySpecialtyDeliveryMisses(next, { ...clock, day: 244 });
    expect(second.finance.cashCents).toBe(next.finance.cashCents);
  });

  test('F25-16 cancel_specialty_contract withdraws the contract idempotently', async () => {
    const run = await createRun({ seed: 'v6-ip-cancel' });
    const session = createSession(run);
    const sign = await invokeTool(session, 'sign_specialty_contract', {
      programmeId: 'ip_corn',
      quantity: 100,
    });
    expect(sign.code).toBe('OK');
    const contractId = recordOf(sign.data)['contractId'] as string;
    const cancel = await invokeTool(session, 'cancel_specialty_contract', {
      contractId,
    });
    expect(cancel.code).toBe('OK');
    const cancelled =
      session.run.state.extendedSystems?.signedSpecialtyContracts?.contracts.find(
        (contract) => contract.id === contractId,
      );
    expect(cancelled?.status).toBe('cancelled');
    const second = await invokeTool(session, 'cancel_specialty_contract', {
      contractId,
    });
    expect(second.code).toBe('OK');
    expect(recordOf(second.data)['alreadyCancelled']).toBe(true);
  });

  test('F25-17 fractional specialty settlement is refused without mutating state', async () => {
    const run = await createRun({ seed: 'v6-ip-fraction' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-FRAC',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 45_000,
          grade: 'No.2',
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-FRAC-1',
              programmeId: 'ethanol_processor',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: null,
              priceBasis: null,
              documents: [
                'delivery_slot',
                'moisture_record',
                'test_weight_record',
              ],
              settledLotIds: [],
            },
          ],
        },
      },
    };
    const session = createSession({ ...run, state });
    const beforeCash = session.run.state.finance.cashCents;
    const res = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'L-FRAC',
      quantity: 0.5,
      contractId: 'SPEC-FRAC-1',
    });
    expect(res.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.finance.cashCents).toBe(beforeCash);
    expect(
      session.run.state.inventory.find((lot) => lot.id === 'L-FRAC')?.quantity,
    ).toBe(100);
    const whole = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'L-FRAC',
      quantity: 100,
      contractId: 'SPEC-FRAC-1',
    });
    expect(whole.code).toBe('OK');
  });

  test('F25-05 settle_elevator does not pay malting premium when identity gates fail', async () => {
    const run = await createRun({ seed: 'v6-ip-elevator-gate' });
    const base = run.state;
    const state: FarmState = {
      ...base,
      market: { pricesCents: { barley: 450 } },
      inventory: [
        ...base.inventory,
        {
          id: 'LOT-MALT',
          productId: 'barley',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 450_000,
          grade: 'malting',
          moisturePct: 12,
          storageStructureId: 'elevator',
          harvestReport: {
            yieldPotentialPerAcre: 0,
            biologicalYieldPerAcre: 0,
            harvestedYieldPerAcre: 0,
            cumulativeDailyQuality: 0.9,
            qualityHistory: [],
            proteinPct: 11,
            germinationPct: 96,
          },
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-MALT-1',
              programmeId: 'malting_barley',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: null,
              priceBasis: null,
              deliveryDay: 1,
              deliveryYearIndex: 0,
              documents: [
                'approved_seed_sku',
                'isolation_record',
                'cleanout_log',
                'off_type_sample',
                'malting_spec',
              ],
              settledLotIds: [],
            },
          ],
        },
      },
    };
    const session = createSession({ ...run, state });
    const res = await invokeTool(session, 'settle_elevator', {
      lotId: 'LOT-MALT',
    });
    expect(res.code).toBe('OK');
    const data = recordOf(res.data);
    expect(data['maltingApplied']).not.toBe(true);
  });

  test('F25-11 get_malting_n_guidance provider schema exposes the field id', () => {
    const entry = exportToolSchemas().find(
      (schema) => schema.name === 'get_malting_n_guidance',
    );
    expect(entry).toBeDefined();
    const properties = (entry?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(
      Object.hasOwn(properties, 'field_id') ||
        Object.hasOwn(properties, 'fieldId'),
    ).toBe(true);
  });
});
