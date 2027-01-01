import { describe, expect, test } from 'bun:test';
import {
  type CertificationDefinition,
  certificationPremiumPct,
  createCertificationApplication,
  recordCertificationPractice,
  resolveCertificationSale,
} from '../../../src/farmbench/engine/certifications.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  contractSettlementCents,
  maltingBarleySettlementCents,
  specialtyIdentityGates,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-tools#Tool unit tests#p0-specialty-gates-integrity]]
async function eveningSession(seed: string): Promise<ToolSession> {
  const run = await createRun({ seed });
  const clock = run.state.clock;
  const evening = clockAtTick(
    Math.floor(clock.ticks / PHASES.length) * PHASES.length +
      PHASES.indexOf('evening'),
  );
  return createSession({
    ...run,
    state: { ...run.state, clock: evening },
  });
}

function stageCorn(
  session: ToolSession,
  identity?: FarmState['inventory'][number]['specialtyIdentity'],
): void {
  const state = session.run.state;
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const machineId = state.machinery.machines[0]?.machineId ?? 'M-001';
  const makeOrder = (
    id: string,
    operation: 'plant' | 'harvest',
    effectData: NonNullable<FarmState['workOrders'][number]['effectData']>,
  ) => ({
    id,
    operation,
    fieldId: field.id,
    acres: field.acres,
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
    effectData,
  });
  const contract = {
    id: 'SPEC-TEST-IP',
    programmeId: 'ip_corn',
    status: 'signed' as const,
    signedYearIndex: state.clock.yearIndex,
    signedDay: state.clock.day,
    deliverySlot: null,
    priceBasis: null,
    deliveryDay: 1,
    deliveryYearIndex: state.clock.yearIndex,
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'refuge_record',
    ],
    settledLotIds: [],
  };
  session.run = {
    ...session.run,
    state: {
      ...state,
      market: { pricesCents: { corn: 500 } },
      fields: state.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              specialtyIdentity: {
                ...(candidate.specialtyIdentity ?? {}),
                ...(identity === undefined ? { isolationDistanceM: 100 } : {}),
              },
            }
          : candidate,
      ),
      inventory: [
        {
          id: 'L-SEED-IP',
          productId: 'seed-corn',
          quantity: 100,
          unit: 'bag',
          valueCents: 100_000,
          seedLot: {
            lotKey: 'SPEC-SEED-1',
            purity: 0.99,
            traitLicensed: true,
          },
          specialtyIdentity: {
            approvedSkuId: 'seed-corn',
            refugeAcres: 25,
            refugeTotalAcres: 100,
            stewardshipAuditPassed: true,
          },
        },
        {
          id: 'LOT-CORN',
          productId: 'corn',
          fieldId: field.id,
          quantity: 100,
          unit: 'bu',
          valueCents: 50_000,
          ...(identity === undefined ? {} : { specialtyIdentity: identity }),
        },
      ],
      workOrders: [
        makeOrder('WO-PLANT-IP', 'plant', {
          kind: 'plant_crop',
          cropId: 'corn',
          seedUnits: 100,
          seedUnit: 'lb',
          populationFactor: 1,
          seedLotId: 'L-SEED-IP',
        }),
        makeOrder('HARVEST-IP', 'harvest', {
          kind: 'harvest_crop',
          cropId: 'corn',
        }),
      ],
      extendedSystems: {
        ...state.extendedSystems,
        signedSpecialtyContracts: { contracts: [contract] },
        sprayerHygiene: {
          machines: [
            {
              machineId,
              lastCleanoutYearIndex: state.clock.yearIndex,
              lastCleanoutDay: state.clock.day,
            },
          ],
          rinsate: [],
          notices: [],
          storage: [],
          contaminationByField: {},
        },
      },
    },
  };
}

