/** CRP-ready strip 35 entity-readiness implementation regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { crpPaymentDay } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { refinedRotationQualityFactor } from '../../../src/farmbench/engine/crop-quality.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { leaseRentNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { crpRentalNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { parcelSaleEstimate } from '../../../src/farmbench/engine/land-sale.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  landBasisKey,
  taxBasisKey,
} from '../../../src/farmbench/engine/tax.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function atDay(state: FarmState, day: number, yearIndex = 0): FarmState {
  return {
    ...state,
    clock: clockAtTick((yearIndex * 365 + day - 1) * 4),
  };
}

function withCoverReport(state: FarmState, acres = 40): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        `acreage_report:${state.clock.yearIndex}:cover_mix:${acres}:1`,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function nightContext(state: FarmState) {
  return {
    clock: state.clock,
    seed: 'crp-ready-strip-35-impl',
    inspectionProbability: 0,
  };
}

async function invoke(
  state: FarmState,
  name: string,
  args: Record<string, unknown>,
) {
  const run = await createRun({ seed: 'crp-ready-strip-35-impl' });
  const session = createSession({ ...run, state });
  const result = await invokeTool(session, name, args);
  return { ...result, state: session.run.state };
}

function enrolledOwnedState(day: number): FarmState {
  const starting = base();
  return {
    ...starting,
    clock: clockAtTick((day - 1) * 4),
    programsState: {
      applications: ['crp:crp_ready_strip_35'],
      funds: {},
    },
    land: {
      parcels: [
        ...starting.land.parcels,
        {
          parcelId: 'crp_ready_strip_35',
          acres: 35,
          soilClass: 'C',
          tenure: 'owned' as const,
          annualRentCents: null,
          marketValueCents: 6_300_000,
        },
      ],
    },
    fields: [
      ...starting.fields,
      {
        ...starting.fields[0]!,
        id: 'F-CRP',
        parcelId: 'crp_ready_strip_35',
        acres: 35,
        parcelFeatures: ['program_eligible'],
        cropStand: undefined,
      },
    ],
  };
}

describe('CRP-03 post-payment breach reconciliation', () => {
  test('a planting after the rental sweep claws the rental back once and unenrolls', () => {
    const state = enrolledOwnedState(crpPaymentDay());
    const paid = crpRentalNight(state, nightContext(state));
    expect(paid.finance.cashCents).toBeGreaterThan(state.finance.cashCents);
    // Plant a cash crop after the sweep: the violation is persisted.
    const later = recordViolation(atDay(paid, 300), {
      kind: 'crp_planting',
      fieldId: 'F-CRP',
    });
    const reconciled = crpRentalNight(later, nightContext(later));
    expect(reconciled.programsState?.applications).not.toContain(
      'crp:crp_ready_strip_35',
    );
    expect(
      reconciled.notices.some((notice) => notice.code === 'CRP_BREACH'),
    ).toBe(true);
    expect(reconciled.finance.cashCents).toBeLessThan(later.finance.cashCents);
    const replay = crpRentalNight(reconciled, nightContext(reconciled));
    expect(replay.finance.cashCents).toBe(reconciled.finance.cashCents);
    expect(replay.ledger.postings.length).toBe(
      reconciled.ledger.postings.length,
    );
  });

  test('an unplanted enrolled parcel keeps its rental and stays enrolled', () => {
    const state = enrolledOwnedState(crpPaymentDay());
    const paid = crpRentalNight(state, nightContext(state));
    expect(paid.programsState?.applications).toContain(
      'crp:crp_ready_strip_35',
    );
    const later = atDay(paid, 300);
    const next = crpRentalNight(later, nightContext(later));
    expect(next.programsState?.applications).toContain(
      'crp:crp_ready_strip_35',
    );
    expect(next.finance.cashCents).toBe(later.finance.cashCents);
  });
});

describe('CRP-04 late lease backfills every missed installment', () => {
  test('a lease created on day 216 posts both installments and replays zero', async () => {
    const starting = base();
    const lease = {
      ...starting.leases!.agreements[0]!,
      leaseId: 'LEASE-LATE',
      parcelId: 'crp_ready_strip_35',
      acres: 35,
      installments: [82652, 82653] as const,
      annualRentCents: 165305,
      termStartYearIndex: 0,
      createdDay: 216,
    };
    const state: FarmState = {
      ...starting,
      clock: clockAtTick((216 - 1) * 4),
      leases: { agreements: [lease] },
      land: {
        parcels: [
          ...starting.land.parcels,
          {
            parcelId: 'crp_ready_strip_35',
            acres: 35,
            soilClass: 'C',
            tenure: 'leased' as const,
            annualRentCents: 165305,
          },
        ],
      },
    };
    const before = accountBalanceCents(state.ledger, 'rent');
    const next = leaseRentNight(state, nightContext(state));
    expect(accountBalanceCents(next.ledger, 'rent') - before).toBe(165305);
    const replay = leaseRentNight(next, nightContext(next));
    expect(accountBalanceCents(replay.ledger, 'rent')).toBe(
      accountBalanceCents(next.ledger, 'rent'),
    );
  });
});

describe('CRP-01 CRP enrollment effects are consumed by lease rent', () => {
  test('an enrolled leased CRP parcel owes no cash rent', async () => {
    const state = atDay(withCoverReport(base(), 35), 1);
    const leased = await invoke(state, 'create_lease', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(leased.code).toBe('OK');
    const leaseId = (leased.data as { leaseId?: string }).leaseId;
    const enrolled = await invoke(leased.state, 'enroll_crp', {
      parcelId: 'crp_ready_strip_35',
      ...(leaseId === undefined ? {} : { leaseId }),
    });
    expect(enrolled.code).toBe('OK');
    const rentBefore = accountBalanceCents(enrolled.state.ledger, 'rent');
    const next = leaseRentNight(enrolled.state, nightContext(enrolled.state));
    const debit = accountBalanceCents(next.ledger, 'rent') - rentBefore;
    // Only the opening home_place_40 lease is charged; the CRP-restricted
    // crp_ready_strip_35 lease carries no cash-rent obligation.
    const openingLeaseInstallment =
      enrolled.state.leases?.agreements.find(
        (agreement) =>
          (agreement.parcelId ?? agreement.leaseId) === 'home_place_40',
      )?.installments[0] ?? 0;
    expect(debit).toBe(openingLeaseInstallment);
  });
});

describe('CRP-06 field status and alerts disclose conservation use', () => {
  test('an eligible unenrolled parcel publishes enroll_crp and the deadline', async () => {
    const state = base();
    const status = await invoke(state, 'get_field_status', {});
    const fields = (
      status.data as {
        fields: readonly {
          fieldId: string;
          conservationUse?: Record<string, unknown>;
        }[];
      }
    ).fields;
    const row = fields.find((entry) => entry.fieldId === 'F-001');
    expect(row?.conservationUse?.['eligible']).toBe(true);
    expect(row?.conservationUse?.['enrolled']).toBe(false);
    expect(row?.conservationUse?.['nextEnablingTool']).toBe('enroll_crp');
    expect(row?.conservationUse?.['acreageReportDeadlineDay']).toBe(137);
    const deadlines = namedDeadlines(
      state,
      state.clock.yearIndex,
      state.clock.day,
    );
    expect(
      deadlines.some(
        (deadline) =>
          deadline.kind === 'crp_enrollment' &&
          deadline.enablingTool === 'enroll_crp',
      ),
    ).toBe(true);
  });

  test('after enrollment the field status shows CRP cover and the October day', async () => {
    const state = atDay(withCoverReport(base()), 20);
    const enrolled = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(enrolled.code).toBe('OK');
    const status = await invoke(enrolled.state, 'get_field_status', {});
    const fields = (
      status.data as {
        fields: readonly {
          fieldId: string;
          conservationUse?: Record<string, unknown>;
        }[];
      }
    ).fields;
    const row = fields.find((entry) => entry.fieldId === 'F-001');
    expect(row?.conservationUse?.['enrolled']).toBe(true);
    expect(row?.conservationUse?.['paymentDay']).toBe(crpPaymentDay());
  });

  test('a non-eligible parcel gets no CRP opportunity', () => {
    const starting = base();
    const state: FarmState = {
      ...starting,
      land: {
        parcels: [
          ...starting.land.parcels,
          {
            parcelId: 'river_bottom_80',
            acres: 80,
            soilClass: 'A',
            tenure: 'owned' as const,
            annualRentCents: null,
            marketValueCents: 1_000_000,
          },
        ],
      },
      fields: [
        ...starting.fields,
        {
          ...starting.fields[0]!,
          id: 'F-RIVER',
          parcelId: 'river_bottom_80',
          parcelFeatures: ['flood_risk'],
        },
      ],
    };
    const deadlines = namedDeadlines(
      state,
      state.clock.yearIndex,
      state.clock.day,
    );
    expect(
      deadlines.some((deadline) => deadline.kind === 'crp_enrollment'),
    ).toBe(true); // home_place_40 is eligible
    expect(
      deadlines.some((deadline) => deadline.id.includes('river_bottom_80')),
    ).toBe(false);
  });
});

describe('CRP-07 auction purchases record their real purchase basis', () => {
  test('a won sale lot records the bid plus closing as the tax basis', async () => {
    const run = await createRun({ seed: 'crp-basis-auction' });
    const session = createSession({
      ...run,
      state: { ...run.state, clock: clockAtTick((125 - 1) * 4) },
    });
    const lots = await invokeTool(session, 'get_land_auctions', {});
    const strip = (
      lots.data as {
        landAuctions: {
          lots: readonly { id: string; bookCents?: number }[];
        };
      }
    ).landAuctions.lots.find((lot) => lot.id === 'auction_crp_ready_sale');
    expect(strip).toBeDefined();
    const bid = strip?.bookCents ?? 6_426_000;
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: bid,
    });
    expect(result.code).toBe('OK');
    const funds = session.run.state.programsState?.funds ?? {};
    const recorded = funds[taxBasisKey(landBasisKey('crp_ready_strip_35'))];
    const total = (result.data as { totalCents: number }).totalCents;
    expect(recorded).toBe(total);
    const parcel = session.run.state.land.parcels.find(
      (entry) => entry.parcelId === 'crp_ready_strip_35',
    );
    if (parcel === undefined) throw new Error('missing parcel');
    expect(parcelSaleEstimate(session.run.state, parcel).basisCents).toBe(
      total,
    );
  });
});

describe('CRP-09 acquired fields persist parcelFeatures', () => {
  test('buy_land carries program_eligible onto the field', async () => {
    const state = base();
    const bought = await invoke(state, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(bought.code).toBe('OK');
    const field = bought.state.fields.find(
      (candidate) => candidate.parcelId === 'crp_ready_strip_35',
    );
    expect(field?.parcelFeatures).toContain('program_eligible');
  });
});

describe('L-06 invariant hub reconciles mortgage and features', () => {
  test('tampering with the parcel mortgage fails the land invariant', async () => {
    const state = base();
    const bought = await invoke(state, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
      financed: true,
      amountCents: 2_000_000,
    });
    expect(bought.code).toBe('OK');
    expect(() =>
      assertStateInvariants(bought.state, {
        parcelFeatures: parcelFeaturesMap(),
      }),
    ).not.toThrow();
    const tampered: FarmState = {
      ...bought.state,
      land: {
        parcels: bought.state.land.parcels.map((parcel) =>
          parcel.parcelId === 'crp_ready_strip_35'
            ? { ...parcel, mortgageBalanceCents: 1 }
            : parcel,
        ),
      },
    };
    expect(() =>
      assertStateInvariants(tampered, { parcelFeatures: parcelFeaturesMap() }),
    ).toThrow(/mortgage balance/);
  });

  test('a program-eligible field missing its feature fails the invariant', async () => {
    const state = base();
    const bought = await invoke(state, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
    });
    const tampered: FarmState = {
      ...bought.state,
      fields: bought.state.fields.map((field) =>
        field.parcelId === 'crp_ready_strip_35'
          ? { ...field, parcelFeatures: undefined }
          : field,
      ),
    };
    expect(() =>
      assertStateInvariants(tampered, { parcelFeatures: parcelFeaturesMap() }),
    ).toThrow(/program_eligible/);
  });
});

function parcelFeaturesMap(): Record<string, readonly string[]> {
  return Object.fromEntries(
    catalog.parcels.parcels.map((parcel) => [parcel.id, parcel.features]),
  );
}

describe('CRP-08 zoned rotation keeps the legume quality credit', () => {
  test('a zone with a cover_mix predecessor gets the +2% successor credit', () => {
    const withCover = refinedRotationQualityFactor(
      [
        { cropId: 'corn', yearIndex: 0 },
        { cropId: 'cover_mix', yearIndex: 1 },
      ],
      'corn',
    );
    const afterBarley = refinedRotationQualityFactor(
      [
        { cropId: 'corn', yearIndex: 0 },
        { cropId: 'barley', yearIndex: 1 },
      ],
      'corn',
    );
    expect(withCover).toBeGreaterThan(afterBarley);
  });
});
