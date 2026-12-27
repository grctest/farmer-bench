/** Round-179 agent-2 sweep: FSA base acres, APH and filed-vs-planted desk rows. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import { fsaPaymentReadout } from '../../../farmbench/engine/fsa.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r179-agent2',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('FSA desk projection', () => {
  test('publishes base acres, APH and filed-vs-planted evidence per crop', async () => {
    const run = await createRun({ seed: 'r179-fsa-desk' });
    const session = createSession(run);
    const context = await buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const fsa = context.desks?.fsa;
    expect(fsa).toBeDefined();
    expect(typeof fsa?.signupWindowOpen).toBe('boolean');
    const corn = fsa?.crops.find((row) => row.crop === 'corn');
    expect(corn).toBeDefined();
    expect(corn?.baseAcres).toBe(20);
    expect(corn?.aphYield).toBe(180);
    expect(typeof corn?.plantedAcres).toBe('number');
    expect(typeof corn?.plantedSource).toBe('string');
    expect(corn?.filedAcres).toBeNull();
    const readout = fsaPaymentReadout(session.run.state, { crop: 'corn' });
    expect(readout.paymentYieldBuPerAcre).toBe(180);
  });
});
