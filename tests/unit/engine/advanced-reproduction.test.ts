/** Advanced reproduction: timed AI, embryo transfer and night resolution. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advancedReproductionAlerts,
  advanceReproductionNight,
  isSyncProtocolId,
  scheduleSyncProtocol,
  transferEmbryo,
} from '../../../src/farmbench/engine/advanced-reproduction.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const HERD = 'H-001';
const SEED = 'repro-tests';

function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === HERD
        ? { ...herd, speciesId: 'dairy_cow', daysSinceBirth: 500 }
        : herd,
    ),
  };
}

// @lat: [[unit-engine#Advanced reproduction]]
describe('advanced reproduction', () => {
  test('sync protocol ids are a closed vocabulary', () => {
    expect(isSyncProtocolId('ovsynch')).toBe(true);
    expect(isSyncProtocolId('dragon')).toBe(false);
  });

  test('scheduling is species-gated, paid and bounded', () => {
    const state = buildStartingState(catalog);
    expect(scheduleSyncProtocol(state, HERD, 'ovsynch', state.clock)).toEqual({
      ok: false,
      code: 'WRONG_SPECIES',
    });
    const ready = base();
    const cashBefore = ready.finance.cashCents;
    const scheduled = scheduleSyncProtocol(ready, HERD, 'ovsynch', ready.clock);
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    expect(scheduled.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      scheduled.state.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols,
    ).toHaveLength(1);
    expect(
      scheduleSyncProtocol(scheduled.state, HERD, 'ovsynch', ready.clock),
    ).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
    expect(() => assertStateInvariants(scheduled.state)).not.toThrow();
  });

  test('scheduling respects the same readiness floor as the breed action', () => {
    const young = {
      ...base(),
      livestock: base().livestock.map((herd) =>
        herd.id === HERD
          ? { ...herd, daysSinceBirth: 10, conditionScore: 1 }
          : herd,
      ),
    };
    expect(scheduleSyncProtocol(young, HERD, 'ovsynch', young.clock)).toEqual({
      ok: false,
      code: 'BREEDING_NOT_READY',
    });
    const bred = {
      ...base(),
      livestock: base().livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              breeding: {
                status: 'bred' as const,
                daysBred: 10,
                species: 'cow' as const,
              },
            }
          : herd,
      ),
    };
    expect(scheduleSyncProtocol(bred, HERD, 'ovsynch', bred.clock)).toEqual({
      ok: false,
      code: 'BREEDING_NOT_READY',
    });
  });

  test('timed AI ordinals cross crop-year boundaries with stable field-year ids', () => {
    const ready = base();
    const late = {
      ...ready,
      clock: { ...ready.clock, yearIndex: 0, day: 360 },
    };
    const scheduled = scheduleSyncProtocol(late, HERD, 'ovsynch', late.clock);
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const protocol = scheduled.state.livestock.find((h) => h.id === HERD)
      ?.advancedReproduction?.protocols[0];
    expect(protocol?.aiYearIndex).toBe(1);
    expect(protocol?.aiDay).toBe(5);
    expect(protocol?.id).toBe(`SYNC-${HERD}-Y0-1`);

    const early = scheduleSyncProtocol(ready, HERD, 'ovsynch', ready.clock);
    expect(early.ok).toBe(true);
    if (!early.ok) throw new TypeError('schedule failed');
    expect(
      early.state.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0]?.id,
    ).toBe(protocol?.id);

    const before = advanceReproductionNight(
      scheduled.state,
      { ...scheduled.state.clock, yearIndex: 1, day: 4 },
      SEED,
    );
    expect(
      before.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0]?.completed,
    ).toBe(false);
    const after = advanceReproductionNight(
      before,
      { ...before.clock, yearIndex: 1, day: 5 },
      SEED,
    );
    expect(
      after.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0]?.completed,
    ).toBe(true);
  });

  test('timed AI resolves exactly once at Night', () => {
    const scheduled = scheduleSyncProtocol(
      base(),
      HERD,
      'ovsynch',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const clock = { ...scheduled.state.clock, day: 20 };
    const due = { ...scheduled.state, clock };
    expect(advancedReproductionAlerts(due)).toHaveLength(1);
    expect(
      buildObservation(due).alerts.some((a) => a.id.startsWith('repro:')),
    ).toBe(true);
    const after = advanceReproductionNight(due, clock, SEED);
    const again = advanceReproductionNight(after, clock, SEED);
    const protocol = again.livestock.find((h) => h.id === HERD)
      ?.advancedReproduction?.protocols[0];
    expect(protocol?.completed).toBe(true);
    expect(advancedReproductionAlerts(again)).toHaveLength(0);
    expect(
      again.livestock.find((h) => h.id === HERD)?.advancedReproduction
        ?.protocols[0],
    ).toEqual(protocol);
  });

  test('embryo transfer requires a compatible recipient and is seeded', () => {
    const state = base();
    const donor = state.livestock[0];
    if (donor === undefined) throw new TypeError('no donor');
    const withRecipient: FarmState = {
      ...state,
      livestock: [
        ...state.livestock,
        (() => {
          const recipient: Record<string, unknown> = { ...donor, id: 'H-002' };
          delete recipient['advancedReproduction'];
          delete recipient['breeding'];
          return recipient as unknown as typeof donor;
        })(),
      ],
    };
    expect(
      transferEmbryo(withRecipient, HERD, 'W-owner', withRecipient.clock, SEED),
    ).toEqual({
      ok: false,
      code: 'UNKNOWN_HERD',
    });
    const done = transferEmbryo(
      withRecipient,
      HERD,
      'H-002',
      withRecipient.clock,
      SEED,
    );
    expect(done.ok).toBe(true);
    if (!done.ok) throw new TypeError('transfer failed');
    const recipient = done.state.livestock.find((h) => h.id === 'H-002');
    expect(recipient?.advancedReproduction?.transfers).toHaveLength(1);
    expect(() => assertStateInvariants(done.state)).not.toThrow();
  });

  test('invariants reject malformed protocols', () => {
    const scheduled = scheduleSyncProtocol(
      base(),
      HERD,
      'ovsynch',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const invalid = {
      ...scheduled.state,
      livestock: scheduled.state.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              advancedReproduction: {
                protocols: [
                  {
                    ...herd.advancedReproduction?.protocols[0],
                    protocolId: 'dragon',
                  },
                ],
                transfers: [],
              },
            }
          : herd,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('reproduction tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'repro-tools' });
    const session = createSession(run);
    const status = await invokeTool(
      session,
      'get_advanced_reproduction_status',
      {},
    );
    expect(status.code).toBe('OK');
    // An unknown herd is a specific refusal, and a scoped read pages.
    const unknown = await invokeTool(
      session,
      'get_advanced_reproduction_status',
      { herdId: 'NO-SUCH' },
    );
    expect(unknown.code).toBe('NOT_FOUND');
    expect(unknown.data).toMatchObject({
      herdId: 'NO-SUCH',
      rawCode: 'UNKNOWN_ID',
    });
    const scoped = await invokeTool(
      session,
      'get_advanced_reproduction_status',
      { herdId: HERD, limit: 1 },
    );
    expect(scoped.code).toBe('OK');
    const scopedData = scoped.data as {
      herds: readonly { herdId: string }[];
      total: number;
      cursor: number;
      limit: number;
      nextCursor: number | null;
    };
    expect(scopedData.limit).toBe(1);
    expect(scopedData.cursor).toBe(0);
    expect(scopedData.herds.every((row) => row.herdId === HERD)).toBe(true);
    expect(scopedData.nextCursor).toBe(
      scopedData.total > 1 ? 1 : null,
    );
    const bad = await invokeTool(session, 'schedule_sync_protocol', {
      herdId: HERD,
      protocolId: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(scheduleSyncProtocol).not.toBeAny();
expectTypeOf(advanceReproductionNight).not.toBeAny();
expectTypeOf(transferEmbryo).not.toBeAny();
