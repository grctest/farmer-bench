/** Regressions for the agent-readiness v6 reputation-as-collateral findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  BUYER_TRUST_REBUILD_FEE_CENTS,
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
  regulatorComplianceFactor,
} from '../../src/farmbench/engine/buyer-standing.ts';
import {
  auditComplianceFilings,
  complianceAuditedKey,
} from '../../src/farmbench/engine/compliance.ts';
import { consultationFeeCents } from '../../src/farmbench/engine/consultation.ts';
import {
  contractorFeeMultiplier,
  contractorPriceRateCents,
  contractorWeekQuote,
} from '../../src/farmbench/engine/contractor-capacity.ts';
import { spotQuoteForLot } from '../../src/farmbench/engine/markets.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
  getReputationScore,
  MAX_REPUTATION_EVENTS,
  recordDefaultReputation,
  recordSaleReputation,
  REGULATOR_CLEAN_YEAR_CREDIT,
  regulatorStandingView,
} from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import { assertStandingReloadRoundTrip } from '../../src/farmbench/engine/state/invariants-standing-reload.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { loadScenario } from '../../src/farmbench/runner/scenario-library.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-reputation-as-collateral-farmer]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
  seed = 'v6-reputation',
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withCornLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-V6-REP-CORN',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 460_000,
        moisturePct: 15,
        grade: 'US No. 1',
      } as FarmState['inventory'][number],
    ],
  };
}

function setScore(
  state: FarmState,
  counterpartyId: string,
  score: number,
): FarmState {
  const record = getCounterpartyReputation(state, counterpartyId);
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [counterpartyId]: { ...record, score },
      },
    },
  };
}

describe('REP-01 standing prices agronomist and contractor fees', () => {
  test('agronomist fee falls with standing and vet/nutritionist stay unchanged', () => {
    const neutral = base();
    const trusted = setScore(
      setScore(
        setScore(neutral, COUNTERPARTY.agronomist, 100),
        COUNTERPARTY.vet,
        100,
      ),
      COUNTERPARTY.nutritionist,
      100,
    );
    expect(consultationFeeCents(neutral, 'agronomist')).toBe(15_000);
    expect(consultationFeeCents(trusted, 'agronomist')).toBe(14_250);
    expect(consultationFeeCents(trusted, 'vet')).toBe(23_750);
    expect(consultationFeeCents(trusted, 'nutritionist')).toBe(11_400);
  });

  test('contractor fee multiplier lowers published and charged rate at standing 100', () => {
    expect(contractorFeeMultiplier(50)).toBeCloseTo(1, 5);
    expect(contractorFeeMultiplier(100)).toBeCloseTo(0.95, 5);
    const quote = contractorWeekQuote('v6-rep-contractor', 'drill', 0);
    const neutral = contractorPriceRateCents(quote, { contractorScore: 50 });
    const trusted = contractorPriceRateCents(quote, { contractorScore: 100 });
    expect(trusted).toBeLessThan(neutral);
    expect(trusted).toBe(
      Math.ceil((neutral * contractorFeeMultiplier(100)) / 10) * 10,
    );
    const neutralState = base();
    const trustedState = setScore(neutralState, COUNTERPARTY.contractor, 100);
    const neutralQuote = dataOf(
      invoke('get_contractor_rate', neutralState, {
        service: 'drill',
        weekIndex: 0,
      }),
    );
    const trustedQuote = dataOf(
      invoke('get_contractor_rate', trustedState, {
        service: 'drill',
        weekIndex: 0,
      }),
    );
    expect(trustedQuote['rateCents'] as number).toBeLessThan(
      neutralQuote['rateCents'] as number,
    );
  });

  test('status specialist fees match the ledger fee at standing', () => {
    const trusted = setScore(base(), COUNTERPARTY.agronomist, 100);
    const status = dataOf(
      invoke('manage_consultation', trusted, { action: 'status' }),
    );
    const specialists = status['specialists'] as {
      id: string;
      feeCents: number;
    }[];
    const agronomist = specialists.find((row) => row.id === 'agronomist');
    expect(agronomist?.feeCents).toBe(14_250);
  });
});

describe('REP-02 score-band blacklist is visible and recoverable', () => {
  function bandBlacklisted(): FarmState {
    return adjustReputation(
      base(),
      COUNTERPARTY.processor,
      -40,
      'welfare violation',
    );
  }

  test('a band-blacklisted buyer is blocked with a real remediation tool', () => {
    const state = bandBlacklisted();
    expect(getReputationScore(state, COUNTERPARTY.processor)).toBe(10);
    const block = buyerStandingBlock(state, COUNTERPARTY.processor);
    expect(block).toEqual({
      code: 'BUYER_SUSPENDED',
      enablingTool: 'rebuild_buyer_trust',
    });
  });

  test('get_market_standing publishes cause, band and next enabling tool', () => {
    const standing = dataOf(
      invoke('get_market_standing', bandBlacklisted(), {}),
    );
    const buyers = standing['buyers'] as Record<
      string,
      {
        band: string;
        blacklisted: boolean;
        blacklistCause: string | null;
        nextEnablingTool: string | null;
      }
    >;
    const row = buyers[COUNTERPARTY.processor];
    expect(row).toBeDefined();
    expect(row?.blacklisted).toBe(true);
    expect(row?.band).toBe('blacklisted');
    expect(row?.blacklistCause).toBe('band');
    expect(row?.nextEnablingTool).toBe('rebuild_buyer_trust');
  });

  test('rebuild_buyer_trust lifts the score above the band and charge a fee', () => {
    const state = bandBlacklisted();
    const cashBefore = state.finance.cashCents;
    const result = invoke('rebuild_buyer_trust', state, {
      buyer: COUNTERPARTY.processor,
      score: 100,
    });
    expect(result.code).toBe('OK');
    const resultData = dataOf(result);
    expect(resultData['feeCents']).toBe(BUYER_TRUST_REBUILD_FEE_CENTS);
    expect(result.state.finance.cashCents).toBe(
      cashBefore - BUYER_TRUST_REBUILD_FEE_CENTS,
    );
    const after = getBuyerStanding(result.state, COUNTERPARTY.processor);
    expect(after.blacklisted).toBe(false);
    expect(after.score).toBe(20);
    expect(buyerStandingBlock(result.state, COUNTERPARTY.processor)).toBeNull();
  });

  test('negative: un-blacklisted buyer cannot appeal or rebuild', () => {
    const state = base();
    expect(
      invoke('appeal_contract_default', state, { buyer: 'elevator' }).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      invoke('rebuild_buyer_trust', state, { buyer: 'elevator' }).code,
    ).toBe('VALIDATION_ERROR');
    const low = bandBlacklisted();
    expect(
      invoke('appeal_contract_default', low, {
        buyer: COUNTERPARTY.processor,
        evidence: 'free text',
      }).code,
    ).toBe('APPEAL_DENIED');
  });

  test('band blacklist emits an alert naming the recovery tool', () => {
    const observation = buildObservation(bandBlacklisted(), { navCents: 0 });
    const alert = observation.alerts.find(
      (entry) =>
        entry.id === `contract:band_blacklist:${COUNTERPARTY.processor}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('rebuild_buyer_trust');
  });
});

describe('REP-03 sale splitting does not farm sale reputation', () => {
  test('18 partial settlements equal one large settlement', () => {
    const baseState = base();
    const before = getReputationScore(baseState, COUNTERPARTY.elevator);
    const oneShot = recordBuyerSale(baseState, COUNTERPARTY.elevator, 900_000);
    let split = baseState;
    for (let index = 0; index < 18; index += 1) {
      split = recordBuyerSale(split, COUNTERPARTY.elevator, 50_000);
    }
    expect(getReputationScore(oneShot, COUNTERPARTY.elevator)).toBe(before + 2);
    expect(getReputationScore(split, COUNTERPARTY.elevator)).toBe(before + 2);
  });

  test('a first 50,000c sale still awards the documented +2', () => {
    const state = recordBuyerSale(base(), COUNTERPARTY.elevator, 50_000);
    expect(getReputationScore(state, COUNTERPARTY.elevator)).toBe(52);
  });

  test('negative: fractional sales and zero revenue award nothing', () => {
    const state = recordBuyerSale(base(), COUNTERPARTY.elevator, 500);
    expect(getReputationScore(state, COUNTERPARTY.elevator)).toBe(50);
    const zero = recordSaleReputation(base(), COUNTERPARTY.elevator, 0);
    expect(getReputationScore(zero, COUNTERPARTY.elevator)).toBe(50);
  });
});

describe('REP-04 regulator standing has a positive writer and right remedy', () => {
  test('open violation names the notice read, clean view names the compliance read', () => {
    const state = base();
    const withViolation: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: 1,
          violations: [
            {
              id: 'V-1',
              kind: 'spray_label',
              yearIndex: 0,
              day: 1,
              inspected: false,
            },
          ],
        },
      },
    };
    expect(regulatorStandingView(withViolation).nextEnablingTool).toBe(
      'awaiting_night_inspection',
    );
    expect(regulatorStandingView(state).nextEnablingTool).toBe(
      'get_nmp_status',
    );
  });

  test('a clean audited compliance year lifts regulator standing by the published credit', () => {
    const state = base();
    const clock = { ...state.clock, day: 335, phase: 'night' as const };
    const withSnapshot: FarmState = {
      ...state,
      clock,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: 1,
          ...(state.extendedSystems?.compliance ?? {}),
          annualNitrogenApplicationRecords: [
            {
              id: 'N-APPLICATIONS-0-1',
              cropYearIndex: 0,
              revision: 1,
              filedAt: { ...state.clock },
              applications: [],
              annualRecordDeadlineEnforcement: 'unconfigured',
            },
          ],
        },
      },
    };
    const before = getReputationScore(withSnapshot, COUNTERPARTY.regulator);
    const clean = auditComplianceFilings(withSnapshot, clock);
    expect(getReputationScore(clean, COUNTERPARTY.regulator)).toBe(
      before + REGULATOR_CLEAN_YEAR_CREDIT,
    );
    expect(clean.programsState?.applications).toContain(
      complianceAuditedKey(0),
    );
    expect(regulatorComplianceFactor(base())).toBeCloseTo(1, 10);
  });

  test('negative: a violation year does not grant the clean-year bonus', () => {
    const state = base();
    const clock = { ...state.clock, day: 335, phase: 'night' as const };
    const withSnapshot: FarmState = {
      ...state,
      clock,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: 1,
          violations: [
            {
              id: 'V-1',
              kind: 'spray_label',
              yearIndex: 0,
              day: 1,
              inspected: true,
            },
          ],
          annualNitrogenApplicationRecords: [
            {
              id: 'N-APPLICATIONS-0-1',
              cropYearIndex: 0,
              revision: 1,
              filedAt: { ...state.clock },
              applications: [],
              annualRecordDeadlineEnforcement: 'unconfigured',
            },
          ],
        },
      },
    };
    const before = getReputationScore(withSnapshot, COUNTERPARTY.regulator);
    const clean = auditComplianceFilings(withSnapshot, clock);
    expect(getReputationScore(clean, COUNTERPARTY.regulator)).toBe(before);
  });
});

describe('REP-05 standing keeps a bounded per-event history with ids', () => {
  test('two sales produce two distinct event ids and deltas', () => {
    let state = recordBuyerSale(base(), COUNTERPARTY.elevator, 50_000);
    state = recordBuyerSale(state, COUNTERPARTY.elevator, 50_000);
    const record = getCounterpartyReputation(state, COUNTERPARTY.elevator);
    expect(record.events?.length).toBe(2);
    const ids = new Set(record.events?.map((event) => event.id));
    expect(ids.size).toBe(2);
    expect(record.events?.map((event) => event.delta).sort()).toEqual([0, 2]);
  });

  test('negative: replaying the same settlement key does not duplicate the event', () => {
    let state = recordBuyerSale(
      base(),
      COUNTERPARTY.elevator,
      100_000,
      'ticket-replay-1',
    );
    state = recordBuyerSale(
      state,
      COUNTERPARTY.elevator,
      100_000,
      'ticket-replay-1',
    );
    const record = getCounterpartyReputation(state, COUNTERPARTY.elevator);
    expect(
      record.events?.filter((event) => event.id === 'ticket-replay-1'),
    ).toHaveLength(1);
  });

  test('history is bounded to 50 newest events and survives reload', () => {
    let state = base();
    for (let index = 0; index < MAX_REPUTATION_EVENTS + 5; index += 1) {
      state = adjustReputation(state, COUNTERPARTY.vet, 0, `note-${index}`);
    }
    const record = getCounterpartyReputation(state, COUNTERPARTY.vet);
    expect(record.events?.length).toBe(MAX_REPUTATION_EVENTS);
    expect(record.events?.[0]?.reason).toBe(
      `note-${MAX_REPUTATION_EVENTS + 4}`,
    );
    expect(() => assertStateInvariants(state)).not.toThrow();
    expect(() => assertStandingReloadRoundTrip(state)).not.toThrow();
  });
});

describe('REP-06 second season starts from persisted standing', () => {
  test('a reputation seed carries previous standing into a new opening', () => {
    const prior = recordDefaultReputation(
      setScore(base(), COUNTERPARTY.elevator, 70),
      COUNTERPARTY.elevator,
      50_000,
    );
    const carried = buildStartingState(catalog, {
      reputationSeed: prior.reputation,
    });
    expect(getReputationScore(carried, COUNTERPARTY.elevator)).toBe(
      getReputationScore(prior, COUNTERPARTY.elevator),
    );
    expect(getReputationScore(carried, COUNTERPARTY.elevator)).toBeLessThan(50);
    expect(getReputationScore(base(), COUNTERPARTY.elevator)).toBe(50);
  });

  test('a published two-season scenario exists and keeps the default into year two', () => {
    const scenario = loadScenario('farm-career-2y');
    expect(scenario.days).toBe(730);
    const defaulted = recordDefaultReputation(
      base(),
      COUNTERPARTY.elevator,
      50_000,
    );
    const yearTwo: FarmState = {
      ...defaulted,
      clock: { ...defaulted.clock, yearIndex: 1, day: 35 },
    };
    expect(getReputationScore(yearTwo, COUNTERPARTY.elevator)).toBe(25);
    expect(getBuyerStanding(yearTwo, COUNTERPARTY.elevator).score).toBe(25);
  });
});

describe('REP-07 spot quote uses blended buyer standing', () => {
  function withDeliveryStanding(state: FarmState, value: number): FarmState {
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          contracts: 0,
          defaults: 0,
          blacklistedBuyers: [],
          counterpartyStanding: { [COUNTERPARTY.elevator]: value },
        },
      },
    };
  }

  test('delivery standing blends into the spot quote like settle_elevator', () => {
    const rep70 = setScore(withCornLot(base()), COUNTERPARTY.elevator, 70);
    const blended = withDeliveryStanding(rep70, 20);
    const equivalent = setScore(withCornLot(base()), COUNTERPARTY.elevator, 45);
    expect(getBuyerStanding(blended, COUNTERPARTY.elevator).score).toBe(45);
    expect(
      spotQuoteForLot(blended, 'L-V6-REP-CORN', COUNTERPARTY.elevator)
        .priceCentsPerUnit,
    ).toBe(
      spotQuoteForLot(equivalent, 'L-V6-REP-CORN', COUNTERPARTY.elevator)
        .priceCentsPerUnit,
    );
  });

  test('negative: neutral delivery standing does not move the raw quote', () => {
    const state = withCornLot(base());
    const deliveryNeutral = withDeliveryStanding(state, 50);
    expect(
      spotQuoteForLot(deliveryNeutral, 'L-V6-REP-CORN', COUNTERPARTY.elevator)
        .priceCentsPerUnit,
    ).toBe(
      spotQuoteForLot(state, 'L-V6-REP-CORN', COUNTERPARTY.elevator)
        .priceCentsPerUnit,
    );
    expect(regulatorComplianceFactor(state)).toBeCloseTo(1, 10);
  });
});
