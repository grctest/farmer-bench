/** Agent-readiness v6 worker-safety/PPE farmer regressions (F-01..F-08). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { SAFETY_INSPECTION_COST_CENTS } from '../../src/farmbench/engine/safety.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

describe('v6 worker-safety/PPE farmer', () => {
  test('F-03 get_safety_status surfaces bin notices and claims', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      notices: [
        ...base.notices,
        {
          id: 'NOTICE-BIN-DENIED',
          day: base.clock.day,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          code: 'BIN_ENTRY_DENIED',
          message: 'denied',
        },
        {
          id: 'NOTICE-BIN-LOSS',
          day: base.clock.day,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          code: 'BIN_DUST_FIRE_LOSS',
          message: 'loss',
        },
      ],
    };
    const result = tool('get_safety_status').invoke(state, {});
    const notices = (
      result.data as { recentNotices: { code: string }[] }
    ).recentNotices.map((notice) => notice.code);
    expect(notices).toContain('BIN_ENTRY_DENIED');
    expect(notices).toContain('BIN_DUST_FIRE_LOSS');
  });

  test('F-04/F-07 inspection status is disclosed and booking is per-year', () => {
    const base = buildStartingState(catalog);
    const cashBefore = base.finance.cashCents;
    const first = tool('schedule_safety_inspection').invoke(base, {
      dueDay: 10,
    });
    expect(first.code).toBe('OK');
    expect(first.data).toMatchObject({
      itemId: 'SAFETY-INSPECT-0-10',
      booked: true,
      costCents: SAFETY_INSPECTION_COST_CENTS,
    });
    const afterFirst = first.state;
    const itemId = (first.data as { itemId: string }).itemId;
    const statusBooked = tool('get_safety_status').invoke(afterFirst, {});
    expect(
      (statusBooked.data as { inspection: { pendingItemId: string } })
        .inspection.pendingItemId,
    ).toBe(itemId);

    const second = tool('schedule_safety_inspection').invoke(afterFirst, {
      dueDay: 20,
    });
    expect(second.data).toMatchObject({
      itemId,
      booked: false,
      costCents: 0,
    });
    expect(second.state.finance.cashCents).toBe(
      cashBefore - SAFETY_INSPECTION_COST_CENTS,
    );
    expect(
      second.state.scheduled.filter(
        (item) => item.kind === 'safety_inspection',
      ),
    ).toHaveLength(1);

    const completed = tool('complete_safety_inspection').invoke(afterFirst, {
      itemId,
    });
    expect(completed.code).toBe('OK');
    const statusDone = tool('get_safety_status').invoke(completed.state, {});
    expect(
      (
        statusDone.data as {
          inspection: {
            due: boolean;
            completedThisYear: boolean;
            bookingTool: string;
            completingTool: string;
          };
        }
      ).inspection,
    ).toMatchObject({
      due: false,
      completedThisYear: true,
      bookingTool: 'schedule_safety_inspection',
      completingTool: 'complete_safety_inspection',
    });

    const rebook = tool('schedule_safety_inspection').invoke(completed.state, {
      dueDay: 30,
    });
    expect(rebook.data).toMatchObject({ booked: false, costCents: 0 });
    expect(rebook.state.finance.cashCents).toBe(
      cashBefore - SAFETY_INSPECTION_COST_CENTS,
    );
  });

  test('F-06 manage_workforce hire respects the external-labor policy', async () => {
    const run = await createRun({ seed: 'v6-worker-safety' });
    const soloRun = {
      ...run,
      state: {
        ...run.state,
        runConfig: { ...run.state.runConfig, allowExternalLabor: false },
      },
    };
    const solo = createSession(soloRun);
    const hire = await invokeTool(solo, 'manage_workforce', {
      action: 'hire',
    });
    expect(hire.code).toBe('EXTERNAL_LABOR_DISABLED');
    expect(solo.run.state.labour?.workers ?? []).toHaveLength(0);

    const allowed = createSession(run);
    const hired = await invokeTool(allowed, 'manage_workforce', {
      action: 'hire',
    });
    expect(hired.code).toBe('OK');
  });

  test('F-08 bin_entry description matches safe denial behaviour', () => {
    const description = tool('bin_entry').description ?? '';
    expect(description).not.toContain('records a safety incident');
    expect(description).toContain('BIN_ENTRY_DENIED');
  });
});
