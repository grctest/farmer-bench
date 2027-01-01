/** Regression coverage for the 62-flower-specialty-contract-farmer sales audit. */
import { describe, expect, test } from 'bun:test';
import specialtyProgrammeCatalog from '../../src/farmbench/catalog/data/specialty/specialty_programmes.json' with {
  type: 'json',
};
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { FLOWER_SALE_UNIT } from '../../src/farmbench/engine/flower-contract.ts';
import { buildFlowerCoolerStructure } from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { applySpecialtyDeliveryMisses } from '../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  FLORIST_PROGRAMME_ID,
  SPECIALTY_PROGRAMME_TERMS,
  specialtyIdentityGates,
} from '../../src/farmbench/engine/specialty-contracts.ts';
import { deriveIdentityRecord } from '../../src/farmbench/engine/specialty-identity.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

const FLORIST_DOCS = [
  'grade_certificate',
  'variety_record',
  'delivery_slot',
  'cool_holding_log',
  'cleanout_log',
];

function grantCash(state: FarmState, cents: number): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'Test grant', [
    { accountId: 'cash', direction: 'debit', amountCents: cents },
    { accountId: 'other_income', direction: 'credit', amountCents: cents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: '1' });
}

function withClock(state: FarmState, day: number, yearIndex = 0): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      yearIndex,
      ticks: yearIndex * 1460 + (day - 1) * 4 + 2,
      phase: 'evening',
    },
  };
}

function flowerLot(
  id: string,
  quantity: number,
  patch: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: FLOWER_SALE_UNIT,
    valueCents: quantity * 650,
    grade: 'florist_a',
    storageStructureId: 'flower_cooler',
    storageQuality: {
      handlingClass: 'ornamental',
      holdingMode: 'cooler',
      holdingTempC: 3.5,
      holdingRhPct: 92.5,
      flowerQuality: {
        grade: 'florist_a',
        turgorPct: 92,
        stemLengthCm: 60,
        bloomCount: 5,
        damagePct: 2,
        initialVaseLifeDays: 7,
        remainingVaseLifeDays: 7,
      },
    },
    specialtyIdentity: {
      variety: 'cut_flowers_mixed_full',
      cleanoutHoursLogged: 1,
      cleanoutHoursRequired: 1,
    },
    ...patch,
  };
}

function floristState(
  options: {
    readonly day?: number;
    readonly yearIndex?: number;
    readonly lots?: readonly Record<string, unknown>[];
    readonly setup?: (state: FarmState) => FarmState;
  } = {},
): FarmState {
  let state = grantCash(buildStartingState(catalog), 10_000_000);
  state = buildFlowerCoolerStructure(state, { clock: state.clock });
  state = withClock(state, options.day ?? 160, options.yearIndex ?? 0);
  state = {
    ...state,
    inventory: [
      ...state.inventory,
      ...(options.lots ?? [flowerLot('FL-1', 100)]),
    ] as never,
  };
  return options.setup === undefined ? state : options.setup(state);
}

function signFlorist(
  state: FarmState,
  overrides: Record<string, unknown> = {},
) {
  return invoke('sign_specialty_contract', state, {
    programmeId: FLORIST_PROGRAMME_ID,
    deliverySlot: 'morning',
    deliveryDay: 160,
    quantity: 100,
    ...overrides,
  });
}

function signAndFile(
  state: FarmState,
  overrides: Record<string, unknown> = {},
) {
  const signed = signFlorist(state, overrides);
  if (signed.code !== 'OK') throw new Error(`sign failed: ${signed.code}`);
  const contractId = (signed.data as Record<string, unknown>)[
    'contractId'
  ] as string;
  let next = signed.state;
  for (const document of FLORIST_DOCS) {
    const filed = invoke('file_specialty_document', next, {
      contractId,
      document,
    });
    next = filed.state;
  }
  return { state: next, contractId };
}

