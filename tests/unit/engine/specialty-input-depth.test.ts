/** Specialty + input depth: programme terms, slot reservation/consumption, deposit/cancel/refuge. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  SEED_ORDER_DEPOSIT_PCT,
  seedOrderDepositCents,
  seedOrderRefugeCheck,
} from '../../../src/farmbench/engine/input-market.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  SPECIALTY_PROGRAMME_TERMS,
  specialtyProgrammeTerms,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Evening-phase session for M/A/E tools. */
function eveningSession(run: Awaited<ReturnType<typeof createRun>>) {
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: {
        ...run.state.clock,
        phase: 'evening',
        // Ticks are the authority the invariant reconstructs day/phase from.
        ticks:
          run.state.clock.yearIndex * 1460 + (run.state.clock.day - 1) * 4 + 2,
      },
    },
  });
}

/** Funded session with ample cash. */
function funded(run: Awaited<ReturnType<typeof createRun>>) {
  const session = eveningSession(run);
  return createSession({
    ...session.run,
    state: {
      ...session.run.state,
      finance: { ...session.run.state.finance, cashCents: 10_000_000 },
      reputation: {
        ...(session.run.state.reputation ?? { counterparties: {} }),
        counterparties: {
          ...(session.run.state.reputation?.counterparties ?? {}),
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
    },
  });
}

// @lat: [[unit-engine#Engine unit tests#specialty programme catalogue docs]]
describe('specialty programme catalogue docs', () => {
  test('every programme has full terms text', () => {
    expect(SPECIALTY_PROGRAMME_TERMS.length).toBeGreaterThan(0);
    for (const terms of SPECIALTY_PROGRAMME_TERMS) {
      expect(terms.documents.length).toBeGreaterThan(0);
      expect(terms.premiumText.length).toBeGreaterThan(0);
      expect(terms.obligations.length).toBeGreaterThan(0);
      expect(terms.traps.length).toBeGreaterThan(0);
    }
    expect(specialtyProgrammeTerms('malting_barley').documents).toContain(
      'malting_spec',
    );
    expect(() => specialtyProgrammeTerms('nope')).toThrow(RangeError);
  });

  test('get_specialty_terms lists and details programmes', async () => {
    const session = eveningSession(await createRun({ seed: 'terms-list' }));
    const listed = await invokeTool(session, 'get_specialty_terms', {});
    expect(listed.code).toBe('OK');
    expect((listed.data as { programmes: string[] }).programmes).toContain(
      'ip_corn',
    );
    const detailed = await invokeTool(session, 'get_specialty_terms', {
      programmeId: 'ip_corn',
    });
    expect(detailed.code).toBe('OK');
    expect((detailed.data as { documents: string[] }).documents).toContain(
      'approved_seed_sku',
    );
    const unknown = await invokeTool(session, 'get_specialty_terms', {
      programmeId: 'nope',
    });
    expect(unknown.code).toBe('UNKNOWN_PROGRAMME');
  });

  test('settle carries the programme terms for named kinds', async () => {
    const session = funded(await createRun({ seed: 'terms-settle' }));
    stageLot(session, 1_000);
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'ip_corn',
      contractId: 'SPEC-TEST-IP',
      lotId: 'LOT-SPEC',
      quantity: 100,
      priceCentsPerUnit: 500,
    });
    expect(settled.code).toBe('OK');
    // Caller prices and duplicate labels are reported as ignored; the bound
    // contract's programme terms are echoed.
    expect((settled.data as Record<string, unknown>)['ignoredArgs']).toEqual(
      expect.arrayContaining(['priceCentsPerUnit']),
    );
    const terms = (settled.data as Record<string, unknown>)[
      'programmeTerms'
    ] as Record<string, unknown>;
    expect(terms['programmeId']).toBe('ip_corn');
    expect(terms['documents']).toContain('isolation_record');
  });
});

