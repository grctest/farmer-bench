import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  OWNER_ROUTINE_SKILL,
  ROUTINE_PROCEDURES,
} from '../../src/farmbench/engine/routine-husbandry.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#w1-routine-skill]]
async function cattleHerdId(session: ReturnType<typeof createSession>) {
  const bought = await invokeTool(session, 'buy_livestock', {
    speciesId: 'dairy_cow',
    head: 10,
  });
  if (bought.code !== 'OK') throw new Error(`buy_livestock: ${bought.code}`);
  return (bought.data as { herdId: string }).herdId;
}

async function hire(
  session: ReturnType<typeof createSession>,
  skill: number,
): Promise<string> {
  const hired = await invokeTool(session, 'hire_worker', {
    role: 'livestock',
    skill,
  });
  if (hired.code !== 'OK') throw new Error(`hire_worker: ${hired.code}`);
  return (hired.data as { id: string }).id;
}

function ignoredArgsOf(result: { data?: unknown }): readonly string[] {
  const data = result.data as { ignoredArgs?: readonly string[] } | undefined;
  return data?.ignoredArgs ?? [];
}

describe('routine procedure operator skill comes from state', () => {
  test('a low-skill operator is refused', async () => {
    const run = await createRun({ seed: 'w1-skill-low' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    const workerId = await hire(session, 0.3);
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dental',
      herdId,
      operatorId: workerId,
    });
    expect(result.code).toBe('SKILL_TOO_LOW');
  });

  test('caller skill cannot override the operator skill gate', async () => {
    const run = await createRun({ seed: 'w1-skill-override' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    const workerId = await hire(session, 0.3);
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dental',
      herdId,
      operatorId: workerId,
      skill: 10,
    });
    expect(result.code).toBe('SKILL_TOO_LOW');
    expect(ignoredArgsOf(result)).toContain('skill');
  });

  test('an unattended procedure uses the named owner skill', async () => {
    const run = await createRun({ seed: 'w1-skill-owner' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    expect(OWNER_ROUTINE_SKILL).toBeGreaterThanOrEqual(
      ROUTINE_PROCEDURES.dental.minSkill,
    );
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dental',
      herdId,
      skill: 0.2,
    });
    expect(result.code).toBe('OK');
    expect(ignoredArgsOf(result)).toContain('skill');
  });

  test('a stockperson may perform invasive procedures', async () => {
    const run = await createRun({ seed: 'w1-skill-stockperson' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    const workerId = await hire(session, 1);
    const assigned = await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId,
      specialty: 'stockperson',
    });
    expect(assigned.code).toBe('OK');
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dehorn',
      herdId,
      operatorId: workerId,
    });
    expect(result.code).toBe('OK');
    const herd = session.run.state.livestock.find(
      (entry) => entry.id === herdId,
    );
    expect(herd?.procedures?.[0]?.procedureId).toBe('dehorn');
  });

  test('an unqualified operator is refused even with high skill', async () => {
    const run = await createRun({ seed: 'w1-skill-unqualified' });
    const session = createSession(run);
    const herdId = await cattleHerdId(session);
    const workerId = await hire(session, 1);
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'castrate',
      herdId,
      operatorId: workerId,
    });
    expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_workforce',
    );
  });
});
