import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  deliverDueInputOrders,
  mintOrderedSeedLot,
  placeInputOrder,
} from '../../../src/farmbench/engine/input-market.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  cleanoutHoursLoggedFromRecords,
  IP_ISOLATION_REQUIRED_M,
  offTypePctFromSeedPurity,
  SAVED_TRAIT_SEED_FINE_CENTS,
  specialtyIdentityFailures,
  specialtyIdentityGates,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#ip-identity-state-gates]]
type Session = ReturnType<typeof createSession>;

interface StageOptions {
  readonly sku?: string;
  readonly purity?: number;
  readonly traitLicensed?: boolean;
  readonly refugeAcres?: number;
  readonly refugeTotalAcres?: number;
  readonly cleanout?: boolean;
  readonly harvestReport?: {
    readonly proteinPct?: number;
    readonly moisturePct?: number;
    readonly germinationPct?: number;
  };
  readonly productId?: string;
}

async function stageSession(seed: string, options: StageOptions = {}) {
  const run = await createRun({ seed });
  const state = run.state;
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field in opening state');
  const machineId = state.machinery.machines[0]?.machineId ?? 'M-001';
  const makeOrder = (
    id: string,
    operation: 'plant' | 'harvest',
    effectData: NonNullable<WorkOrderState['effectData']>,
  ): WorkOrderState => ({
    id,
    operation,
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
    effectData,
  });
  const seedLot = mintOrderedSeedLot('L-SEED-IP', state.clock, {
    purity: options.purity ?? 0.99,
    traitLicensed: options.traitLicensed ?? true,
  }).seedLot;
  if (seedLot === undefined) throw new TypeError('seed lot not minted');
  const plantOrder = makeOrder('WO-PLANT-IP', 'plant', {
    kind: 'plant_crop',
    cropId: options.productId === 'barley' ? 'barley' : 'corn',
    seedUnits: 100,
    seedUnit: 'lb',
    populationFactor: 1,
    seedLotId: 'L-SEED-IP',
  });
  const harvestOrder = makeOrder('HARVEST-IP', 'harvest', {
    kind: 'harvest_crop',
    cropId: options.productId ?? 'corn',
  });
  const grainLot = {
    id: 'L-HARVEST-IP',
    productId: options.productId ?? 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    grade: options.productId === 'barley' ? 'malting' : 'grade_1',
    ...(options.harvestReport?.moisturePct === undefined
      ? {}
      : { moisturePct: options.harvestReport.moisturePct }),
    ...(options.harvestReport === undefined
      ? {}
      : {
          harvestReport: {
            yieldPotentialPerAcre: 0,
            biologicalYieldPerAcre: 0,
            harvestedYieldPerAcre: 0,
            cumulativeDailyQuality: 0.8,
            qualityHistory: [],
            ...(options.harvestReport.proteinPct === undefined
              ? {}
              : { proteinPct: options.harvestReport.proteinPct }),
            ...(options.harvestReport.germinationPct === undefined
              ? {}
              : { germinationPct: options.harvestReport.germinationPct }),
          },
        }),
  };
  const contract = {
    id: 'SPEC-TEST-IP',
    programmeId: options.productId === 'barley' ? 'malting_barley' : 'ip_corn',
    status: 'signed' as const,
    signedYearIndex: state.clock.yearIndex,
    signedDay: state.clock.day,
    deliverySlot: null,
    priceBasis: null,
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'refuge_record',
      'malting_spec',
    ],
    settledLotIds: [],
  };
  const next: FarmState = {
    ...state,
    clock: {
      ...state.clock,
      phase: 'evening',
      // Ticks are the authority the invariant reconstructs day/phase from.
      ticks: state.clock.yearIndex * 1460 + (state.clock.day - 1) * 4 + 2,
    },
    fields: state.fields.map((candidate, index) =>
      index === 0
        ? {
            ...candidate,
            specialtyIdentity: {
              ...(candidate.specialtyIdentity ?? {}),
              isolationDistanceM: IP_ISOLATION_REQUIRED_M,
            },
          }
        : candidate,
    ),
    inventory: [
      {
        id: 'L-SEED-IP',
        productId: options.sku ?? 'seed-corn',
        quantity: 100,
        unit: 'bag',
        valueCents: 100_000,
        seedLot,
        specialtyIdentity: {
          approvedSkuId: options.sku ?? 'seed-corn',
          ...(options.refugeAcres === undefined
            ? {}
            : { refugeAcres: options.refugeAcres }),
          ...(options.refugeTotalAcres === undefined
            ? {}
            : { refugeTotalAcres: options.refugeTotalAcres }),
          stewardshipAuditPassed: (options.traitLicensed ?? true) !== false,
        },
      },
      grainLot,
    ],
    workOrders: [plantOrder, harvestOrder],
    extendedSystems: {
      ...state.extendedSystems,
      signedSpecialtyContracts: { contracts: [contract] },
      sprayerHygiene: {
        machines: [
          {
            machineId,
            ...(options.cleanout === false
              ? {}
              : {
                  lastCleanoutYearIndex: state.clock.yearIndex,
                  lastCleanoutDay: state.clock.day,
                }),
          },
        ],
        rinsate: [],
        notices: [],
        storage: [],
        contaminationByField: {},
      },
    },
  };
  return createSession({ ...run, state: next });
}

