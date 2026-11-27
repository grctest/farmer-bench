/** Cross-file agent-readiness-v2 regression tests for wave 3 fixes. */
import { describe, expect, test } from 'bun:test';
import {
  EQUIPMENT_OPERATIONS,
  loadEquipmentCatalog,
} from '../../src/farmbench/catalog/equipment.ts';
import {
  contractorAdjustedRemainingPct,
  contractorWeekQuote,
} from '../../src/farmbench/engine/contractor-capacity.ts';
import { evaluateDisasterAid } from '../../src/farmbench/engine/disaster-aid.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { leaseRentNight } from '../../src/farmbench/engine/finance/obligations-night.ts';
import { issueTermLoan } from '../../src/farmbench/engine/finance.ts';
import { FORAGE_TEST_TURNAROUND_DAYS } from '../../src/farmbench/engine/forage.ts';
import {
  COVENANT_WAIVER_PREFIX,
  checkLenderCovenants,
  LENDER_FILED_DOC_PREFIX,
} from '../../src/farmbench/engine/lender.ts';
import { LETTER_TEMPLATES } from '../../src/farmbench/engine/letters.ts';
import { defaultCounterpartyReputation } from '../../src/farmbench/engine/reputation.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createRunResultRecord,
  validateRunResultRecord,
} from '../../src/farmbench/runner/results.ts';
import { listScenarios } from '../../src/farmbench/runner/scenario-library.ts';
import { communityToolEntries } from '../../src/farmbench/tools/registry/community.ts';
import { landAuctionsToolEntries } from '../../src/farmbench/tools/registry/land-auctions.ts';
import { machineryToolEntries } from '../../src/farmbench/tools/registry/machinery.ts';
import { forageToolEntries } from '../../src/farmbench/tools/registry-work-order-forage.ts';

/** Requires a defined value in a test fixture. */
function requireDefined<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('missing test fixture');
  return value;
}

/** Invokes a registry tool by name. */
function invokeTool(
  entries: readonly {
    tool: { name: string; invoke: (...args: unknown[]) => unknown };
  }[],
  state: FarmState,
  name: string,
  args: unknown,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, undefined) as {
    code: string;
    data: unknown;
    state: FarmState;
  };
}

describe('tenant night settlement', () => {
  test('a legacy zero-rent lease survives Night without a ledger posting', async () => {
    const run = await createRun({ seed: 'crossfile-zero-rent' });
    const base = run.state.leases?.agreements[0];
    expect(base).toBeDefined();
    const legacy = {
      ...requireDefined(base),
      leaseId: 'LEASE-LEGACY-ZERO',
      annualRentCents: 0,
      installments: [0, 0] as readonly [number, number],
      structure: 'fixed' as const,
      terminated: false,
    };
    const state: FarmState = {
      ...run.state,
      leases: { agreements: [legacy] },
      clock: { ...run.state.clock, day: 1 },
    };
    const postingsBefore = state.ledger.postings.length;
    const ctx = {
      clock: state.clock,
      seed: 'crossfile-zero-rent',
      inspectionProbability: 0.1,
    };
    let next: FarmState = state;
    expect(() => {
      next = leaseRentNight(state, ctx);
    }).not.toThrow();
    expect(next.ledger.postings.length).toBe(postingsBefore);
    expect(
      (ctx as { paymentFailureCandidate?: unknown }).paymentFailureCandidate,
    ).toBeUndefined();
  });
});

