/** Remaining real-farm assets: infrastructure, disaster aid and ownership transfer. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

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
        kind: 'culvert',
        fieldId: 'F-001',
        conditionPct: 20,
        repairCostCents: 50_000,
      },
    );
    expect(registered.code).toBe('OK');
    const assetId = (registered.data as { id: string }).id;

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
    ).toBe(20);

    const repaired = await invokeTool(session, 'repair_infrastructure_asset', {
      assetId,
    });
    expect(repaired.code).toBe('OK');
    const status = await invokeTool(session, 'get_infrastructure_status', {});
    expect(status.data).toMatchObject([
      { id: assetId, conditionPct: 100, failed: false },
    ]);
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

    const approved = await invokeTool(session, 'claim_disaster_aid', {
      kind: 'feed',
      eventId: 'drought',
      lossDay: 100,
      reportedDay: 120,
      acres: 40,
      filedDocuments: ['feed_inventory', 'loss_evidence'],
    });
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

describe('deeper succession', () => {
  test('transfers owned parcels after a succession plan is filed', async () => {
    const session = await morningState('succession-transfer');
    const planned = await invokeTool(session, 'plan_succession', {
      kind: 'retirement',
      successor: 'family-manager',
      estateCostCents: 50_000,
    });
    expect(planned.code).toBe('OK');
    const transferred = await invokeTool(session, 'transfer_farm_ownership', {
      successorId: 'family-manager',
      kind: 'retirement',
      estateCostCents: 50_000,
    });
    expect(transferred.code).toBe('OK');
    expect(transferred.data).toMatchObject({ successorId: 'family-manager' });
    expect(
      (transferred.data as { transferredParcelIds: readonly string[] })
        .transferredParcelIds.length,
    ).toBeGreaterThan(0);
    expect(session.run.state.succession?.successorId).toBe('family-manager');
  });
});
