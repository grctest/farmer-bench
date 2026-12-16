/** Wave C regressions: large-crew foreman organization mechanics at dispatch. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#wave-c-crew]]
/** Opens a fresh dispatcher session. */
async function sessionFor(seed: string) {
  return createSession(await createRun({ seed }));
}

/** Hires one hand through the dispatcher and returns its id. */
async function hire(
  session: Awaited<ReturnType<typeof sessionFor>>,
  args: Record<string, unknown>,
): Promise<string> {
  const result = await invokeTool(session, 'hire_worker', {
    hourlyWageCents: 2000,
    ...args,
  });
  expect(result.code).toBe('OK');
  return (result.data as { id: string }).id;
}

describe('Wave C: crew organization mechanics', () => {
  test('promotion and foreman hiring make assign_report discoverable', async () => {
    const description = listTools().find(
      (tool) => tool.name === 'hire_worker',
    )?.description;
    expect(description).toContain('foreman');

    const session = await sessionFor('wave-c-promote');
    const workerId = await hire(session, {
      role: 'field',
      skill: 1.1,
      noShowProb: 0,
      reliabilityScore: 0.98,
    });
    const before = await invokeTool(session, 'assign_report', {
      workerId,
      managerId: workerId,
    });
    expect(before.code).toBe('MANAGER_NOT_FOREMAN');

    const promoted = await invokeTool(session, 'promote_worker', { workerId });
    expect(promoted.code).toBe('OK');
    expect((promoted.data as { role: string }).role).toBe('foreman');
    const reportId = await hire(session, {
      role: 'field',
      skill: 0.9,
      noShowProb: 0,
      reliabilityScore: 0.98,
    });
    const assigned = await invokeTool(session, 'assign_report', {
      workerId: reportId,
      managerId: workerId,
    });
    expect(assigned.code).toBe('OK');
    const chart = await invokeTool(session, 'get_org_chart', {});
    const nodes = (
      chart.data as {
        nodes: readonly { workerId: string; managerId: string }[];
      }
    ).nodes;
    expect(nodes.find((node) => node.workerId === reportId)?.managerId).toBe(
      workerId,
    );

    const hiredForemanSession = await sessionFor('wave-c-foreman-hire');
    const foremanId = await hire(hiredForemanSession, {
      role: 'foreman',
      skill: 1.2,
    });
    const handId = await hire(hiredForemanSession, {
      role: 'field',
      skill: 0.9,
    });
    const underForeman = await invokeTool(
      hiredForemanSession,
      'assign_report',
      {
        workerId: handId,
        managerId: foremanId,
      },
    );
    expect(underForeman.code).toBe('OK');
  });

  test('a high reviewThreshold blocks critical-task self-review at Night', async () => {
    async function nightOutcome(threshold: number) {
      const session = await sessionFor(`wave-c-review-${threshold}`);
      const foremanId = await hire(session, {
        role: 'foreman',
        skill: 1.2,
      });
      const workerId = await hire(session, {
        role: 'field',
        skill: 1,
        noShowProb: 0,
        reliabilityScore: 0.98,
      });
      const policy = await invokeTool(session, 'set_autonomy_policy', {
        workerId: foremanId,
        reviewThreshold: threshold,
        autoVerify: true,
      });
      expect(policy.code).toBe('OK');
      const assigned = await invokeTool(session, 'assign_task', {
        kind: 'ditch_mowing',
        workerId,
        managerId: foremanId,
        targetId: 'F-001',
        stopRule: 'stop if the ditch is flooded',
        instructionText: 'Mow the ditch and fence rows of F-001 today',
      });
      expect(assigned.code).toBe('OK');
      expect(['present', 'late']).toContain(
        (assigned.data as { attendance: string }).attendance,
      );
      const day = await invokeTool(session, 'advance_one_day', {});
      expect(day.code).toBe('OK');
      return {
        task: session.run.state.taskAssignments?.find(
          (entry) => entry.id === (assigned.data as { taskId: string }).taskId,
        ),
        reviewBacklog: buildObservation(session.run.state).reviewBacklog,
        session,
      };
    }

    const strict = await nightOutcome(0.9);
    expect(strict.task?.status).toBe('failed');
    expect(strict.task?.reviewState).toBeUndefined();

    const relaxed = await nightOutcome(0);
    expect(relaxed.task?.status).toBe('verified');
    expect(relaxed.task?.reviewState).toBe('reviewed_ok');
  });

  test('hire-market candidates determine hired skill and are observable', async () => {
    const session = await sessionFor('wave-c-market');
    const market = await invokeTool(session, 'get_hire_market', {
      seasonPhase: 'normal',
    });
    expect(market.code).toBe('OK');
    const data = market.data as {
      poolSize: number;
      candidates: readonly {
        readonly index: number;
        readonly skill: number;
        readonly reliabilityScore: number;
        readonly wageAskCents: number;
      }[];
    };
    expect(data.poolSize).toBeGreaterThanOrEqual(12);
    expect(data.candidates).toHaveLength(data.poolSize);

    const first = data.candidates[0];
    const different = data.candidates.find(
      (candidate) => candidate.skill !== first?.skill,
    );
    expect(different).toBeDefined();
    if (first === undefined || different === undefined) return;

    const firstHire = await invokeTool(session, 'hire_worker', {
      role: 'field',
      index: first.index,
      seasonPhase: 'normal',
    });
    expect(firstHire.code).toBe('OK');
    const firstData = firstHire.data as {
      id: string;
      skill: number;
      marketPoolSize: number;
      marketSkill?: number;
    };
    expect(firstData.skill).toBe(first.skill);
    expect(firstData.marketSkill).toBe(first.skill);
    expect(firstData.marketPoolSize).toBe(data.poolSize);
    expect(
      session.run.state.labour?.workers.find(
        (worker) => worker.id === firstData.id,
      )?.skill,
    ).toBe(first.skill);

    const secondHire = await invokeTool(session, 'hire_worker', {
      role: 'field',
      index: different.index,
      seasonPhase: 'normal',
    });
    expect(secondHire.code).toBe('OK');
    expect((secondHire.data as { skill: number }).skill).toBe(different.skill);
    expect(secondHire.data).not.toEqual(
      expect.objectContaining({ skill: first.skill }),
    );

    const peak = await invokeTool(session, 'get_hire_market', {
      seasonPhase: 'harvest',
    });
    expect(peak.code).toBe('OK');
    expect((peak.data as { poolSize: number }).poolSize).toBeLessThan(
      data.poolSize,
    );
  });

  test('observation exposes crew hierarchy, morale, performance and review backlog', async () => {
    const session = await sessionFor('wave-c-observe');
    const foremanId = await hire(session, {
      role: 'foreman',
      skill: 1.2,
    });
    const workerId = await hire(session, {
      role: 'field',
      skill: 1,
      noShowProb: 0,
      reliabilityScore: 0.98,
    });
    await invokeTool(session, 'assign_report', {
      workerId,
      managerId: foremanId,
    });
    await invokeTool(session, 'assign_task', {
      kind: 'ditch_mowing',
      workerId,
      managerId: foremanId,
      targetId: 'F-001',
      stopRule: 'stop if the ditch is flooded',
      instructionText: 'Mow the ditch and fence rows of F-001 today',
    });
    const observation = buildObservation(session.run.state);
    const hand = observation.readiness.crew.find(
      (member) => member.workerId === workerId,
    );
    expect(hand?.managerId).toBe(foremanId);
    expect(hand?.morale).toBeGreaterThan(0);
    expect(hand?.performance?.tier).toBeDefined();
    expect(observation.reviewBacklog?.criticalUnreviewed).toBeGreaterThan(0);
    expect(
      observation.alerts.some((alert) => alert.id === 'crew:review_backlog'),
    ).toBe(true);
  });
});