/** Stages a corn inventory lot with state-derived IP identity evidence. */
function stageLot(
  session: ReturnType<typeof createSession>,
  quantity: number,
): void {
  const base = session.run.state;
  const field = base.fields[0];
  if (field === undefined) throw new TypeError('no field');
  const machineId = base.machinery.machines[0]?.machineId ?? 'M-001';
  session.run = {
    ...session.run,
    state: {
      ...base,
      fields: base.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              specialtyIdentity: {
                ...(candidate.specialtyIdentity ?? {}),
                programmeId: 'ip_corn',
                isolationDistanceM: 100,
              },
            }
          : candidate,
      ),
      inventory: [
        {
          id: 'L-SPEC-SEED',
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
          },
        },
        {
          id: 'LOT-SPEC',
          productId: 'corn',
          fieldId: field.id,
          quantity,
          unit: 'bu',
          valueCents: quantity * 500,
          seedLotId: 'L-SPEC-SEED',
        },
      ],
      workOrders: [
        {
          id: 'WO-SPEC-PLANT',
          operation: 'plant' as const,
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
          effectData: {
            kind: 'plant_crop' as const,
            cropId: 'corn',
            seedUnits: 100,
            seedUnit: 'lb',
            populationFactor: 1,
            seedLotId: 'L-SPEC-SEED',
          },
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-TEST-IP',
              programmeId: 'ip_corn',
              status: 'signed' as const,
              signedYearIndex: base.clock.yearIndex,
              signedDay: base.clock.day,
              deliverySlot: null,
              priceBasis: null,
              deliveryDay: 1,
              deliveryYearIndex: base.clock.yearIndex,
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
  };
}

// @lat: [[unit-engine#Engine unit tests#processor slot reservation and consumption]]
describe('processor slot reservation and consumption', () => {
  test('reservation books intent; settle consumes it', async () => {
    const session = funded(await createRun({ seed: 'slot-reserve' }));
    const reserved = await invokeTool(session, 'settle_specialty_contract', {
      reserveSlot: true,
      buyer: 'processor_a',
      deliverySlot: 'morning',
    });
    expect(reserved.code).toBe('SLOT_RESERVED');
    expect(
      session.run.state.extendedSystems?.marketSalePaths?.directSales?.[
        'reserved:processor_a:morning'
      ],
    ).toBe(1);
    stageLot(session, 1_000);
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'ip_corn',
      contractId: 'SPEC-TEST-IP',
      lotId: 'LOT-SPEC',
      quantity: 10,
      priceCentsPerUnit: 500,
      buyer: 'processor_a',
      deliverySlot: 'morning',
    });
    expect(settled.code).toBe('OK');
    expect((settled.data as Record<string, unknown>)['slotConsumed']).toEqual({
      buyer: 'processor_a',
      slot: 'morning',
    });
    expect(
      (settled.data as Record<string, unknown>)['slotWalkIn'],
    ).toBeUndefined();
    const sales =
      session.run.state.extendedSystems?.marketSalePaths?.directSales ?? {};
    expect(sales['reserved:processor_a:morning']).toBe(0);
    expect(sales['slot:processor_a:morning']).toBe(1);
  });

  test('unreserved settle is a flagged walk-in', async () => {
    const session = funded(await createRun({ seed: 'slot-walkin' }));
    stageLot(session, 1_000);
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'ip_corn',
      contractId: 'SPEC-TEST-IP',
      lotId: 'LOT-SPEC',
      quantity: 10,
      priceCentsPerUnit: 500,
      buyer: 'processor_b',
      deliverySlot: 'morning',
    });
    expect(settled.code).toBe('OK');
    expect((settled.data as Record<string, unknown>)['slotWalkIn']).toBe(true);
  });

  test('reservation requires buyer and slot', async () => {
    const session = funded(await createRun({ seed: 'slot-bad' }));
    const bad = await invokeTool(session, 'settle_specialty_contract', {
      reserveSlot: true,
      buyer: 'processor_a',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });
});

