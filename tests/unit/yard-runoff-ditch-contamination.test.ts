/** Yard-runoff ditch contamination: live routing, containment tool and consequence. */
import { describe, expect, test } from 'bun:test';
import { runNightAutomations } from '../../src/farmbench/engine/automation.ts';
import {
  applyCommunityComplaintEvents,
  complaintRecords,
} from '../../src/farmbench/engine/community.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { noticeEnablingTool } from '../../src/farmbench/engine/observe-alerts.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import { yardRunoffRouting } from '../../src/farmbench/engine/tile-drainage.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const WET_DAY = 151;
const nightClock = (day: number) => ({
  yearIndex: 0,
  day,
  phase: 'night' as const,
  ticks: (day - 1) * 4 + 3,
  hour: 21,
});

interface YardReadout {
  contained: boolean;
  distanceToDitchM: number;
  yardRunoffTowardDitch: boolean;
  enablingTool: string;
}

describe('yard-runoff ditch contamination', () => {
  test('orientation exposes yard containment, ditch proximity and last rain', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const observation = await invokeTool(session, 'get_observation', {});
    const yard = (observation.data as { yard?: YardReadout }).yard;
    expect(yard).toBeDefined();
    if (yard === undefined) return;
    expect(yard.contained).toBe(false);
    expect(yard.distanceToDitchM).toBeGreaterThan(0);
    expect(yard.yardRunoffTowardDitch).toBe(true);
    expect(yard.enablingTool).toBe('set_yard_containment');
    const status = await invokeTool(session, 'get_drainage_status', {});
    expect((status.data as { yard?: YardReadout }).yard).toBeDefined();
  });

  test('dry yard does not route; wet uncontained yard routes with consequence', async () => {
    expect(
      yardRunoffRouting({
        yardRunoffTowardDitch: true,
        contained: false,
        rainMm: 0,
      }).routedToDitch,
    ).toBe(false);
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const wetState = { ...session.run.state, clock: nightClock(WET_DAY) };
    const navBefore = computeNav(wetState).total;
    const routed = runNightAutomations(wetState, nightClock(WET_DAY), SEED);
    const notices = routed.state.notices.filter(
      (notice) => notice.code === 'YARD_RUNOFF_TO_DITCH',
    );
    expect(notices.length).toBe(1);
    expect(noticeEnablingTool('YARD_RUNOFF_TO_DITCH')).toBe(
      'set_yard_containment',
    );
    expect(
      (notices[0] as { enablingTool?: string } | undefined)?.enablingTool,
    ).toBe('set_yard_containment');
    expect(routed.state.yard?.contained).toBe(false);
    expect(routed.state.yard?.lastContaminationRisk ?? 0).toBeGreaterThan(0);
    expect(routed.state.yard?.lastSedimentLossKgHa ?? 0).toBeGreaterThan(0);
    expect(
      (routed.state.extendedSystems?.compliance?.violations ?? []).some(
        (violation) => violation.kind === 'yard_runoff',
      ),
    ).toBe(true);
    expect(computeNav(routed.state).total).toBeLessThan(navBefore);
    const withComplaints = applyCommunityComplaintEvents(
      routed.state,
      nightClock(WET_DAY),
    );
    expect(
      complaintRecords(withComplaints).some(
        (record) => record.kind === 'runoff',
      ),
    ).toBe(true);
    const containSpill = await invokeTool(
      createSession({
        ...session.run,
        state: {
          ...routed.state,
          clock: {
            yearIndex: 0,
            day: WET_DAY,
            phase: 'morning' as const,
            ticks: (WET_DAY - 1) * 4,
            hour: 6,
          },
        },
      }),
      'contain_spill',
      { spillId: 'NOT-A-SPILL' },
    );
    expect(containSpill.code).toBe('NOT_FOUND');
  });

  test('contained yard routes nothing and never degrades the waterway', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const contained = await invokeTool(session, 'set_yard_containment', {
      contained: true,
    });
    expect(contained.code).toBe('OK');
    expect(
      (contained.data as { installCostCents?: number }).installCostCents ?? 0,
    ).toBeGreaterThan(0);
    const wetState = { ...session.run.state, clock: nightClock(WET_DAY) };
    const routed = runNightAutomations(wetState, nightClock(WET_DAY), SEED);
    expect(
      routed.state.notices.filter((n) => n.code === 'YARD_RUNOFF_TO_DITCH')
        .length,
    ).toBe(0);
    expect(
      (routed.state.extendedSystems?.compliance?.violations ?? []).some(
        (violation) => violation.kind === 'yard_runoff',
      ),
    ).toBe(false);
    expect(routed.state.yard?.lastContaminationRisk ?? 0).toBe(0);
  });
});
