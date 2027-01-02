/** Remaining real-farm assets: infrastructure, disaster aid and ownership transfer. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#remaining-tasks]]
/** Creates a morning session with a deterministic run. */
async function morningState(seed: string) {
  const run = await createRun({ seed });
  return createSession(run);
}

/** Adds a catalog event to the run state for disaster-aid linkage tests. */
function withEvent(state: FarmState, eventId: string): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EV-${eventId}`,
        eventId,
        name: eventId,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 10_000,
        severity: 'medium',
        affectedSystems: ['agronomy'],
      } as FarmState['events'][number],
    ],
  };
}

describe('infrastructure asset lifecycle', () => {
  test('registers, inspects and repairs a culvert', async () => {
    const session = await morningState('infra-lifecycle');
    const registered = await invokeTool(
      session,
      'register_infrastructure_asset',
      {
        assetId: 'A-CULVERT',
        kind: 'culvert',
        fieldId: 'F-001',
      },
    );
    expect(registered.code).toBe('OK');
    expect(registered.data).toMatchObject({
      id: 'A-CULVERT',
      conditionPct: 100,
      repairCostCents: 15_000,
      ignoredArgs: [],
    });
    const assetId = (registered.data as { id: string }).id;

    // An on-time inspection of a healthy culvert passes with no condition loss.
    const inspected = await invokeTool(
      session,
      'inspect_infrastructure_asset',
      {
        assetId,
      },
    );
    expect(inspected.code).toBe('OK');
    expect(
      (inspected.data as { asset: { conditionPct: number } }).asset
        .conditionPct,
    ).toBe(100);

    // Seed a failed culvert so the dispatcher repair path is exercised without
    // running a full year of ticks.
    const before = session.run.state;
    const failedAssets = (
      before.extendedSystems?.infrastructure?.assets ?? []
    ).map((asset) =>
      asset.id === assetId
        ? {
            ...asset,
            conditionPct: 85,
            failed: true,
            failedYearIndex: before.clock.yearIndex,
            failedDay: before.clock.day,
          }
        : asset,
    );
    session.run = {
      ...session.run,
      state: {
        ...before,
        extendedSystems: {
          ...before.extendedSystems,
          infrastructure: {
            ...before.extendedSystems?.infrastructure,
            assets: failedAssets,
          },
        },
      },
    };

    const repaired = await invokeTool(session, 'repair_infrastructure_asset', {
      assetId,
    });
    expect(repaired.code).toBe('OK');
    const status = await invokeTool(session, 'get_infrastructure_status', {});
    expect(status.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: assetId,
          conditionPct: 100,
          failed: false,
        }),
      ]),
    );
  });
});

describe('event-linked disaster aid', () => {
  test('30-day notice, documents and event linkage gate payment', async () => {
    const session = await morningState('disaster-aid');
    session.run = {
      ...session.run,
      state: withEvent(session.run.state, 'drought'),
    };
    const denied = await invokeTool(session, 'claim_disaster_aid', {
      kind: 'feed',
      eventId: 'drought',
      lossDay: 100,
      reportedDay: 140,
      acres: 40,
      filedDocuments: ['feed_inventory', 'loss_evidence'],
    });
    expect(denied.code).toBe('DEADLINE_PASSED');

    const timelyClaim = {
      kind: 'feed',
      eventId: 'drought',
      lossDay: 100,
      reportedDay: 120,
      acres: 40,
      filedDocuments: ['feed_inventory', 'loss_evidence'],
    };
    const gated = await invokeTool(session, 'claim_disaster_aid', timelyClaim);
    expect(gated.code).toBe('DISASTER_PREREQUISITE_MISSING');
    expect((gated.data as { enablingTool: string }).enablingTool).toBe(
      'file_acreage_report',
    );
    expect(
      (
        gated.data as {
          missing: readonly { enablingTool: string }[];
        }
      ).missing.map((item) => item.enablingTool),
    ).toEqual(['file_acreage_report', 'enroll_insurance']);

    const acreage = await invokeTool(session, 'file_acreage_report', {
      crop: 'corn',
      filedAcres: 40,
    });
    expect(acreage.code).toBe('OK');
    const stillGated = await invokeTool(
      session,
      'claim_disaster_aid',
      timelyClaim,
    );
    expect(stillGated.code).toBe('DISASTER_PREREQUISITE_MISSING');
    expect((stillGated.data as { enablingTool: string }).enablingTool).toBe(
      'enroll_insurance',
    );

    const insured = await invokeTool(session, 'enroll_insurance', {
      crop: 'corn',
      coverageLevel: 0.8,
      insuredAcres: 40,
    });
    expect(insured.code).toBe('OK');

    const approved = await invokeTool(
      session,
      'claim_disaster_aid',
      timelyClaim,
    );
    expect(approved.code).toBe('OK');
    expect(approved.data).toMatchObject({ kind: 'feed', acres: 40 });
    expect(
      (approved.data as { paymentCents: number }).paymentCents,
    ).toBeGreaterThan(0);
  });

  test('unlinked events are rejected', async () => {
    const session = await morningState('disaster-aid-unlinked');
    const rejected = await invokeTool(session, 'claim_disaster_aid', {
      kind: 'grazing',
      eventId: 'not-a-real-event',
      lossDay: 100,
      reportedDay: 110,
      acres: 20,
      filedDocuments: ['pasture_records', 'loss_evidence'],
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
  });
});
