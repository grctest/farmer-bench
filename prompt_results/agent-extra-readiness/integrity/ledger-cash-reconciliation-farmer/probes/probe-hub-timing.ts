/** Fixed-seed --seed 1 hub-timing probe: cash equality checked only at night close. */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { assertStateInvariants } from '../../../../src/farmbench/engine/state/invariants.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../../src/farmbench/engine/ledger.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';

const base = await createRun({ seed: '1' });

function desynced(phase: 'morning' | 'night'): FarmRun {
  const s = structuredClone(base.state);
  s.clock = { ...s.clock, phase };
  s.finance = { ...s.finance, cashCents: s.finance.cashCents + 1 };
  return { ...base, state: s };
}

function invariantResult(run: FarmRun): string {
  try {
    assertStateInvariants(run.state);
    return 'pass';
  } catch (e: any) {
    return `throw: ${e.message}`;
  }
}

function ledgerBalancedResult(run: FarmRun): string {
  try {
    assertLedgerBalanced(run.state.ledger);
    return 'pass';
  } catch (e: any) {
    return `throw: ${e.message}`;
  }
}

function endPhaseResult(run: FarmRun): string {
  try {
    const next = endPhase(run, [], undefined, {});
    return `accepted; stillDesynced=${
      next.state.finance.cashCents !==
      accountBalanceCents(next.state.ledger, 'cash')
    }`;
  } catch (e: any) {
    return `throw: ${e.message}`;
  }
}

const morning = desynced('morning');
const night = desynced('night');

const session = createSession(morning);
const obsRes = await invokeTool(session, 'get_observation', {});

console.log(
  JSON.stringify(
    {
      seed: '1',
      seededDesync: '+1 cent on finance.cashCents vs ledger cash',
      directInvariantCheck: {
        desyncedMorning: invariantResult(morning),
        desyncedNight: invariantResult(night),
      },
      assertLedgerBalancedOnDesyncedLedger: {
        result: ledgerBalancedResult(morning),
        note: 'ledger internals balanced; cash-vs-finance check lives only in assertStateInvariants',
      },
      dispatcherToolOnDesyncedState: {
        getObservationOk: obsRes.ok,
        note: 'invokeTool never calls assertStateInvariants',
      },
      endPhaseWithEmptySystems: {
        desyncedMorning: endPhaseResult(morning),
        desyncedNight: endPhaseResult(night),
      },
    },
    null,
    2,
  ),
);