describe('forage capability and status', () => {
  test('the catalog covers the three forage operations', async () => {
    const catalog = await loadEquipmentCatalog();
    for (const operation of ['mow_forage', 'rake_forage', 'bale_forage']) {
      expect(EQUIPMENT_OPERATIONS as readonly string[]).toContain(operation);
      expect(
        catalog.machines.some((machine) =>
          machine.capabilities.includes(operation as never),
        ),
      ).toBe(true);
    }
  });

  test('letters lab-report latency follows the forage turnaround constant', () => {
    expect(LETTER_TEMPLATES.lab_report.dueDays).toBe(
      FORAGE_TEST_TURNAROUND_DAYS,
    );
  });

  test('manage_forage status exposes bands, turnaround and cure advice', async () => {
    const run = await createRun({ seed: 'crossfile-forage-status' });
    const result = invokeTool(
      forageToolEntries as never,
      run.state,
      'manage_forage',
      { action: 'status' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      bands: { crops: readonly unknown[]; storage: readonly unknown[] };
      labTurnaroundDays: number;
      windrows: readonly { cureAdvice?: string }[];
    };
    expect(data.labTurnaroundDays).toBe(FORAGE_TEST_TURNAROUND_DAYS);
    expect(data.bands.crops.length).toBeGreaterThanOrEqual(1);
    expect(data.bands.storage.length).toBeGreaterThanOrEqual(4);
    for (const windrow of data.windrows) {
      expect(typeof windrow.cureAdvice).toBe('string');
    }
  });
});

describe('lease renegotiation and lender covenant', () => {
  test('negotiate_lease recomputes installments and the parcel rent', async () => {
    const run = await createRun({ seed: 'crossfile-negotiate' });
    const base = run.state.leases?.agreements[0];
    expect(base).toBeDefined();
    const leaseId = requireDefined(base).leaseId;
    const parcelId = 'P-NEGOTIATE';
    const lease = {
      ...requireDefined(base),
      parcelId,
      annualRentCents: 1_000_000,
      installments: [500_000, 500_000] as readonly [number, number],
      structure: 'fixed' as const,
    };
    const state: FarmState = {
      ...run.state,
      leases: { agreements: [lease] },
      land: {
        ...run.state.land,
        parcels: [
          ...run.state.land.parcels,
          {
            parcelId,
            acres: 40,
            soilClass: 'loam',
            tenure: 'leased' as const,
            annualRentCents: 1_000_000,
          },
        ],
      },
      reputation: {
        counterparties: {
          [lease.landlordId ?? 'landlord']: {
            ...defaultCounterpartyReputation(),
            score: 80,
          },
        },
      },
    };
    const result = invokeTool(
      communityToolEntries as never,
      state,
      'negotiate_lease',
      { leaseId },
    );
    expect(result.code).toBe('OK');
    const negotiation = result.data as {
      request: {
        readonly id: string;
        readonly proposedRentCents: number;
      };
    };
    expect(negotiation.request.proposedRentCents).toBeLessThan(1_000_000);
    const decided = invokeTool(
      landAuctionsToolEntries as never,
      result.state,
      'decide_rent_renegotiation',
      { requestId: negotiation.request.id, decision: 'accept' },
    );
    expect(decided.code).toBe('OK');
    expect(decided.data).toMatchObject({ status: 'accepted' });
    const agreement = (decided.state.leases?.agreements ?? []).find(
      (candidate) => candidate.leaseId === leaseId,
    );
    const agreedRent = agreement?.annualRentCents;
    expect(agreedRent).toBe(negotiation.request.proposedRentCents);
    if (agreedRent === undefined) throw new Error('missing agreed rent');
    const installments = agreement?.installments;
    const firstInstallment = installments?.[0];
    const secondInstallment = installments?.[1];
    if (firstInstallment === undefined || secondInstallment === undefined) {
      throw new Error('missing installments');
    }
    expect(firstInstallment + secondInstallment).toBe(agreedRent);
    const parcel = decided.state.land.parcels.find(
      (candidate) => candidate.parcelId === parcelId,
    );
    expect(parcel?.annualRentCents).toBe(agreedRent);
  });

  test('an uncured covenant default never writes a sentinel loan id', async () => {
    const run = await createRun({ seed: 'crossfile-covenant' });
    const withClock: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 307, yearIndex: 1 },
    };
    const loan = {
      id: 'LOAN-REAL',
      balanceCents: 1_000_000,
      annualInterestBps: 900,
      dueYearIndex: 2,
      dueDay: 200,
    };
    const loaned = issueTermLoan(withClock, loan);
    const state: FarmState = {
      ...loaned,
      programsState: {
        applications: [
          `${LENDER_FILED_DOC_PREFIX}tax_returns`,
          `${COVENANT_WAIVER_PREFIX}1`,
        ],
        funds: {},
      },
    };
    const next = checkLenderCovenants(state, state.clock, 0);
    expect(
      next.finance.defaultedLoanId === undefined ||
        next.finance.termLoans?.some(
          (item) => item.id === next.finance.defaultedLoanId,
        ),
    ).toBe(true);
    expect(next.finance.defaultedLoanId).not.toBe('COVENANT');
    expect(() => assertStateInvariants(next)).not.toThrow();
  });
});