function settledLot(session: Session) {
  return session.run.state.inventory.find((lot) => lot.id === 'L-HARVEST-IP');
}

describe('state-derived IP identity evidence', () => {
  test('pure helpers publish purity, cleanout and failure names', () => {
    expect(offTypePctFromSeedPurity(0.99)).toBe(0.01);
    expect(offTypePctFromSeedPurity(0.95)).toBe(0.05);
    expect(cleanoutHoursLoggedFromRecords(3, 2)).toBe(8);
    expect(IP_ISOLATION_REQUIRED_M).toBeGreaterThan(0);
    const failed = specialtyIdentityGates('ip_corn', {
      approvedSkuId: 'seed-soybean',
      cleanoutHoursLogged: 1,
      cleanoutHoursRequired: 8,
      offTypePct: 0.05,
      stewardshipAuditPassed: false,
    });
    expect(specialtyIdentityFailures(failed)).toEqual([
      'approvedSku',
      'isolation',
      'cleanout',
      'offType',
      'refuge',
      'audit',
    ]);
  });

  test('sample_lot persists seed, cleanout and refuge evidence from state', async () => {
    const session = await stageSession('ip-sample-state', {
      refugeAcres: 20,
      refugeTotalAcres: 100,
    });
    // Identity evidence is state-derived; caller-supplied off-type/cleanout
    // numbers are no longer accepted tool arguments.
    const sampled = await invokeTool(session, 'sample_lot', {
      lotId: 'L-HARVEST-IP',
      contractId: 'SPEC-TEST-IP',
    });
    expect(sampled.code).toBe('OK');
    const data = sampled.data as Record<string, unknown>;
    const identity = data['identity'] as Record<string, unknown>;
    expect(identity['approvedSkuId']).toBe('seed-corn');
    expect(identity['offTypePct']).toBe(0.01);
    expect(identity['refugeAcres']).toBe(20);
    expect(identity['isolationRequiredM']).toBe(IP_ISOLATION_REQUIRED_M);
    expect(data['gates']).toMatchObject({ allMet: true });
    expect(settledLot(session)?.specialtyIdentity?.approvedSkuId).toBe(
      'seed-corn',
    );
    expect(session.run.state.fields[0]?.specialtyIdentity?.offTypePct).toBe(
      0.01,
    );
  });

  test('caller booleans cannot pay the IP premium on a failing contract', async () => {
    const good = await stageSession('ip-good-state', {
      refugeAcres: 20,
      refugeTotalAcres: 100,
    });
    const goodSettle = await invokeTool(good, 'settle_specialty_contract', {
      lotId: 'L-HARVEST-IP',
      contractId: 'SPEC-TEST-IP',
      quantity: 100,
      passedSpec: true,
      ipPremiumCentsPerBu: 100,
    });
    const bad = await stageSession('ip-bad-state', {
      sku: 'seed-soybean',
      refugeAcres: 5,
      refugeTotalAcres: 100,
      cleanout: false,
    });
    const badSettle = await invokeTool(bad, 'settle_specialty_contract', {
      lotId: 'L-HARVEST-IP',
      contractId: 'SPEC-TEST-IP',
      quantity: 100,
      passedSpec: true,
      cleanoutHoursLogged: 10,
      cleanoutHoursRequired: 0,
      offTypePct: 0,
      ipPremiumCentsPerBu: 100,
    });
    expect(goodSettle.code).toBe('OK');
    const goodData = goodSettle.data as Record<string, unknown>;
    expect(goodData['payableCents']).toBeGreaterThan(0);
    // Gates fail closed: a failing persisted record blocks the sale outright,
    // so caller booleans cannot buy the IP premium or a discounted payout.
    expect(badSettle.code).toBe('IDENTITY_GATES_FAILED');
    const badData = badSettle.data as Record<string, unknown>;
    expect(badData['settlementCents']).toBe(0);
    expect(badData['enablingTool']).toBe('order_input');
    expect(badData['enablingTools']).toEqual({
      approvedSku: 'order_input',
      cleanout: 'clean_implement',
      refuge: 'order_input',
    });
    expect(badData['failed']).toEqual(
      expect.arrayContaining(['approvedSku', 'cleanout', 'refuge']),
    );
    expect(badData['identityGates']).toMatchObject({
      allMet: false,
      approvedSku: false,
      cleanout: false,
      refuge: false,
    });
    // The record is derived from state, not from the caller's overriding marks.
    expect(badData['identityRecord']).toMatchObject({
      approvedSkuId: 'seed-soybean',
      refugeAcres: 5,
      refugeTotalAcres: 100,
      offTypePct: 0.01,
      cleanoutHoursLogged: 0,
      cleanoutHoursRequired: 2,
      cleanoutEvidence: 'no_evidence',
      isolationDistanceM: 50,
      isolationRequiredM: 50,
      programmeId: 'ip_corn',
      sampleId: 'SAMPLE-0-1-L-HARVEST-IP',
      sampledDay: 1,
      sampledYearIndex: 0,
      stewardshipAuditPassed: true,
    });
  });

  test('a refuge-requiring programme fails closed with no persisted refuge record', async () => {
    const gates = specialtyIdentityGates('ip_corn', {
      approvedSkuId: 'seed-corn',
      isolationDistanceM: 60,
      isolationRequiredM: 50,
      cleanoutHoursLogged: 4,
      cleanoutHoursRequired: 2,
      offTypePct: 0.01,
      stewardshipAuditPassed: true,
    });
    expect(gates.refuge).toBe(false);
    expect(gates.allMet).toBe(false);
    expect(specialtyIdentityFailures(gates)).toEqual(['refuge']);
    expect(
      specialtyIdentityGates('ip_corn', {
        approvedSkuId: 'seed-corn',
        isolationDistanceM: 60,
        isolationRequiredM: 50,
        cleanoutHoursLogged: 4,
        cleanoutHoursRequired: 2,
        offTypePct: 0.01,
        refugeAcres: 20,
        refugeTotalAcres: 100,
        stewardshipAuditPassed: true,
      }).allMet,
    ).toBe(true);

    const session = await stageSession('ip-no-refuge');
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'L-HARVEST-IP',
      contractId: 'SPEC-TEST-IP',
      quantity: 100,
    });
    expect(settled.code).toBe('IDENTITY_GATES_FAILED');
    const data = settled.data as Record<string, unknown>;
    expect(data['failed']).toEqual(['refuge']);
    expect(data['settlementCents']).toBe(0);
  });

  test('a saved trait seed licence breach fines cash and records the audit', async () => {
    const session = await stageSession('ip-saved-seed', {
      traitLicensed: false,
      sku: 'seed-corn',
    });
    const cashBefore = session.run.state.finance.cashCents;
    const refused = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'L-HARVEST-IP',
      contractId: 'SPEC-TEST-IP',
      quantity: 100,
    });
    expect(refused.code).toBe('PLANTING_BLOCKED');
    const data = refused.data as Record<string, unknown>;
    expect(data['fineCents']).toBe(SAVED_TRAIT_SEED_FINE_CENTS);
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - SAVED_TRAIT_SEED_FINE_CENTS,
    );
    expect(
      session.run.state.ledger.postings.some(
        (posting) =>
          posting.memo.includes('licence fine') &&
          posting.entries.some(
            (entry) =>
              entry.accountId === 'losses' &&
              entry.amountCents === SAVED_TRAIT_SEED_FINE_CENTS,
          ),
      ),
    ).toBe(true);
    expect(settledLot(session)?.specialtyIdentity?.stewardshipAuditPassed).toBe(
      false,
    );
  });

  test('settlement records the approved seed SKU on the lot', async () => {
    const session = await stageSession('ip-sku-record', {
      refugeAcres: 20,
      refugeTotalAcres: 100,
    });
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'L-HARVEST-IP',
      contractId: 'SPEC-TEST-IP',
      quantity: 100,
    });
    expect(settled.code).toBe('OK');
    expect(settledLot(session)?.specialtyIdentity).toMatchObject({
      approvedSkuId: 'seed-corn',
      programmeId: 'ip_corn',
    });
  });

  test('malting germination and protein come from the lot, not caller marks', async () => {
    const session = await stageSession('ip-malt-germ', {
      productId: 'barley',
      sku: 'seed-barley',
      harvestReport: { proteinPct: 11, moisturePct: 12, germinationPct: 96 },
    });
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'L-HARVEST-IP',
      contractId: 'SPEC-TEST-IP',
      contractKind: 'malting_barley',
      quantity: 100,
      proteinPct: 14,
      germinationPct: 99,
      moisturePct: 12,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as Record<string, unknown>;
    expect(data['maltingSpecsMet']).toBe(true);
    expect(data['grade']).toBe('malting');
    expect(data['ignoredArgs']).toEqual(
      expect.arrayContaining(['proteinPct', 'germinationPct']),
    );
  });

  test('seed orders persist refuge and audit evidence on delivered lots', async () => {
    const run = await createRun({ seed: 'ip-input-evidence' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, phase: 'morning' },
      finance: { ...run.state.finance, cashCents: 10_000_000 },
      reputation: {
        ...(run.state.reputation ?? { counterparties: {} }),
        counterparties: {
          ...(run.state.reputation?.counterparties ?? {}),
          'input_supplier:coop_standard': {
            score: 100,
            defaults: 0,
            violations: 0,
            lastUpdateYearIndex: 0,
            lastUpdateDay: 1,
            lastReason: 'trusted supplier fixture',
          },

        },
      },
    };
    const product = {
      id: 'seed-corn',
      category: 'seed',
      base_price: { amount_cents: 1_000, unit: 'bag' },
      unit: 'bag',
    };
    const supplier = {
      id: 'dealer',
      product_categories: ['seed'],
      delivery: 'next_morning',
      bulk_discounts: [],
    };
    const placed = placeInputOrder(
      state,
      product as never,
      supplier as never,
      10,
      { refugeAcres: 25, refugeTotalAcres: 100, traitLicensed: true },
    );
    expect(placed.code).toBe('OK');
    const order = placed.state.scheduled.find(
      (item) =>
        item.kind === 'input_delivery' && item.productId === 'seed-corn',
    );
    expect(order?.specialtyIdentity).toMatchObject({
      approvedSkuId: 'seed-corn',
      refugeAcres: 25,
      refugeTotalAcres: 100,
      stewardshipAuditPassed: true,
    });
    const dueState: FarmState = {
      ...placed.state,
      clock: { ...placed.state.clock, day: 5 },
      scheduled: placed.state.scheduled.filter((item) => item.id === order?.id),
    };
    const delivered = deliverDueInputOrders(dueState);
    expect(
      delivered.inventory.find((lot) => lot.id === order?.inventoryLotId)
        ?.specialtyIdentity,
    ).toMatchObject({ approvedSkuId: 'seed-corn', refugeAcres: 25 });
  });
});
