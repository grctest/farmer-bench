/** Guard-collision parity regression tests. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { invokeDirectTool } from '../../../src/farmbench/runner/scripted.ts';

function nightBankrupt(run: Awaited<ReturnType<typeof createRun>>) {
  return {
    ...run,
    state: {
      ...run.state,
      clock: clockAtTick(3),
      finance: { ...run.state.finance, insolventDays: 3 },
    },
  };
}

async function probe(
  session: ReturnType<typeof createSession>,
  path: 'direct' | 'dispatcher',
  name: string,
) {
  return path === 'direct'
    ? invokeDirectTool(session, name, {})
    : invokeTool(session, name, {});
}

// @lat: [[unit-runner#Runner unit tests#dispatcher tool matrix]]
describe('guard collision parity', () => {
  test('night collision reports UNKNOWN_TOOL on both paths without mutation', async () => {
    const bankruptcy = nightBankrupt(
      await createRun({ seed: 'guard-collision-night' }),
    );
    for (const path of ['direct', 'dispatcher'] as const) {
      const session = createSession(bankruptcy);
      session.roundsUsed = 10;
      const before = stateHash(session.run.state);
      const result = await probe(session, path, 'no_such_tool');
      expect(result.code, path).toBe('UNKNOWN_TOOL');
      expect(stateHash(session.run.state)).toBe(before);
      expect(session.roundsUsed).toBe(10);
    }
  });

  test('budget-exhausted rejection leaves state unchanged on both paths', async () => {
    const base = await createRun({ seed: 'guard-collision-budget' });
    for (const path of ['direct', 'dispatcher'] as const) {
      const session = createSession(base);
      session.roundsUsed = 10;
      const before = stateHash(session.run.state);
      const result = await probe(session, path, 'no_such_tool');
      expect(result.code, path).toBe('ROUND_BUDGET_EXHAUSTED');
      expect(stateHash(session.run.state)).toBe(before);
      expect(session.run.state.clock.phase).toBe('morning');
      expect(session.run.state.clock.ticks).toBe(0);
      expect(session.roundsUsed).toBe(10);
    }
  });

  test('missing prerequisite reports TOOL_NOT_AVAILABLE on both paths', async () => {
    const base = await createRun({ seed: 'guard-collision-prereq' });
    const noLivestock = {
      ...base,
      state: { ...base.state, livestock: [] },
    };
    for (const path of ['direct', 'dispatcher'] as const) {
      const session = createSession(noLivestock);
      const result = await probe(session, path, 'manage_livestock');
      expect(result.code, path).toBe('TOOL_NOT_AVAILABLE');
      expect(
        (result.data as { prerequisite?: string } | undefined)?.prerequisite,
      ).toBe('livestock');
    }
  });

  test('bankruptcy precedence follows the documented guard order', async () => {
    const session = createSession(
      nightBankrupt(await createRun({ seed: 'guard-collision-precedence' })),
    );
    session.roundsUsed = 10;
    const mismatch = await invokeTool(session, 'plant_field', {});
    expect(mismatch.code).toBe('PHASE_NOT_ALLOWED');
    const endPhase = await invokeTool(session, 'end_phase', {});
    expect(endPhase.code).toBe('BANKRUPT');
  });
});

expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(invokeDirectTool).not.toBeAny();
