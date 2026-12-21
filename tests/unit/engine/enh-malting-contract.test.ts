/** F40-01: malting settlement is selected by a persisted contract, not caller flags. */
import { describe, expect, test } from 'bun:test';
import { advancePhase } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import { MALTING_PREMIUM_CENTS_PER_BU } from '../../../src/farmbench/engine/market-sale-paths.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-malting-contract]]
type Lot = FarmState['inventory'][number];

/** Signed malting programme contract with every required document filed. */
const MALTING_CONTRACT = {
  id: 'SPEC-MALT-1',
  programmeId: 'malting_barley',
  status: 'signed' as const,
  signedYearIndex: 0,
  signedDay: 1,
  deliverySlot: null,
  priceBasis: null,
  documents: [
    'approved_seed_sku',
    'isolation_record',
    'cleanout_log',
    'off_type_sample',
    'malting_spec',
  ],
  settledLotIds: [],
};

/** In-spec malting barley lot whose harvest report carries the spec. */
const MALTING_LOT: Lot = {
  id: 'LOT-MALT',
  productId: 'barley',
  quantity: 100,
  unit: 'bu',
  valueCents: 45_000,
  grade: 'malting',
  moisturePct: 12,
  seedLotId: 'L-SEED-MALT',
  harvestReport: {
    yieldPotentialPerAcre: 0,
    biologicalYieldPerAcre: 0,
    harvestedYieldPerAcre: 0,
    cumulativeDailyQuality: 0.9,
    qualityHistory: [],
    proteinPct: 11,
    germinationPct: 97,
  },
};

/**
 * Evening session with a malting-grade barley lot and the seed-chain identity
 * evidence the persisted gates need. The malting contract is present only when
 * requested, so the same lot can be settled with and without it.
 */
async function maltingSession(
  seed: string,
  withContract: boolean,
): Promise<ToolSession> {
  const run = await createRun({ seed });
  const base = run.state;
  const field = base.fields[0];
  if (field === undefined) throw new TypeError('no field in opening state');
  const machineId = base.machinery.machines[0]?.machineId ?? 'M-001';
  const seedLot: Lot = {
    id: 'L-SEED-MALT',
    productId: 'seed-barley',
    quantity: 100,
    unit: 'bag',
    valueCents: 100_000,
    seedLot: { lotKey: 'SEED-MALT-1', purity: 0.99, traitLicensed: true },
    specialtyIdentity: { approvedSkuId: 'seed-barley' },
  };
  const plantOrder: WorkOrderState = {
    id: 'WO-MALT-PLANT',
    operation: 'plant',
    fieldId: field.id,
    acres: field.acres,
    machineId,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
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
      kind: 'plant_crop',
      cropId: 'barley',
      seedUnits: 100,
      seedUnit: 'lb',
      populationFactor: 1,
      seedLotId: 'L-SEED-MALT',
    },
  };
  return createSession({
    ...run,
    state: {
      ...base,
      clock: advancePhase(advancePhase(base.clock)),
      market: { pricesCents: { barley: 450 } },
      fields: base.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              specialtyIdentity: {
                ...(candidate.specialtyIdentity ?? {}),
                isolationDistanceM: 100,
              },
            }
          : candidate,
      ),
      inventory: [seedLot, { ...MALTING_LOT }],
      workOrders: [plantOrder],
      extendedSystems: {
        ...base.extendedSystems,
        ...(withContract
          ? {
              signedSpecialtyContracts: {
                contracts: [
                  {
                    ...MALTING_CONTRACT,
                    signedYearIndex: base.clock.yearIndex,
                    signedDay: base.clock.day,
                  },
                ],
              },
            }
          : {}),
        sprayerHygiene: {
          machines: [
            {
              machineId,
              lastCleanoutYearIndex: base.clock.yearIndex,
              lastCleanoutDay: base.clock.day,
            },
          ],
          rinsate: [],
          notices: [],
          storage: [],
          contaminationByField: {},
        },
      },
    },
  });
}

describe('malting contract settlement requires a signed contract', () => {
  test('a lot under a persisted malting contract settles at the malting premium', async () => {
    const session = await maltingSession('enh-malting-contract', true);
    const cashBefore = accountBalanceCents(session.run.state.ledger, 'cash');
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'LOT-MALT',
      contractId: MALTING_CONTRACT.id,
      quantity: 100,
      // Caller labels are report-only: the contract and the lot decide.
      malting: true,
      proteinPct: 14,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as {
      payableCents: number;
      grade: string;
      maltingSpecsMet: boolean;
      maltingSettlementCents: number;
      maltingPriceCentsPerBu: number;
      feedPriceCentsPerBu: number;
      ignoredArgs: readonly string[];
    };
    expect(data.maltingSpecsMet).toBe(true);
    expect(data.grade).toBe('malting');
    expect(data.maltingPriceCentsPerBu).toBeGreaterThan(
      data.feedPriceCentsPerBu,
    );
    expect(data.maltingSettlementCents).toBe(data.maltingPriceCentsPerBu * 100);
    expect(data.payableCents).toBe(data.maltingSettlementCents);
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining(['malting', 'proteinPct']),
    );
    expect(
      accountBalanceCents(session.run.state.ledger, 'cash') - cashBefore,
    ).toBe(data.payableCents);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a caller malting flag with no contract settles at the ordinary quote', async () => {
    const flagged = await maltingSession('enh-malting-no-contract', false);
    const cashBefore = accountBalanceCents(flagged.run.state.ledger, 'cash');
    const settled = await invokeTool(flagged, 'settle_specialty_contract', {
      lotId: 'LOT-MALT',
      quantity: 100,
      malting: true,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as {
      payableCents: number;
      maltingSpecsMet?: boolean;
      maltingSettlementCents?: number;
      maltingPriceCentsPerBu?: number;
      ignoredArgs: readonly string[];
    };
    expect(data.ignoredArgs).toContain('malting');
    expect(data.maltingSpecsMet).toBeUndefined();
    expect(data.maltingSettlementCents).toBeUndefined();
    expect(data.maltingPriceCentsPerBu).toBeUndefined();
    expect(
      accountBalanceCents(flagged.run.state.ledger, 'cash') - cashBefore,
    ).toBe(data.payableCents);
    assertLedgerBalanced(flagged.run.state.ledger);

    // The same lot without the caller flag pays the same ordinary amount.
    const plain = await maltingSession('enh-malting-no-contract', false);
    const plainSettled = await invokeTool(plain, 'settle_specialty_contract', {
      lotId: 'LOT-MALT',
      quantity: 100,
    });
    expect(plainSettled.code).toBe('OK');
    expect(data.payableCents).toBe(
      (plainSettled.data as { payableCents: number }).payableCents,
    );

    // The malting premium is exactly what the caller flag failed to mint.
    const contracted = await maltingSession('enh-malting-no-contract', true);
    const contractSettled = await invokeTool(
      contracted,
      'settle_specialty_contract',
      {
        lotId: 'LOT-MALT',
        contractId: MALTING_CONTRACT.id,
        quantity: 100,
      },
    );
    expect(contractSettled.code).toBe('OK');
    expect(
      (contractSettled.data as { maltingSettlementCents: number })
        .maltingSettlementCents - data.payableCents,
    ).toBe(MALTING_PREMIUM_CENTS_PER_BU * 100);
  });
});
