/**
 * Sales-readiness regression for the ecosystem-credit sale loop (report 56):
 * evidence status in reads, one settlement price across paths, and the
 * ecosystem-registry counterparty that carries a permanence clawback.
 */
// @lat: [[marketing-channels#Marketing channels#Ecosystem markets]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  ecosystemEnrollmentRecordForSeason,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import type {
  EcosystemMarketRecordState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function program() {
  const found = catalog.ecosystemMarkets?.programs.find(
    (candidate) => candidate.id === 'eco-carbon-cover',
  );
  if (found === undefined) throw new TypeError('missing eco-carbon-cover');
  return found;
}

function verifiedRecord(id: string): EcosystemMarketRecordState {
  const carbon = program();
  return verifyEcosystemCredits({
    record: ecosystemEnrollmentRecordForSeason({
      id,
      program: carbon,
      fieldId: FIELD,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 5,
      yearIndex: 0,
      day: 1,
    }),
    program: carbon,
    yearIndex: 0,
    day: 10,
    practiceVerified: true,
  });
}

function withRecord(
  state: FarmState,
  record: EcosystemMarketRecordState,
  clock: { readonly yearIndex: number; readonly day: number } = {
    yearIndex: 0,
    day: 10,
  },
): FarmState {
  return {
    ...state,
    clock: clockAtTick(clock.yearIndex * 1460 + (clock.day - 1) * 4),
    ecosystemMarkets: { ...state.ecosystemMarkets, records: [record] },
  };
}

async function sessionFor(state: FarmState) {
  const run = await createRun({ seed: 'eco-sales-readiness', catalog });
  return createSession({ ...run, state });
}

describe('ecosystem read tools and settlement authority', () => {
  test('get_ecosystem_markets reports corroborated evidence count and required actions', async () => {
    const base = await createRun({ seed: 'eco-read-evidence', catalog });
    const seeded: FarmState = withRecord(base.state, verifiedRecord('ECO-R1'));
    const session = await sessionFor(seeded);

    const before = await invokeTool(session, 'get_ecosystem_markets', {});
    expect(before.code).toBe('OK');
    const beforeRecord = (
      before.data as {
        records: readonly {
          evidenceLogged: number;
          requiredActions: readonly string[];
        }[];
      }
    ).records[0];
    expect(beforeRecord?.requiredActions).toEqual(['plant']);
    expect(beforeRecord?.evidenceLogged).toBe(0);

    const logged: FarmState = {
      ...session.run.state,
      extendedSystems: {
        ...session.run.state.extendedSystems,
        operationsLog: [
          {
            id: 'LOG-ECO-1',
            yearIndex: 0,
            day: 10,
            phase: 'morning',
            actor: 'agent',
            action: 'plant',
            targetId: FIELD,
            filedByAgent: true,
          },
        ],
      },
    };
    const loggedSession = await sessionFor(logged);
    const after = await invokeTool(loggedSession, 'get_ecosystem_markets', {});
    const afterRecord = (
      after.data as { records: readonly { evidenceLogged: number }[] }
    ).records[0];
    expect(afterRecord?.evidenceLogged).toBe(1);

    // Evidence from a prior crop year must not count toward this year's claim.
    const staleYear: FarmState = {
      ...logged,
      clock: clockAtTick(1460 + 9 * 4),
    };
    const staleSession = await sessionFor(staleYear);
    const stale = await invokeTool(staleSession, 'get_ecosystem_markets', {});
    const staleRecord = (
      stale.data as { records: readonly { evidenceLogged: number }[] }
    ).records[0];
    expect(staleRecord?.evidenceLogged).toBe(0);
  });

  test('Night lifecycle settles from the verification quote with no catalog options', async () => {
    const base = await createRun({ seed: 'eco-night-quote', catalog });
    const record = verifiedRecord('ECO-NIGHT');
    const quote = record.settlementQuoteCents;
    if (quote === undefined) throw new TypeError('missing quote');
    const state = withRecord(base.state, record, { yearIndex: 0, day: 365 });
    const cashBefore = state.finance.cashCents;
    const result = advanceFinancialLifecycles(state, state.clock, {});
    expect(result.settledEcosystemIds).toEqual(['ECO-NIGHT']);
    expect(result.state.finance.cashCents - cashBefore).toBe(quote);
    const settled = result.state.ecosystemMarkets?.records?.[0];
    expect(settled).toMatchObject({
      status: 'expired',
      note: 'credits settled',
    });
    assertLedgerBalanced(result.state.ledger);
  });

  test('explicit settle pays the verification quote, not a later catalog edit', async () => {
    const base = await createRun({ seed: 'eco-manual-quote', catalog });
    const record = verifiedRecord('ECO-MANUAL');
    const quote = record.settlementQuoteCents;
    if (quote === undefined) throw new TypeError('missing quote');
    const session = await sessionFor(
      withRecord(base.state, record, { yearIndex: 0, day: 10 }),
    );
    const editedCatalog = {
      ...session.run.catalog,
      ecosystemMarkets: {
        ...session.run.catalog.ecosystemMarkets,
        programs: (session.run.catalog.ecosystemMarkets?.programs ?? []).map(
          (candidate) =>
            candidate.id === 'eco-carbon-cover'
              ? { ...candidate, credit_price_cents: 9999 }
              : candidate,
        ),
      },
    };
    const editedRun = { ...session.run, catalog: editedCatalog };
    const editedSession = createSession(editedRun);
    const cashBefore = editedSession.run.state.finance.cashCents;
    const settled = await invokeTool(
      editedSession,
      'settle_ecosystem_credits',
      {
        recordId: 'ECO-MANUAL',
      },
    );
    expect(settled.code).toBe('OK');
    expect((settled.data as { paymentCents: number }).paymentCents).toBe(quote);
    expect(editedSession.run.state.finance.cashCents - cashBefore).toBe(quote);
  });

  test('a permanence clawback hits registry standing, not processor standing', async () => {
    const base = await createRun({ seed: 'eco-clawback-standing', catalog });
    const verified = verifiedRecord('ECO-CLAW');
    const settledRecord: EcosystemMarketRecordState = {
      ...verified,
      note: 'credits settled',
      settledYearIndex: 0,
      settledDay: 10,
    };
    const state = withRecord(base.state, settledRecord, {
      yearIndex: 0,
      day: 20,
    });
    const session = await sessionFor(state);
    const result = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: 'ECO-CLAW',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      clawbackCents: number;
      ecosystemRegistryStandingBefore: number;
      ecosystemRegistryStandingAfter: number;
    };
    expect(data.clawbackCents).toBeGreaterThan(0);
    expect(data.ecosystemRegistryStandingAfter).toBeLessThan(
      data.ecosystemRegistryStandingBefore,
    );
    expect(
      session.run.state.reputation?.counterparties['processor']?.score,
    ).toBe(50);
    expect(
      session.run.state.reputation?.counterparties['ecosystem_registry']?.score,
    ).toBe(data.ecosystemRegistryStandingAfter);
  });

  test('the legacy verifier cannot bypass state-backed evidence', async () => {
    const base = await createRun({ seed: 'eco-legacy-seam', catalog });
    const rejected = verifyEcosystemCredits({
      record: ecosystemEnrollmentRecordForSeason({
        id: 'ECO-LEGACY',
        program: program(),
        fieldId: FIELD,
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 5,
        yearIndex: 0,
        day: 1,
      }),
      program: program(),
      yearIndex: 0,
      day: 10,
      practiceVerified: true,
      state: base.state,
    });
    expect(rejected.status).toBe('rejected');
    expect(rejected.creditsIssued).toBe(0);
  });
});