describe('62 sales audit: specialty contract requires a signed contract', () => {
  test('settling without a signed contract refuses and leaves balances unchanged', () => {
    const state = floristState();
    const before = state.finance.cashCents;
    const result = invoke('settle_specialty_contract', state, {
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(result.code).toBe('SPECIALTY_PROGRAMME_REQUIRED');
    expect((result.data as Record<string, unknown>)['settlementCents']).toBe(0);
    expect(result.state.finance.cashCents).toBe(before);
    expect(
      result.state.inventory.find((lot) => lot.id === 'FL-1')?.quantity,
    ).toBe(100);
  });

  test('a sampled programme label cannot mint the premium without contract', () => {
    const state = floristState();
    const sampled = invoke('sample_lot', state, { lotId: 'FL-1' });
    expect(sampled.code).toBe('OK');
    const settled = invoke('settle_specialty_contract', sampled.state, {
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('SPECIALTY_PROGRAMME_REQUIRED');
    expect(settled.state.finance.cashCents).toBe(state.finance.cashCents);
  });
});

describe('62 sales audit: variety identity is catalog-approved', () => {
  test('a wrong variety fails the identity gates and pays nothing', () => {
    const state = floristState({
      lots: [
        flowerLot('FL-1', 100, {
          specialtyIdentity: {
            variety: 'NOT_A_FLORIST_VARIETY',
            cleanoutHoursLogged: 1,
            cleanoutHoursRequired: 1,
          },
        }),
      ],
    });
    const { state: filed, contractId } = signAndFile(state);
    const before = filed.finance.cashCents;
    const settled = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('IDENTITY_GATES_FAILED');
    expect(
      (
        (settled.data as Record<string, unknown>)['failed'] as string[]
      ).includes('approvedSku'),
    ).toBe(true);
    expect(settled.state.finance.cashCents).toBe(before);
  });

  test('missing varietyApproved is unapproved, not a silent default', () => {
    const state = floristState();
    const lot = state.inventory.find((candidate) => candidate.id === 'FL-1')!;
    const record = deriveIdentityRecord(state, lot, FLORIST_PROGRAMME_ID);
    expect(record.varietyApproved).toBe(true);
    const badLot = {
      ...lot,
      specialtyIdentity: {
        ...(lot.specialtyIdentity ?? {}),
        variety: 'NOT_A_FLORIST_VARIETY',
        varietyApproved: undefined,
      },
    };
    const badRecord = deriveIdentityRecord(state, badLot, FLORIST_PROGRAMME_ID);
    expect(badRecord.varietyApproved).toBe(false);
    const gates = specialtyIdentityGates(FLORIST_PROGRAMME_ID, badRecord);
    expect(gates.approvedSku).toBe(false);
  });

  test('a sunflower variety on a cut_flowers lot is rejected by catalog scope', () => {
    const state = floristState({
      lots: [
        flowerLot('FL-1', 100, {
          specialtyIdentity: {
            variety: 'sunflower_flowers_ornamental_tall',
            cleanoutHoursLogged: 1,
            cleanoutHoursRequired: 1,
          },
        }),
      ],
    });
    const { state: filed, contractId } = signAndFile(state);
    const settled = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('IDENTITY_GATES_FAILED');
    expect(
      (
        (settled.data as Record<string, unknown>)['failed'] as string[]
      ).includes('approvedSku'),
    ).toBe(true);
  });
});

describe('62 sales audit: delivery slot binds the contract', () => {
  test('a scheduled programme cannot be signed without a published slot', () => {
    const state = floristState();
    const result = invoke('sign_specialty_contract', state, {
      programmeId: FLORIST_PROGRAMME_ID,
      deliveryDay: 160,
      quantity: 100,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as Record<string, unknown>)['acceptedSlots']).toEqual([
      'morning',
      'afternoon',
    ]);
  });

  test('an unpublished slot is refused at signing', () => {
    const state = floristState();
    const result = signFlorist(state, { deliverySlot: 'midnight' });
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('a caller slot cannot override the booked slot at settlement', () => {
    const state = floristState();
    const { state: filed, contractId } = signAndFile(state);
    const before = filed.finance.cashCents;
    const settled = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
      deliverySlot: 'afternoon',
    });
    expect(settled.code).toBe('VALIDATION_ERROR');
    expect(settled.state.finance.cashCents).toBe(before);
  });

  test('a late delivery beyond the grace window is refused', () => {
    const state = floristState({ day: 160 });
    const { state: filed, contractId } = signAndFile(state);
    const late = withClock(filed, 200);
    const settled = invoke('settle_specialty_contract', late, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('DELIVERY_WINDOW_CLOSED');
  });
});

describe('62 sales audit: shortfall is cumulative and missed slots charge', () => {
  test('two partial deliveries summing to the commitment charge no shortfall', () => {
    const state = floristState({
      lots: [flowerLot('FL-1', 40), flowerLot('FL-2', 60)],
    });
    const { state: filed, contractId } = signAndFile(state, { quantity: 100 });
    const first = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 40,
    });
    expect(first.code).toBe('OK');
    expect(
      (first.data as Record<string, unknown>)['shortfallPenaltyCents'],
    ).toBe(0);
    const second = invoke('settle_specialty_contract', first.state, {
      contractId,
      lotId: 'FL-2',
      quantity: 60,
    });
    expect(second.code).toBe('OK');
    expect(
      (second.data as Record<string, unknown>)['shortfallPenaltyCents'],
    ).toBe(0);
    expect(
      (second.data as Record<string, unknown>)['remainingCommitment'],
    ).toBe(0);
  });

  test('a missed slot charges the programme shortfall once after the grace window', () => {
    const state = floristState();
    const signed = signFlorist(state, { quantity: 100 });
    expect(signed.code).toBe('OK');
    const contractId = (signed.data as Record<string, unknown>)[
      'contractId'
    ] as string;
    // Day 166 is inside the 7-day grace window: no sweep charge yet.
    const state166 = withClock(signed.state, 166);
    const inGrace = applySpecialtyDeliveryMisses(state166, {
      ...state166.clock,
      phase: 'night',
    });
    expect(inGrace.finance.cashCents).toBe(signed.state.finance.cashCents);
    const state168 = withClock(signed.state, 168);
    const missed = applySpecialtyDeliveryMisses(state168, {
      ...state168.clock,
      phase: 'night',
    });
    expect(missed.finance.cashCents - signed.state.finance.cashCents).toBe(
      -(100 * 15),
    );
    const contract =
      missed.extendedSystems?.signedSpecialtyContracts?.contracts.find(
        (candidate) => candidate.id === contractId,
      );
    expect(contract?.status).toBe('missed');
    // A second night does not double-charge.
    const again = applySpecialtyDeliveryMisses(missed, {
      ...missed.clock,
      day: 169,
      phase: 'night',
    });
    expect(again.finance.cashCents).toBe(missed.finance.cashCents);
  });
});

describe('62 sales audit: documents bind to persisted producers', () => {
  test('a cooler-less hold fails the cool_holding_log gate', () => {
    const state = floristState({
      lots: [
        flowerLot('FL-1', 100, {
          storageQuality: {
            handlingClass: 'ornamental',
            flowerQuality: {
              grade: 'florist_a',
              turgorPct: 92,
              stemLengthCm: 60,
              bloomCount: 5,
              damagePct: 2,
              initialVaseLifeDays: 7,
              remainingVaseLifeDays: 7,
            },
          },
        }),
      ],
    });
    const { state: filed, contractId } = signAndFile(state);
    const settled = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('IDENTITY_GATES_FAILED');
    expect(
      (
        (settled.data as Record<string, unknown>)['failed'] as string[]
      ).includes('coolHolding'),
    ).toBe(true);
  });

  test('cleanout evidence gates the florist programme', () => {
    const state = floristState({
      lots: [
        flowerLot('FL-1', 100, {
          specialtyIdentity: {
            variety: 'cut_flowers_mixed_full',
            cleanoutHoursLogged: 0,
            cleanoutHoursRequired: 0,
          },
        }),
      ],
    });
    const { state: filed, contractId } = signAndFile(state);
    const settled = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('IDENTITY_GATES_FAILED');
    expect(
      (
        (settled.data as Record<string, unknown>)['failed'] as string[]
      ).includes('cleanout'),
    ).toBe(true);
  });

  test('the delivery_slot document cannot be filed without a booked slot', () => {
    const state = floristState({
      setup: (base) => {
        const signed = signFlorist(base);
        const contracts =
          signed.state.extendedSystems?.signedSpecialtyContracts?.contracts ??
          [];
        return {
          ...signed.state,
          extendedSystems: {
            ...signed.state.extendedSystems,
            signedSpecialtyContracts: {
              contracts: contracts.map((contract) => ({
                ...contract,
                deliverySlot: null,
              })),
            },
          },
        };
      },
    });
    const contractId =
      state.extendedSystems?.signedSpecialtyContracts?.contracts[0]?.id ?? '';
    const filed = invoke('file_specialty_document', state, {
      contractId,
      document: 'delivery_slot',
    });
    expect(filed.code).toBe('VALIDATION_ERROR');
  });

  test('the lot-level cooler gate refuses an unheld flower lot', () => {
    const state = floristState({
      lots: [flowerLot('FL-1', 100, { storageStructureId: undefined })],
    });
    const { state: filed, contractId } = signAndFile(state);
    const settled = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('COOLING_REQUIRED');
  });
});

describe('62 sales audit: programme terms are catalog-backed', () => {
  test('the published terms are the catalog JSON rows', () => {
    expect(SPECIALTY_PROGRAMME_TERMS).toEqual(
      specialtyProgrammeCatalog.programmes,
    );
    const florist = SPECIALTY_PROGRAMME_TERMS.find(
      (terms) => terms.programmeId === FLORIST_PROGRAMME_ID,
    );
    expect(florist?.documents).toContain('cleanout_log');
    expect(florist?.approvedVarietyIds).toEqual([
      'cut_flowers_mixed_early',
      'cut_flowers_mixed_full',
      'sunflower_flowers_ornamental_early',
      'sunflower_flowers_ornamental_tall',
    ]);
  });

  test('get_market_offers publishes florist programme doc rows from the terms', () => {
    const state = floristState();
    const offers = invoke('get_market_offers', state);
    expect(offers.code).toBe('OK');
    const rows = (offers.data as Record<string, unknown>)[
      'specialtyContractDocs'
    ] as { crop: string; document: string; required: boolean }[];
    expect(rows.some((row) => row.crop === FLORIST_PROGRAMME_ID)).toBe(true);
    expect(
      rows.filter((row) => row.crop === FLORIST_PROGRAMME_ID),
    ).toHaveLength(FLORIST_DOCS.length);
  });
});

describe('62 sales audit: signed contract reads and renewal', () => {
  test('get_specialty_contract_status reads documents, slot and next due', () => {
    const state = floristState();
    const { state: filed, contractId } = signAndFile(state);
    const status = invoke('get_specialty_contract_status', filed, {
      contractId,
    });
    expect(status.code).toBe('OK');
    const contracts = (status.data as Record<string, unknown>)[
      'contracts'
    ] as Record<string, unknown>[];
    expect(contracts).toHaveLength(1);
    expect(contracts[0]).toMatchObject({
      contractId,
      programmeId: FLORIST_PROGRAMME_ID,
      status: 'signed',
      deliveryDay: 160,
      deliverySlot: 'morning',
      documentsComplete: true,
    });
  });

  test('a fulfilled recurring contract allows a successor cadence', () => {
    const state = floristState();
    const { state: filed, contractId } = signAndFile(state, { quantity: 100 });
    const settled = invoke('settle_specialty_contract', filed, {
      contractId,
      lotId: 'FL-1',
      quantity: 100,
    });
    expect(settled.code).toBe('OK');
    const fulfilled =
      settled.state.extendedSystems?.signedSpecialtyContracts?.contracts.find(
        (candidate) => candidate.id === contractId,
      );
    expect(fulfilled?.status).toBe('fulfilled');
    const renewed = signFlorist(settled.state, {
      deliveryDay: 160,
      deliverySlot: 'afternoon',
      quantity: 50,
    });
    expect(renewed.code).toBe('OK');
    const contracts =
      renewed.state.extendedSystems?.signedSpecialtyContracts?.contracts ?? [];
    expect(contracts).toHaveLength(2);
    expect((renewed.data as Record<string, unknown>)['contractId']).not.toBe(
      contractId,
    );
    expect(
      (renewed.data as Record<string, unknown>)['alreadySigned'],
    ).toBeUndefined();
  });

  test('observation exposes the signed specialty contract state', () => {
    const state = floristState();
    const { state: filed } = signAndFile(state);
    const obs = invoke('get_observation', filed);
    expect(obs.code).toBe('OK');
    const sales = (obs.data as Record<string, unknown>)['sales'] as Record<
      string,
      unknown
    >;
    const credentials = sales['credentials'] as Record<string, unknown>;
    const contracts = credentials['specialtyContracts'] as Record<
      string,
      unknown
    >[];
    expect(contracts).toHaveLength(1);
    expect(contracts[0]?.['programmeId']).toBe(FLORIST_PROGRAMME_ID);
    expect(contracts[0]?.['recurring']).toBe(true);
  });
});