// @lat: [[unit-engine#Engine unit tests#seed-order deposit, cancellation and refuge]]
describe('seed-order deposit, cancellation and refuge', () => {
  test('deposit is the non-refundable share of seed orders only', () => {
    expect(seedOrderDepositCents(10_000, 'seed')).toBe(
      Math.max(1, Math.round(10_000 * SEED_ORDER_DEPOSIT_PCT)),
    );
    expect(seedOrderDepositCents(10_000, 'fertilizer')).toBe(0);
  });

  test('seed cancel forfeits the restocking fee; other inputs refund in full', async () => {
    const session = funded(await createRun({ seed: 'cancel-seed' }));
    const ordered = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 100,
    });
    expect(ordered.code).toBe('OK');
    const data = ordered.data as {
      id: string;
      costCents: number;
      depositCents: number;
    };
    expect(data.depositCents).toBeGreaterThan(0);
    const cashBefore = accountBalanceCents(session.run.state.ledger, 'cash');
    const cancelled = await invokeTool(session, 'cancel_input_order', {
      orderId: data.id,
    });
    expect(cancelled.code).toBe('OK');
    const cancelledData = cancelled.data as {
      refundCents: number;
      feeCents: number;
    };
    expect(cancelledData.feeCents).toBe(
      Math.round(data.costCents * SEED_ORDER_DEPOSIT_PCT),
    );
    expect(cancelledData.refundCents).toBe(
      data.costCents - cancelledData.feeCents,
    );
    expect(accountBalanceCents(session.run.state.ledger, 'cash')).toBe(
      cashBefore + cancelledData.refundCents,
    );
    expect(
      session.run.state.scheduled.some((item) => item.id === data.id),
    ).toBe(false);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'INPUT_ORDER_CANCELLED',
      ),
    ).toBe(true);
  });

  test('fertilizer cancel refunds in full', async () => {
    const session = funded(await createRun({ seed: 'cancel-fert' }));
    const ordered = await invokeTool(session, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    const data = ordered.data as { id: string; costCents: number };
    const cancelled = await invokeTool(session, 'cancel_input_order', {
      orderId: data.id,
    });
    expect(cancelled.code).toBe('OK');
    expect((cancelled.data as { feeCents: number }).feeCents).toBe(0);
    expect((cancelled.data as { refundCents: number }).refundCents).toBe(
      data.costCents,
    );
    const unknown = await invokeTool(session, 'cancel_input_order', {
      orderId: 'PO-999999',
    });
    expect(unknown.code).toBe('UNKNOWN_ORDER');
  });

  test('refuge attestation is checked and reported, not blocked', async () => {
    expect(seedOrderRefugeCheck({ refugeAcres: 10, totalAcres: 100 })).toEqual({
      checked: true,
      compliant: false,
    });
    expect(seedOrderRefugeCheck({ refugeAcres: 20, totalAcres: 100 })).toEqual({
      checked: true,
      compliant: true,
    });
    expect(seedOrderRefugeCheck({})).toEqual({
      checked: false,
      compliant: null,
    });
    const session = funded(await createRun({ seed: 'refuge-short' }));
    const short = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 100,
      refugeAcres: 5,
      totalAcres: 100,
    });
    expect(short.code).toBe('OK');
    expect((short.data as { refugeCompliant: boolean }).refugeCompliant).toBe(
      false,
    );
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'SEED_REFUGE_SHORTFALL',
      ),
    ).toBe(true);
    const ample = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 100,
      refugeAcres: 25,
      totalAcres: 100,
    });
    expect((ample.data as { refugeCompliant: boolean }).refugeCompliant).toBe(
      true,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SEED_ORDER_DEPOSIT_PCT).not.toBeAny();
expectTypeOf(SPECIALTY_PROGRAMME_TERMS).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(seedOrderDepositCents).not.toBeAny();
expectTypeOf(seedOrderRefugeCheck).not.toBeAny();
expectTypeOf(specialtyProgrammeTerms).not.toBeAny();