describe('contractor market and cancellation', () => {
  test('prior bookings and reputation draw down quoted capacity', () => {
    const quote = contractorWeekQuote('crossfile-contractor', 'till', 5);
    const fresh = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays: 0,
      contractorScore: 50,
    });
    const drawn = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays: 10,
      contractorScore: 50,
    });
    const distrusted = contractorAdjustedRemainingPct(quote, {
      bookedCrewDays: 0,
      contractorScore: 0,
    });
    expect(drawn).toBeLessThanOrEqual(fresh);
    expect(distrusted).toBeLessThan(fresh);
  });

  test('immediate planting hires require the enabling tool', async () => {
    const run = await createRun({ seed: 'crossfile-enable' });
    const field = run.state.fields[0];
    expect(field).toBeDefined();
    const result = invokeTool(
      machineryToolEntries as never,
      run.state,
      'hire_contractor',
      { service: 'plant', fieldId: requireDefined(field).id, acres: 10 },
    );
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
  });
});

describe('disaster aid and scenario library', () => {
  test('a loss outside the event window is unlinked', async () => {
    const run = await createRun({ seed: 'crossfile-disaster' });
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 100, ticks: 400 },
      events: [
        ...run.state.events,
        {
          id: 'EV-CROSSFILE',
          eventId: 'drought',
          name: 'Drought',
          day: 10,
          yearIndex: run.state.clock.yearIndex,
          phase: 'morning',
          startTick: 40,
          expiresAtTick: 80,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        } as FarmState['events'][number],
      ],
    };
    const decision = evaluateDisasterAid(
      state,
      {
        kind: 'feed',
        eventId: 'drought',
        lossDay: 100,
        reportedDay: 110,
        acres: 10,
        maxAcres: 100,
        filedDocuments: ['feed_inventory', 'loss_evidence'],
        requiredDocuments: ['feed_inventory', 'loss_evidence'],
      },
      3_000_000,
    );
    expect(decision.code).toBe('UNLINKED_EVENT');
  });

  test('the custom-hire operator scenario is selectable', () => {
    expect(
      listScenarios().some(
        (scenario) => scenario.id === 'custom-hire-operator-year',
      ),
    ).toBe(true);
  });
});

describe('NAV result schema', () => {
  test('score cards carry optional capital NAV buckets', () => {
    const nav = (total: number) => ({
      cash: total,
      inventory: 0,
      machinery: 0,
      structures: 0,
      livestock: 0,
      apiary: 0,
      growingCrops: 0,
      perennialStands: 0,
      land: 0,
      receivables: 0,
      prepaidExpenses: 0,
      coopEquity: 0,
      automationAssets: 0,
      sensors: 0,
      waterRights: 0,
      termLoanDebt: 0,
      debt: 0,
      obligations: 0,
      total,
    });
    const record = createRunResultRecord(
      {
        seasonId: 'crossfile-season',
        runId: 'crossfile-run',
        provider: 'provider',
        modelKey: 'model',
      },
      {
        opening: nav(0),
        terminal: nav(100),
        profitCents: 100,
        profitable: true,
        outcome: 'completed',
      },
    );
    expect(validateRunResultRecord(record)).toEqual(record);
  });
});
