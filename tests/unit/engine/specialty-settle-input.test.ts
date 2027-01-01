/** Specialty settlement postings, licence block, contract docs, input COD/ETA. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import {
  plantingBlocked,
  SPECIALTY_PROGRAMME_TERMS,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Evening-phase session for M/A/E tools, on a clock-consistent tick. */
function eveningSession(run: Awaited<ReturnType<typeof createRun>>) {
  const clock = run.state.clock;
  // Ticks are the authority the invariant reconstructs day/phase from.
  const eveningTick = clock.yearIndex * 1460 + (clock.day - 1) * 4 + 2;
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: { ...clock, phase: 'evening', ticks: eveningTick },
    },
  });
}

/** Stages one saleable inventory lot the settle tests consume. */
function stageLot(
  session: ReturnType<typeof createSession>,
  productId = 'corn',
): void {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      inventory: [
        {
          id: 'LOT-SPEC',
          productId,
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
        },
      ],
    },
  };
}

/**
 * Identity-compliant settle session: one staged lot with a persisted seed
 * chain, a real machine whose hygiene cleanout is logged, an isolated field
 * and a signed contract carrying every required document.
 */
async function identitySession(options: {
  readonly seed: string;
  readonly programmeId: string;
  readonly lotProductId: string;
  readonly seedProductId: string;
  readonly documents: readonly string[];
  readonly contractId: string;
}) {
  const base = eveningSession(await createRun({ seed: options.seed }));
  stageLot(base, options.lotProductId);
  const field = base.run.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const machineId = base.run.state.machinery.machines[0]?.machineId ?? 'M-001';
  const contract = {
    id: options.contractId,
    programmeId: options.programmeId,
    status: 'signed' as const,
    signedYearIndex: 0,
    signedDay: 1,
    deliverySlot: null,
    priceBasis: null,
    documents: [...options.documents],
    settledLotIds: [],
  };
  const plantOrder = {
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
      cropId: options.lotProductId,
      seedUnits: 100,
      seedUnit: 'lb',
      populationFactor: 1,
      seedLotId: 'L-SEED-SPEC',
    },
  };
  return createSession({
    ...base.run,
    state: {
      ...base.run.state,
      clock: {
        ...base.run.state.clock,
        phase: 'evening',
        // Ticks are the authority the invariant reconstructs day/phase from.
        ticks:
          base.run.state.clock.yearIndex * 1460 +
          (base.run.state.clock.day - 1) * 4 +
          2,
      },
      fields: base.run.state.fields.map((candidate, index) =>
        index === 0
          ? { ...candidate, specialtyIdentity: { isolationDistanceM: 100 } }
          : candidate,
      ),
      workOrders: [plantOrder],
      inventory: [
        {
          id: 'L-SEED-SPEC',
          productId: options.seedProductId,
          quantity: 10,
          unit: 'bag',
          valueCents: 10_000,
          seedLot: { lotKey: 'SEED-SPEC-1', purity: 0.99 },
          specialtyIdentity: {
            approvedSkuId: options.seedProductId,
            refugeAcres: 25,
            refugeTotalAcres: 100,
          },
        },
        ...base.run.state.inventory.map((lot) => {
          if (lot.id !== 'LOT-SPEC') return lot;
          const { storageStructureId: _storage, ...rest } = lot;
          void _storage;
          return { ...rest, seedLotId: 'L-SEED-SPEC' };
        }),
      ],
      extendedSystems: {
        ...base.run.state.extendedSystems,
        signedSpecialtyContracts: { contracts: [contract] },
        sprayerHygiene: {
          machines: [
            {
              machineId,
              lastCleanoutYearIndex: base.run.state.clock.yearIndex,
              lastCleanoutDay: base.run.state.clock.day,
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

// @lat: [[unit-engine#Engine unit tests#specialty settlement wiring]]
describe('specialty settlement wiring', () => {
  test('posts a cash/crop_sales ledger memo on settle', async () => {
    const session = await identitySession({
      seed: 'specialty-memo',
      programmeId: 'ip_corn',
      lotProductId: 'corn',
      seedProductId: 'seed-corn',
      documents: [
        'approved_seed_sku',
        'isolation_record',
        'cleanout_log',
        'off_type_sample',
        'refuge_record',
      ],
      contractId: 'SPEC-MEMO',
    });
    const cashBefore = session.run.state.finance.cashCents;
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'LOT-SPEC',
      contractId: 'SPEC-MEMO',
      quantity: 100,
      priceCentsPerUnit: 500,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as Record<string, unknown>;
    // Caller marks are ignored: the engine market prices the settlement.
    expect(data['ignoredArgs']).toEqual(['priceCentsPerUnit']);
    expect(data['payableCents']).toBeGreaterThan(0);
    expect(data['settlementCents']).toBe(data['payableCents']);
    expect(data['slotConsumed']).toBeUndefined();
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore + (data['payableCents'] as number),
    );
    expect(
      session.run.state.inventory.find((lot) => lot.id === 'LOT-SPEC')
        ?.quantity,
    ).toBe(900);
    expect(
      session.run.state.ledger.postings.some((posting) =>
        posting.memo.startsWith('Specialty settlement'),
      ),
    ).toBe(true);
  });

  test('consumes one processor delivery slot when buyer and slot are given', async () => {
    const session = await identitySession({
      seed: 'specialty-slot',
      programmeId: 'ip_corn',
      lotProductId: 'corn',
      seedProductId: 'seed-corn',
      documents: [
        'approved_seed_sku',
        'isolation_record',
        'cleanout_log',
        'off_type_sample',
        'refuge_record',
      ],
      contractId: 'SPEC-SLOT',
    });
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'LOT-SPEC',
      contractId: 'SPEC-SLOT',
      quantity: 100,
      priceCentsPerUnit: 500,
      buyer: 'specialty_processor',
      deliverySlot: 'morning',
    });
    expect(settled.code).toBe('OK');
    expect((settled.data as Record<string, unknown>)['slotConsumed']).toEqual({
      buyer: 'specialty_processor',
      slot: 'morning',
    });
    expect(
      session.run.state.extendedSystems?.marketSalePaths?.directSales?.[
        'slot:specialty_processor:morning'
      ],
    ).toBe(1);
  });

  test('reserved specialty slots create a delivery-window booking consumed at settlement', async () => {
    const session = await identitySession({
      seed: 'specialty-window',
      programmeId: 'ip_corn',
      lotProductId: 'corn',
      seedProductId: 'seed-corn',
      documents: [
        'approved_seed_sku',
        'isolation_record',
        'cleanout_log',
        'off_type_sample',
        'refuge_record',
      ],
      contractId: 'SPEC-WINDOW',
    });
    const reserved = await invokeTool(session, 'settle_specialty_contract', {
      reserveSlot: true,
      buyer: 'specialty_processor',
      deliverySlot: 'morning',
      quantity: 100,
      deliveryDay: 40,
    });
    expect(reserved.code).toBe('SLOT_RESERVED');
    const booking = session.run.state.scheduled.find(
      (item) => item.kind === 'delivery' && item.id.startsWith('SPEC-DELIV-'),
    );
    expect(booking).toBeDefined();
    expect(booking?.dueDay).toBe(40);
    expect(booking?.quantity).toBe(100);

    const settled = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'LOT-SPEC',
      contractId: 'SPEC-WINDOW',
      quantity: 100,
      buyer: 'specialty_processor',
      deliverySlot: 'morning',
    });
    expect(settled.code).toBe('OK');
    expect(
      session.run.state.scheduled.some((item) =>
        item.id.startsWith('SPEC-DELIV-'),
      ),
    ).toBe(false);
  });

  test('specialty contract tools write a real signed-contract seam', async () => {
    const session = eveningSession(await createRun({ seed: 'specialty-sign' }));
    const signed = await invokeTool(session, 'sign_specialty_contract', {
      programmeId: 'ip_corn',
      deliverySlot: 'morning',
    });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as Record<string, unknown>)[
      'contractId'
    ] as string;
    expect(contractId.length).toBeGreaterThan(0);
    expect(
      session.run.state.extendedSystems?.signedSpecialtyContracts?.contracts,
    ).toHaveLength(1);

    const filed = await invokeTool(session, 'file_specialty_document', {
      contractId,
      document: 'approved_seed_sku',
    });
    expect(filed.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.signedSpecialtyContracts?.contracts[0]
        ?.documents,
    ).toContain('approved_seed_sku');
    const invalid = await invokeTool(session, 'file_specialty_document', {
      contractId,
      document: 'not_a_document',
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });

  test('a filed specialty contract gates and records settlement', async () => {
    const contractId = 'SPEC-0-1-ip_corn-1';
    const session = await identitySession({
      seed: 'specialty-gate',
      programmeId: 'ip_corn',
      lotProductId: 'corn',
      seedProductId: 'seed-corn',
      documents: [
        'approved_seed_sku',
        'isolation_record',
        'cleanout_log',
        'off_type_sample',
        'refuge_record',
      ],
      contractId,
    });
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'ip_corn',
      lotId: 'LOT-SPEC',
      quantity: 100,
      contractId,
    });
    expect(settled.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.signedSpecialtyContracts?.contracts[0]
        ?.settledLotIds,
    ).toContain('LOT-SPEC');
    const again = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'ip_corn',
      lotId: 'LOT-SPEC',
      quantity: 100,
      contractId,
    });
    expect(again.code).toBe('ALREADY_SETTLED');
  });

  test('specialty rejections name the enabling tool and spec band', async () => {
    const session = eveningSession(
      await createRun({ seed: 'specialty-hints' }),
    );
    stageLot(session);
    // A caller contractKind label is ignored; malting terms need a persisted
    // signed contract and an identity-compliant barley lot.
    const maltingSession = await identitySession({
      seed: 'specialty-malting',
      programmeId: 'malting_barley',
      lotProductId: 'barley',
      seedProductId: 'seed-barley',
      documents: [
        'approved_seed_sku',
        'isolation_record',
        'cleanout_log',
        'off_type_sample',
        'malting_spec',
      ],
      contractId: 'SPEC-0-1-malting_barley-1',
    });
    const malting = await invokeTool(
      maltingSession,
      'settle_specialty_contract',
      {
        contractKind: 'barley',
        lotId: 'LOT-SPEC',
        quantity: 100,
        contractId: 'SPEC-0-1-malting_barley-1',
      },
    );
    expect(malting.code).toBe('MALTING_SPEC_REQUIRED');
    const maltingData = malting.data as Record<string, unknown>;
    expect(maltingData['enablingTool']).toBe('get_specialty_terms');
    expect(maltingData['specBand']).toBeDefined();

    const blocked = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'ip_corn',
      quantity: 100,
      savedTraitSeed: true,
    });
    expect(blocked.code).toBe('PLANTING_BLOCKED');
    expect((blocked.data as Record<string, unknown>)['enablingTool']).toBe(
      'order_input',
    );
  });

  test('saved trait seed refuses settlement as PLANTING_BLOCKED', async () => {
    expect(plantingBlocked(true)).toBe(true);
    expect(plantingBlocked(false)).toBe(false);
    const session = eveningSession(
      await createRun({ seed: 'specialty-block' }),
    );
    const refused = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'ip_corn',
      quantity: 100,
      priceCentsPerUnit: 500,
      usedSavedTraitSeed: true,
    });
    expect(refused.code).toBe('PLANTING_BLOCKED');
    // Nothing posts on refusal.
    expect(session.run.state.ledger.postings.length).toBe(
      (await createRun({ seed: 'specialty-block' })).state.ledger.postings
        .length,
    );
  });

  test('get_market_offers carries the specialty contract doc rows', async () => {
    const session = eveningSession(await createRun({ seed: 'specialty-docs' }));
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.code).toBe('OK');
    const expectedRows = SPECIALTY_PROGRAMME_TERMS.flatMap((terms) =>
      terms.documents.map((document) => ({
        crop: terms.programmeId,
        document,
        required: true,
      })),
    );
    expect(
      (offers.data as Record<string, unknown>)['specialtyContractDocs'],
    ).toEqual(expectedRows);
    expect(expectedRows.length).toBeGreaterThan(0);
    expect(expectedRows.some((row) => row.crop === 'florist_recurring')).toBe(
      true,
    );
    expect(
      expectedRows.every((row) => row.required && row.document.length > 0),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#input COD and ETA revision]]
describe('input COD and ETA revision', () => {
  test('COD-required suppliers return COD_REQUIRED instead of INSUFFICIENT_FUNDS', async () => {
    const base = eveningSession(await createRun({ seed: 'input-cod' }));
    const broke = (rating: string) => {
      const state = base.run.state;
      // Cash must ride the ledger; a bare finance override fails the
      // cash/ledger invariant before the supplier gate runs.
      const ledger = postLedgerEntry(state.ledger, state.clock, 'test broke', [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: state.finance.cashCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: state.finance.cashCents,
        },
      ]);
      return {
        ...state,
        ledger,
        finance: { ...state.finance, cashCents: 0 },
        programsState: { applications: [`credit_rating:${rating}`], funds: {} },
      };
    };
    // feed_mill requires cash on delivery below rating C; a C-rated farm
    // with no cash cover gets COD_REQUIRED.
    const codSession = createSession({
      ...base.run,
      state: broke('C'),
    });
    const cod = await invokeTool(codSession, 'order_input', {
      product: 'cattle-grain',
      quantity: 100,
      supplier: 'feed_mill',
    });
    expect(cod.code).toBe('COD_REQUIRED');
    expect((cod.data as Record<string, unknown>)['codRequired']).toBe(true);
    // A B-rated farm against the same supplier keeps the plain funds code.
    const plainSession = createSession({
      ...base.run,
      state: broke('B'),
    });
    const plain = await invokeTool(plainSession, 'order_input', {
      product: 'cattle-grain',
      quantity: 100,
      supplier: 'feed_mill',
    });
    expect(plain.code).toBe('INSUFFICIENT_CASH');
  });

  test('shock-rationed orders carry an ETA-revision notice', async () => {
    const base = eveningSession(await createRun({ seed: 'input-eta-notice' }));
    const shocked = createSession({
      ...base.run,
      state: {
        ...base.run.state,
        finance: { ...base.run.state.finance, cashCents: 10_000_000 },
        supplyShocks: {
          records: [
            {
              id: 'SHOCK-1',
              shockId: 'fertilizer_crunch',
              category: 'fertilizer',
              status: 'active',
              startedYearIndex: 0,
              startedDay: 1,
              expiresYearIndex: 1,
              expiresDay: 1,
              severity: 0.8,
              rationingPct: 50,
            },
          ],
        },
      },
    });
    const noticesBefore = shocked.run.state.notices.length;
    const ordered = await invokeTool(shocked, 'order_input', {
      product: 'fertilizer-n',
      quantity: 100,
    });
    expect(ordered.code).toBe('PARTIAL_FILL');
    expect((ordered.data as Record<string, unknown>)['rationingPct']).toBe(50);
    expect(shocked.run.state.notices.length).toBeGreaterThan(noticesBefore);
    expect(
      shocked.run.state.notices.some(
        (notice) => notice.code === 'INPUT_ETA_REVISED',
      ),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SPECIALTY_PROGRAMME_TERMS).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(plantingBlocked).not.toBeAny();
