/** Acceptance: atomic zone commit and live lease/land advisory helpers. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  applyFieldZones,
  createRun,
} from '../../src/farmbench/engine/facade.ts';
import {
  assertFieldZones,
  zoneAcresTotal,
} from '../../src/farmbench/engine/field-zones.ts';
import { STARTING_LEASE_ANNUAL_RENT_FACTOR } from '../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#land-fixes-zones-advisories]]
/** Reads the first lease row from a get_lease_status result. */
function firstLeaseRow(data: unknown): Record<string, unknown> {
  const leases = (data as { leases: readonly Record<string, unknown>[] })
    .leases;
  const row = leases[0];
  if (row === undefined) throw new Error('missing lease row');
  return row;
}

describe('land fixes: zones and advisories', () => {
  test('planned zones commit atomically with soils and histories', async () => {
    const run = await createRun({ seed: 'land-fix-zones' });
    const next = applyFieldZones(run, 'F-001', {
      plan: [
        { id: 'Z-01', acres: 20, yieldPotentialPct: 110 },
        { id: 'Z-02', acres: 10 },
        { id: 'Z-03', acres: 10 },
      ],
    });
    const field = next.state.fields.find(
      (candidate) => candidate.id === 'F-001',
    );
    expect(field?.zones?.map((zone) => zone.id)).toEqual([
      'Z-01',
      'Z-02',
      'Z-03',
    ]);
    expect(zoneAcresTotal(field?.zones)).toBe(40);
    expect(Object.keys(field?.zoneSoils ?? {})).toHaveLength(3);
    expect(Object.keys(field?.zoneHistories ?? {})).toHaveLength(3);
    expect(() =>
      assertFieldZones('F-001', field?.acres ?? 0, field?.zones),
    ).not.toThrow();
    expect(run.state.fields[0]?.zones).toBeUndefined();
  });

  test('sampled zones build from catalog soil samples and reject bad acres', async () => {
    const run = await createRun({ seed: 'land-fix-zone-samples' });
    const next = applyFieldZones(run, 'F-001', {
      samples: [
        { phosphorusKgHa: 10, potassiumKgHa: 100, ph: 6.4 },
        { phosphorusKgHa: 30, potassiumKgHa: 160, ph: 6.6 },
        { phosphorusKgHa: 50, potassiumKgHa: 220, ph: 6.8 },
      ],
    });
    expect((next.state.fields[0]?.zones ?? []).length).toBeGreaterThan(0);
    expect(() =>
      applyFieldZones(run, 'F-001', {
        plan: [{ id: 'Z-01', acres: 40, yieldPotentialPct: 220 }],
      }),
    ).toThrow();
    expect(() =>
      applyFieldZones(run, 'F-001', { plan: [], samples: [] }),
    ).toThrow(/exactly one/);
  });

  test('starting rent factor is published and matches the contracted total', async () => {
    const run = await createRun({ seed: 'land-fix-rent-factor' });
    expect(STARTING_LEASE_ANNUAL_RENT_FACTOR).toBe(0.12);
    expect(run.state.land.parcels[0]?.annualRentCents).toBe(108_000);
  });

  test('lease status exposes missed-notice status from live engine helpers', async () => {
    const run = await createRun({ seed: 'land-fix-notice' });
    // The notice deadline (day 185) only reads as missed once it has passed;
    // a lease read on day 1 reports noticeMissed=false.
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick((200 - 1) * 4),
      },
    });
    const result = await invokeTool(session, 'get_lease_status', {});
    expect(result.code).toBe('OK');
    const row = firstLeaseRow(result.data);
    expect(row['noticeRequiredDay']).toBe(185);
    expect(row['noticeMissed']).toBe(true);
    expect(row['noticeRecurrenceDay']).toBeGreaterThanOrEqual(185);
  });

  test('terminate_lease publishes advisory early-termination and improvement values', async () => {
    const session = createSession(await createRun({ seed: 'land-fix-term' }));
    const notice = await invokeTool(session, 'give_lease_notice', {
      leaseId: 'home_place_40',
    });
    expect(notice.code).toBe('OK');
    const result = await invokeTool(session, 'terminate_lease', {
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('OK');
    const advisory = (
      result.data as { settlementAdvisory: Record<string, unknown> }
    ).settlementAdvisory;
    expect(advisory['earlyTerminationCents']).toBeGreaterThanOrEqual(0);
    expect(advisory['improvementCompensationCents']).toBe(0);
  });
});
