/** Acceptance regressions for certification premiums at every sale outlet. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATED_PROGRAMS,
  crpPaymentDay,
} from '../../src/farmbench/engine/calibrated-finance.ts';
import { crpRentalNight } from '../../src/farmbench/engine/finance/transfers-night.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const seed = 'final-finance-certification';

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/** State with a certified organic-transitional claim covering corn. */
function certifiedState(): FarmState {
  const base = buildStartingState(catalog);
  const fieldId = base.fields[0]?.id ?? 'F-001';
  return {
    ...base,
    inventory: [
      {
        id: 'LOT-CERT',
        productId: 'corn',
        unit: 'bu',
        quantity: 100,
        valueCents: 100_000,
        grade: 'US No. 1',
      },
    ],
    extendedSystems: {
      ...base.extendedSystems,
      certifications: {
        applications: [
          {
            id: 'CERT-TEST',
            certificationId: 'organic_transitional',
            status: 'certified',
            startedAt: base.clock,
            certifiedAt: base.clock,
            acres: 200,
            feeCents: 0,
            recordCount: 2,
            records: [
              {
                fieldId,
                day: 10,
                yearIndex: base.clock.yearIndex,
                kind: 'planting',
              },
              {
                fieldId,
                day: 20,
                yearIndex: base.clock.yearIndex,
                kind: 'harvest',
              },
            ],
          },
        ],
      },
    },
  } as FarmState;
}

/** Binds a programme identity and signed contract so specialty settle is reachable. */
function withEthanolProgramme(state: FarmState): FarmState {
  return {
    ...state,
    inventory: state.inventory.map((lot) =>
      lot.id === 'LOT-CERT' || lot.id === 'LOT-PLAIN'
        ? { ...lot, specialtyIdentity: { programmeId: 'ethanol_processor' } }
        : lot,
    ),
    extendedSystems: {
      ...state.extendedSystems,
      signedSpecialtyContracts: {
        contracts: [
          {
            id: 'SPEC-ETH-TEST',
            programmeId: 'ethanol_processor',
            status: 'signed' as const,
            signedYearIndex: state.clock.yearIndex,
            signedDay: state.clock.day,
            deliverySlot: null,
            priceBasis: null,
            deliveryDay: 1,
            deliveryYearIndex: state.clock.yearIndex,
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
  } as FarmState;
}

// @lat: [[tests/unit#Final certification and program settlement]]
describe('final certifications: premium reaches specialty settlement', () => {
  test('a covered certified lot earns the published premium at settlement', () => {
    const state = withEthanolProgramme(certifiedState());
    const result = findTool('settle_specialty_contract')!.invoke(
      state,
      { lotId: 'LOT-CERT', contractId: 'SPEC-ETH-TEST', quantity: 100 },
      { catalog, seed },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['certificationPremiumPct']).toBe(9);
    const payable = data['payableCents'] as number;
    const base = data['settlementCents'] as number;
    expect(payable).toBeGreaterThan(base);
    expect(payable).toBe(Math.round(base * 1.09));
  });

  test('an uncertified lot settles at the base price with no premium', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = withEthanolProgramme({
      ...base,
      inventory: [
        {
          id: 'LOT-PLAIN',
          productId: 'corn',
          unit: 'bu',
          quantity: 100,
          valueCents: 100_000,
          grade: 'US No. 1',
        },
      ],
    });
    const result = findTool('settle_specialty_contract')!.invoke(
      state,
      { lotId: 'LOT-PLAIN', contractId: 'SPEC-ETH-TEST', quantity: 100 },
      { catalog, seed },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['certificationPremiumPct']).toBeUndefined();
  });
});

describe('final programs: CRP eligibility, terms and settlement', () => {
  test('apply_grant discloses program-eligible parcels and the enrolling tool', () => {
    const result = findTool('apply_grant')!.invoke(
      buildStartingState(catalog),
      { programId: 'crp' },
      { catalog, seed },
    );
    expect(result.code).toBe('UNSUPPORTED');
    expect(dataOf(result)['enrollingTool']).toBe('enroll_crp');
    expect(Array.isArray(dataOf(result)['eligibleParcels'])).toBe(true);
  });

  test('CRP rental pays from the calibrated band once per year', () => {
    const base = buildStartingState(catalog);
    const parcel = base.land.parcels[0];
    if (parcel === undefined) throw new Error('missing parcel');
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: crpPaymentDay() },
      land: {
        ...base.land,
        parcels: base.land.parcels.map((candidate) =>
          candidate.parcelId === parcel.parcelId
            ? {
                ...candidate,
                tenure: 'owned' as const,
                acres: 10,
                marketValueCents: candidate.marketValueCents ?? 1_000_000,
              }
            : candidate,
        ),
      },
      programsState: {
        applications: [`crp:${parcel.parcelId}`],
        funds: {},
      },
    };
    const first = crpRentalNight(state, {
      clock: state.clock,
      seed,
      inspectionProbability: 0,
    });
    expect(first.finance.cashCents).toBeGreaterThan(state.finance.cashCents);
    const second = crpRentalNight(first, {
      clock: state.clock,
      seed,
      inspectionProbability: 0,
    });
    expect(second.finance.cashCents).toBe(first.finance.cashCents);
    expect(CALIBRATED_PROGRAMS.crp.minRentalCentsPerAcre).toBeLessThanOrEqual(
      CALIBRATED_PROGRAMS.crp.maxRentalCentsPerAcre,
    );
  });
});
