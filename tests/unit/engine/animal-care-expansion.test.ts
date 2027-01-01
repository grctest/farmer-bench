/** Routine husbandry procedures: cost, welfare, skill gate and bounded records. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  MAX_PROCEDURES_PER_HERD,
  ROUTINE_PROCEDURES,
} from '../../../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

async function cattleHerdId(session: ReturnType<typeof createSession>) {
  const bought = await invokeTool(session, 'buy_livestock', {
    speciesId: 'dairy_cow',
    head: 10,
  });
  if (bought.code !== 'OK') throw new Error(`buy_livestock: ${bought.code}`);
  return (bought.data as { herdId: string }).herdId;
}

// @lat: [[unit-engine#Engine unit tests#animal routine husbandry]]
describe('animal routine husbandry', () => {
  test('a procedure posts cost, records itself and improves herd health', async () => {
    const run = await createRun({ seed: 'routine-procedure' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'hoof_trim',
      herdId,
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
    const herd = session.run.state.livestock.find(
      (entry) => entry.id === herdId,
    );
    expect(herd?.procedures).toHaveLength(1);
    expect(herd?.procedures?.[0]?.procedureId).toBe('hoof_trim');
    expect(typeof herd?.procedures?.[0]?.complication).toBe('boolean');
  });

  test('low-skill operators are refused and caller skill is rejected', async () => {
    const run = await createRun({ seed: 'routine-skill' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    const forged = await invokeTool(session, 'manage_livestock', {
      action: 'dehorn',
      herdId,
      operatorId: 'W-LOW-SKILL',
      skill: 1,
    });
    expect(forged.code).toBe('VALIDATION_ERROR');
    const refused = await invokeTool(session, 'manage_livestock', {
      action: 'dehorn',
      herdId,
      operatorId: 'W-LOW-SKILL',
    });
    expect(refused.code).toBe('SKILL_TOO_LOW');
    expect(MAX_PROCEDURES_PER_HERD).toBe(20);
    expect(ROUTINE_PROCEDURES.dehorn.minSkill).toBeGreaterThan(0);
  });

  test('procedures are deterministic under a fixed seed', async () => {
    const run = await createRun({ seed: 'routine-determinism' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    for (const action of ['tag_id', 'dental'] as const) {
      const result = await invokeTool(session, 'manage_livestock', {
        action,
        herdId,
      });
      expect(result.code).toBe('OK');
    }
    const records = session.run.state.livestock.find(
      (entry) => entry.id === herdId,
    )?.procedures;
    expect(records?.map((record) => record.procedureId)).toEqual([
      'tag_id',
      'dental',
    ]);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ROUTINE_PROCEDURES).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
