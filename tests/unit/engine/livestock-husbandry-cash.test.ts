/** Regression coverage for veterinary fee postings that keep cash and the ledger in sync. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

async function sessionWithSeed(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

function expectCashConsistent(session: ToolSession): void {
  expect(session.run.state.finance.cashCents).toBe(
    accountBalanceCents(session.run.state.ledger, 'cash'),
  );
  expect(() => assertStateInvariants(session.run.state)).not.toThrow();
}

function withDisease(state: FarmState, herdId: string): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId
        ? {
            ...herd,
            healthPct: 60,
            disease: {
              pathogen: 'respiratory',
              severity: 0.4,
              daysRemaining: 10,
              quarantined: true,
            },
          }
        : herd,
    ),
  };
}

describe('Husbandry fee postings keep cash consistent with the ledger', () => {
  // @lat: [[unit-engine#Livestock fee postings keep cash consistent with the ledger#Pregnancy check]]
  test('pregnancy check settles cash and survives the next phase advance', async () => {
    const session = await sessionWithSeed('cash-pregnancy');
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'pregnancy_check',
      herdId: 'H-001',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expectCashConsistent(session);
    const advanced = await invokeTool(session, 'end_phase', {});
    expect(advanced.code).toBe('OK');
  });

  // @lat: [[unit-engine#Livestock fee postings keep cash consistent with the ledger#Vet visit]]
  test('a paid vet visit settles cash', async () => {
    const session = await sessionWithSeed('cash-vet');
    session.run = {
      ...session.run,
      state: withDisease(session.run.state, 'H-001'),
    };
    const scripted = await invokeTool(session, 'issue_vet_script', {
      herdId: 'H-001',
      kind: 'vet_visit',
    });
    expect(scripted.code).toBe('OK');
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'call_vet',
      herdId: 'H-001',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expectCashConsistent(session);
  });

  // @lat: [[unit-engine#Livestock fee postings keep cash consistent with the ledger#Assisted birth]]
  test('an assisted birth settles cash', async () => {
    const session = await sessionWithSeed('cash-birth');
    const bought = await invokeTool(session, 'buy_livestock', {
      species: 'beef_cow_calf',
      head: 10,
    });
    expect(bought.code).toBe('OK');
    const herdId = (bought.data as { herdId: string }).herdId;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) =>
          herd.id === herdId
            ? {
                ...herd,
                breeding: {
                  status: 'bred' as const,
                  daysBred: 280,
                  species: 'cow' as const,
                },
              }
            : herd,
        ),
      },
    };
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'assist_birth',
      herdId,
      method: 'vet',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expectCashConsistent(session);
  });
});