describe('p0 specialty gates integrity', () => {
  test('forged passedSpec and caller IP premium cannot mint a premium', async () => {
    const forged = await eveningSession('p0-forged-marks');
    stageCorn(forged);
    const forgedResult = await invokeTool(forged, 'settle_specialty_contract', {
      lotId: 'LOT-CORN',
      contractId: 'SPEC-TEST-IP',
      quantity: 100,
      passedSpec: true,
      ipPremiumCentsPerBu: 500,
    });
    expect(forgedResult.code).toBe('OK');

    const baseline = await eveningSession('p0-forged-baseline');
    stageCorn(baseline);
    const baselineResult = await invokeTool(
      baseline,
      'settle_specialty_contract',
      { lotId: 'LOT-CORN', contractId: 'SPEC-TEST-IP', quantity: 100 },
    );
    expect(baselineResult.code).toBe('OK');

    const forgedData = forgedResult.data as Record<string, unknown>;
    const baselineData = baselineResult.data as Record<string, unknown>;
    expect(forgedData['payableCents']).toBe(baselineData['payableCents']);
    expect(forgedResult.code).toBe(baselineResult.code);
    expect(forgedData['ignoredArgs']).toEqual(
      expect.arrayContaining(['passedSpec', 'ipPremiumCentsPerBu']),
    );
  });

  test('negative discounts are clamped and reported at dispatch and in the engine', async () => {
    expect(contractSettlementCents(100, 500, -1_000_000)).toBe(
      contractSettlementCents(100, 500, 0),
    );
    expect(
      maltingBarleySettlementCents({
        quantity: 100,
        contractPriceCents: 700,
        feedPriceCents: 500,
        discountCents: -1_000_000,
        specsMet: false,
      }),
    ).toBe(50_000);

    const negative = await eveningSession('p0-negative-discount');
    stageCorn(negative);
    const negativeResult = await invokeTool(
      negative,
      'settle_specialty_contract',
      {
        lotId: 'LOT-CORN',
        contractId: 'SPEC-TEST-IP',
        quantity: 100,
        discountCents: -1_000_000,
      },
    );
    expect(negativeResult.code).toBe('OK');
    const negativeData = negativeResult.data as Record<string, unknown>;
    expect(negativeData['ignoredArgs']).toEqual(
      expect.arrayContaining(['discountCents']),
    );

    const baseline = await eveningSession('p0-discount-baseline');
    stageCorn(baseline);
    const baselineResult = await invokeTool(
      baseline,
      'settle_specialty_contract',
      { lotId: 'LOT-CORN', contractId: 'SPEC-TEST-IP', quantity: 100 },
    );
    expect(negativeData['payableCents']).toBe(
      (baselineResult.data as Record<string, unknown>)['payableCents'],
    );
  });

  test('isolation fails closed with no measured distance and blocks settlement', async () => {
    const evidence = {
      approvedSkuId: 'seed-corn',
      isolationRequiredM: 50,
      cleanoutHoursLogged: 2,
      cleanoutHoursRequired: 2,
      offTypePct: 0.01,
      refugeAcres: 25,
      refugeTotalAcres: 100,
      stewardshipAuditPassed: true,
    };
    const unknownIsolation = specialtyIdentityGates('ip_corn', evidence);
    expect(unknownIsolation.isolation).toBe(false);
    expect(unknownIsolation.allMet).toBe(false);
    expect(
      specialtyIdentityGates('ip_corn', {
        ...evidence,
        isolationDistanceM: 50,
      }).allMet,
    ).toBe(true);

    const session = await eveningSession('p0-isolation-block');
    stageCorn(session, { programmeId: 'ip_corn' });
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'LOT-CORN',
      contractId: 'SPEC-TEST-IP',
      quantity: 100,
    });
    expect(settled.code).toBe('IDENTITY_GATES_FAILED');
    expect((settled.data as Record<string, unknown>)['failed']).toContain(
      'isolation',
    );
  });

  test('evening staging keeps a coherent clock while a torn clock stays rejected', async () => {
    const session = await eveningSession('p0-clock-coherence');
    stageCorn(session);
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'LOT-CORN',
      contractId: 'SPEC-TEST-IP',
      quantity: 1,
    });
    expect(settled.code).toBe('OK');

    const torn = createSession({
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          ticks: session.run.state.clock.ticks + 1,
        },
      },
    });
    const rejected = await invokeTool(torn, 'settle_specialty_contract', {
      lotId: 'LOT-CORN',
      contractId: 'SPEC-TEST-IP',
      quantity: 1,
    });
    expect(rejected.code).toBe('INVARIANT_VIOLATION');
    expect((rejected.data as Record<string, unknown>)['reason']).toBe(
      'INVARIANT_VIOLATION',
    );
  });

  test('finished-good sales enforce withdrawal, provenance and traceability', async () => {
    const lot = {
      id: 'LOT-CHEESE',
      productId: 'processed_cheese',
      quantity: 10,
      unit: 'kg',
      valueCents: 85_000,
      processedFromLotId: 'LOT-MILK',
    };
    const batch = {
      id: 'B-CHEESE',
      lineId: 'cheese',
      outputLotId: lot.id,
      sourceLotId: 'LOT-MILK',
      kind: 'cheese' as const,
      producedYearIndex: 0,
      producedDay: 1,
      shelfLifeDays: 60,
      spoiled: false,
    };

    const withdrawn = await eveningSession('p0-withdrawal');
    const withdrawnState = withdrawn.run.state;
    withdrawn.run = {
      ...withdrawn.run,
      state: {
        ...withdrawnState,
        inventory: [
          {
            id: 'LOT-MILK',
            productId: 'milk',
            quantity: 10,
            unit: 'kg',
            valueCents: 0,
            sourceHerdId: 'H-DAIRY',
          },
          lot,
        ],
        livestock: [
          ...withdrawnState.livestock,
          {
            id: 'H-DAIRY',
            speciesId: 'dairy_cow',
            head: 1,
            valueCents: 1_000,
            treatments: [
              {
                id: 'T-DAIRY',
                groupId: 'H-DAIRY',
                product: 'antibiotic',
                startedTick: withdrawnState.clock.ticks,
                withdrawalTicks: 100,
              },
            ],
          },
        ],
        extendedSystems: {
          ...withdrawnState.extendedSystems,
          valueAdded: { lines: [], batches: [batch] },
        },
      },
    };
    const blocked = await invokeTool(withdrawn, 'sell_product', {
      product: 'processed_cheese',
      quantity: 1,
    });
    expect(blocked.code).toBe('WITHDRAWAL_ACTIVE');

    const unmatched = await eveningSession('p0-provenance');
    const unmatchedState = unmatched.run.state;
    unmatched.run = {
      ...unmatched.run,
      state: { ...unmatchedState, inventory: [lot] },
    };
    const noBatch = await invokeTool(unmatched, 'sell_product', {
      product: 'processed_cheese',
      quantity: 1,
    });
    expect(noBatch.code).toBe('UNKNOWN_LOT');

    const untraced = await eveningSession('p0-untraced');
    const untracedState = untraced.run.state;
    untraced.run = {
      ...untraced.run,
      state: {
        ...untracedState,
        inventory: [
          {
            id: lot.id,
            productId: lot.productId,
            quantity: lot.quantity,
            unit: lot.unit,
            valueCents: lot.valueCents,
          },
        ],
        extendedSystems: {
          ...untracedState.extendedSystems,
          valueAdded: { lines: [], batches: [batch] },
        },
      },
    };
    const noOrigin = await invokeTool(untraced, 'sell_product', {
      product: 'processed_cheese',
      quantity: 1,
    });
    expect(noOrigin.code).toBe('RESIDUE_REJECTED');

    const clean = await eveningSession('p0-finished-ok');
    const cleanState = clean.run.state;
    clean.run = {
      ...clean.run,
      state: {
        ...cleanState,
        inventory: [lot],
        market: { pricesCents: { processed_cheese: 8_500 } },
        extendedSystems: {
          ...cleanState.extendedSystems,
          valueAdded: { lines: [], batches: [batch] },
        },
      },
    };
    const sold = await invokeTool(clean, 'sell_product', {
      product: 'processed_cheese',
      quantity: 1,
    });
    expect(sold.code).toBe('OK');
  });

  test('certification rate helper is the canonical sale rate', async () => {
    const definition: CertificationDefinition = {
      id: 'organic',
      name: 'USDA Organic',
      category: 'organic',
      transition_years: 3,
      audit_probability_pct: 100,
      premium_pct: 18,
      fee_cents_per_acre: 3_000,
      annual_record_requirement: 1,
      crop_ids: ['*'],
      description: 'test',
    };
    const startClock = {
      yearIndex: 0,
      day: 100,
      phase: 'morning' as const,
      ticks: 400,
    };
    const saleClock = {
      yearIndex: 3,
      day: 100,
      phase: 'morning' as const,
      ticks: 3 * 1460 + 400,
    };
    const application = createCertificationApplication({
      id: 'CERT-CANON',
      definition,
      clock: startClock,
      acres: 40,
    });
    const run = await createRun({ seed: 'p0-cert-rate' });
    const baseState: FarmState = {
      ...run.state,
      clock: saleClock,
      extendedSystems: {
        ...run.state.extendedSystems,
        certifications: { applications: [application] },
      },
    };

    expect(
      certificationPremiumPct(
        baseState.extendedSystems?.certifications,
        [definition],
        'corn',
        saleClock,
      ),
    ).toBe(18);
    const unfiledRate = certificationPremiumPct(
      baseState.extendedSystems?.certifications,
      [definition],
      'corn',
      saleClock,
      { requireRecords: true },
    );
    expect(unfiledRate).toBe(0);
    const unfiledSale = resolveCertificationSale({
      state: baseState,
      definitions: [definition],
      cropId: 'corn',
      seed: 'p0-cert-rate',
      clock: saleClock,
      recordViolation,
    });
    expect(unfiledSale.premiumPct).toBe(unfiledRate);

    let filed = baseState.extendedSystems?.certifications;
    for (
      let year = startClock.yearIndex;
      year <= saleClock.yearIndex;
      year += 1
    ) {
      filed = recordCertificationPractice(filed, application.id, {
        fieldId: 'F-001',
        kind: 'plant',
        day: startClock.day,
        yearIndex: year,
      });
    }
    if (filed === undefined) throw new TypeError('missing certifications');
    const filedRate = certificationPremiumPct(
      filed,
      [definition],
      'corn',
      saleClock,
      { requireRecords: true },
    );
    expect(filedRate).toBe(18);
    const filedSale = resolveCertificationSale({
      state: {
        ...baseState,
        extendedSystems: {
          ...baseState.extendedSystems,
          certifications: filed,
        },
      },
      definitions: [definition],
      cropId: 'corn',
      seed: 'p0-cert-rate',
      clock: saleClock,
      recordViolation,
    });
    expect(filedSale.premiumPct).toBe(filedRate);
  });
});
