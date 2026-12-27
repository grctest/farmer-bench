/** Round 45: per-asset power state and paused-automation skip reason. */
import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../../src/farmbench/index.ts';
import {
  pausedAutomationAssetsForState,
  type AutomationAssetState,
} from '../../src/farmbench/engine/automation-assets.ts';
import { projectAutomationView } from '../../src/farmbench/engine/observe-views.ts';
import { reportGridOutage } from '../../src/farmbench/engine/power-system.ts';
import { buildTurnContext } from '../../src/_elysia/app/src/sessions/observation.ts';
import type { SessionView } from '../../src/_elysia/app/src/protocol.ts';

// @lat: [[unit#Unit test suite#r45-agent3-power-seam]]
const base = await createRun({ seed: 'r45-power-seam' });

const camera: AutomationAssetState = {
  id: 'AUTO-CAM-1',
  kind: 'security_camera',
  installedYearIndex: 0,
  installedDay: 1,
  conditionPct: 100,
};

/** The opening state with one camera installed. */
function assetState() {
  return {
    ...base.state,
    extendedSystems: {
      ...base.state.extendedSystems,
      automationAssets: { assets: [camera] },
    },
  };
}

/** The opening state with one camera and a reported grid outage. */
function outageState() {
  const outage = reportGridOutage(assetState(), 2);
  if (!outage.ok) throw new Error(outage.code);
  return outage.state;
}

function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r45',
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

describe('power seam skip reason', () => {
  test('paused assets carry the Night gate reason', () => {
    const paused = pausedAutomationAssetsForState(outageState());
    expect(paused).toEqual([
      {
        assetId: 'AUTO-CAM-1',
        kind: 'security_camera',
        loadKw: 0.5,
        reason: 'power_unavailable',
      },
    ]);
  });

  test('automation view publishes per-asset powered state', () => {
    expect(projectAutomationView(assetState()).assets[0]?.powered).toBe(true);
    const outage = projectAutomationView(outageState());
    expect(outage.assets[0]?.powered).toBe(false);
  });

  test('observation forwards reason and powered through the desks', async () => {
    const session = createSession(base);
    const outage = outageState();
    const patched = {
      ...session,
      run: { ...session.run, state: outage },
    } as typeof session;
    const context = buildTurnContext({
      session: patched,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const power = context.desks?.infrastructure?.power;
    expect(power?.pausedAutomation[0]).toMatchObject({
      assetId: 'AUTO-CAM-1',
      reason: 'power_unavailable',
    });
    const automation = context.desks?.infrastructure?.automation;
    expect(automation?.assets[0]?.powered).toBe(false);
  });
});
