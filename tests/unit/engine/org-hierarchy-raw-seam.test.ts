/** The org-hierarchy invariant validates the persisted seam, not the healed view. */
import { describe, expect, test } from 'bun:test';
import { assertOrgHierarchy } from '../../../src/farmbench/engine/delegation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { ToolSession } from '../../../src/farmbench/runner/dispatcher.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#org-hierarchy-raw-seam]]
async function hire(
  session: ToolSession,
  role: 'foreman' | 'field',
  skill: number,
  wage: number,
): Promise<string> {
  const result = await invokeTool(session, 'hire_worker', {
    role,
    skill,
    hourlyWageCents: wage,
  });
  if (result.code !== 'OK') throw new Error(`hire failed: ${result.code}`);
  return (result.data as { id: string }).id;
}

function setRawManager(
  session: ToolSession,
  workerId: string,
  managerId: string,
): void {
  const seams = session.run.state.workerSeams as
    | { workerId: string; managerId?: string }[]
    | undefined;
  const seam = seams?.find((candidate) => candidate.workerId === workerId);
  if (seam === undefined) throw new Error(`no seam for ${workerId}`);
  (seam as { managerId?: string }).managerId = managerId;
}

describe('org hierarchy raw seam', () => {
  test('a healthy hired hierarchy passes', async () => {
    const run = await createRun({ seed: 'org-raw-seam-ok' });
    const session = createSession(run);
    const foreman = await hire(session, 'foreman', 1.2, 2600);
    const hand = await hire(session, 'field', 0.8, 1800);
    setRawManager(session, hand, foreman);
    expect(() => assertOrgHierarchy(session.run.state)).not.toThrow();
  });

  test('unknown, self and non-supervising managers are rejected', async () => {
    const run = await createRun({ seed: 'org-raw-seam-bad' });
    const session = createSession(run);
    await hire(session, 'foreman', 1.2, 2600);
    const hand = await hire(session, 'field', 0.8, 1800);
    const other = await hire(session, 'field', 0.8, 1800);

    setRawManager(session, hand, 'W-999');
    expect(() => assertOrgHierarchy(session.run.state)).toThrow(
      /unknown manager/,
    );

    setRawManager(session, hand, hand);
    expect(() => assertOrgHierarchy(session.run.state)).toThrow(
      /manages itself/,
    );

    setRawManager(session, hand, other);
    expect(() => assertOrgHierarchy(session.run.state)).toThrow(
      /not a supervisor/,
    );
  });

  test('raw span of control is enforced', async () => {
    const run = await createRun({ seed: 'org-raw-seam-span' });
    const session = createSession(run);
    const foreman = await hire(session, 'foreman', 1.2, 2600);
    for (let index = 0; index < 6; index += 1) {
      const hand = await hire(session, 'field', 0.7, 1700);
      setRawManager(session, hand, foreman);
    }
    expect(() => assertOrgHierarchy(session.run.state)).toThrow(
      /span of control/,
    );
  });

  test('implicit owner reports are span-checked without a seam', async () => {
    const run = await createRun({ seed: 'org-raw-seam-owner-span' });
    const workers = Array.from({ length: 11 }, (_, index) => ({
      id: `W-IMPLICIT-${index + 1}`,
      role: 'field',
      skill: 1,
      hourlyWageCents: 1_800,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    }));
    const state = {
      ...run.state,
      labour: {
        ...(run.state.labour ?? { wagesPayableCents: 0 }),
        workers,
      },
      workerSeams: [],
    };
    expect(() => assertOrgHierarchy(state)).toThrow(
      /manager W-owner exceeds span of control \(11 > 10\)/,
    );
    expect(() => assertStateInvariants(state)).toThrow(
      /manager W-owner exceeds span of control/,
    );
  });
});
