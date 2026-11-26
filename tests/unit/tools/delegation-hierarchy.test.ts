/** Supervisor hierarchy and task-review lifecycle. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  assertOrgHierarchy,
  assignReport,
  FOREMAN_SPAN_OF_CONTROL,
  orgChart,
} from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-tools#Tool unit tests#delegation hierarchy and task review]]
describe('delegation hierarchy and task review', () => {
  test('the farm starts with the owner only and gains a foreman hierarchy by hiring', async () => {
    const run = await createRun({ seed: 'delegation-org' });
    const session = createSession(run);
    expect(orgChart(session.run.state).map((node) => node.workerId)).toEqual([
      'W-owner',
    ]);
    const foreman = await invokeTool(session, 'hire_worker', {
      role: 'foreman',
      skill: 1.2,
      hourlyWageCents: 2600,
    });
    expect(foreman.code).toBe('OK');
    const hand = await invokeTool(session, 'hire_worker', {
      role: 'field',
      skill: 0.8,
      hourlyWageCents: 1800,
    });
    expect(hand.code).toBe('OK');
    const foremanId = (foreman.data as { id: string }).id;
    const handId = (hand.data as { id: string }).id;
    const assigned = await invokeTool(session, 'assign_report', {
      workerId: handId,
      managerId: foremanId,
    });
    expect(assigned.code).toBe('OK');
    const chart = await invokeTool(session, 'get_org_chart', {});
    const nodes = (
      chart.data as {
        nodes: readonly { workerId: string; managerId: string }[];
      }
    ).nodes;
    expect(nodes.find((node) => node.workerId === handId)?.managerId).toBe(
      foremanId,
    );
  });

  test('a non-foreman cannot supervise and a foreman span is bounded', () => {
    const base = buildStartingState(catalog);
    const hand = (id: string, role: string) => ({
      id,
      role,
      skill: 1,
      hourlyWageCents: 1800,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    });
    const hands = Array.from(
      { length: FOREMAN_SPAN_OF_CONTROL + 1 },
      (_unused, index) => hand(`W-H${index}`, 'field'),
    );
    let state: FarmState = {
      ...base,
      labour: {
        workers: [hand('W-FORE', 'foreman'), ...hands],
        wagesPayableCents: 0,
      },
    };
    expect(assignReport(state, hands[1]?.id ?? '', hands[0]?.id ?? '').ok).toBe(
      false,
    );
    let overflow = false;
    for (const worker of hands) {
      const result = assignReport(state, worker.id, 'W-FORE');
      if (result.ok) state = result.state;
      else overflow = true;
    }
    expect(overflow).toBe(true);
  });

  test('firing a foreman heals its reports back under the owner', () => {
    const base = buildStartingState(catalog);
    const hand = (id: string, role: string) => ({
      id,
      role,
      skill: 1,
      hourlyWageCents: 1800,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    });
    const withTree: FarmState = {
      ...base,
      labour: {
        workers: [hand('W-FORE', 'foreman'), hand('W-H', 'field')],
        wagesPayableCents: 0,
      },
    };
    const assigned = assignReport(withTree, 'W-H', 'W-FORE');
    expect(assigned.ok).toBe(true);
    if (!assigned.ok) throw new TypeError('assign failed');
    const fired: FarmState = {
      ...assigned.state,
      labour: {
        workers: (assigned.state.labour?.workers ?? []).map((worker) =>
          worker.id === 'W-FORE' ? { ...worker, employed: false } : worker,
        ),
        wagesPayableCents: 0,
      },
    };
    const chart = orgChart(fired);
    expect(chart.find((node) => node.workerId === 'W-H')?.managerId).toBe(
      'W-owner',
    );
    expect(() => assertOrgHierarchy(fired)).not.toThrow();
  });

  test('verifying a delegated task records its review outcome', async () => {
    const run = await createRun({ seed: 'delegation-review' });
    const session = createSession(run);
    const hire = await invokeTool(session, 'hire_worker', {
      role: 'field',
      skill: 1,
      hourlyWageCents: 1800,
      noShowProb: 0,
      reliabilityScore: 0.98,
    });
    const workerId = (hire.data as { id: string }).id;
    const assigned = await invokeTool(session, 'assign_task', {
      kind: 'water_round',
      workerId,
      instructionText: 'Run the full water round on F-001 before noon today',
      targetId: 'F-001',
    });
    expect(assigned.code).toBe('OK');
    const taskId = (session.run.state.taskAssignments ?? [])[0]?.id;
    expect(taskId).toBeDefined();
    const verified = await invokeTool(session, 'verify_task', {
      taskId,
      outcome: 'ok',
    });
    expect(verified.code).toBe('OK');
    const task = session.run.state.taskAssignments?.find(
      (entry) => entry.id === taskId,
    );
    expect(task?.status).toBe('verified');
    expect(task?.reviewState).toBe('reviewed_ok');
  });

  test('critical unreviewed lifecycle work fails closed at Night', () => {
    const base = buildStartingState(catalog);
    const night = {
      ...base,
      labour: { workers: [], wagesPayableCents: 0 },
      clock: { ...base.clock, phase: 'night' as const, day: 11 },
      taskAssignments: [
        {
          id: 'TASK-TEST-1',
          kind: 'night_check' as const,
          workerId: 'W-1',
          yearIndex: 0,
          day: 10,
          status: 'accepted' as const,
          assignedBy: 'owner' as const,
        },
      ],
    };
    const next = createLaborSystem().run(night, {
      completedClock: night.clock,
      seed: 'delegation-night',
    });
    expect(next.taskAssignments?.[0]?.status).toBe('failed');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(orgChart).not.toBeAny();
expectTypeOf(createLaborSystem).not.toBeAny();
