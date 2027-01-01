/** Regression coverage for the readiness-blind-spot farmer findings (F1..F9). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';

const catalog = await loadCatalogBundle();

interface CareReasonRow {
  reason: string;
  task: string;
  dueDay?: number;
  dueToday?: boolean;
}

interface HerdCareRow {
  herdId: string;
  due: string[];
  reasons?: CareReasonRow[];
  blockedCapabilities?: string[];
  alternatives?: string[];
  presentBecause?: string[];
}

interface CrewRow {
  workerId: string;
  qualifiedCareTasks?: string[];
}

interface ObservationView {
  readiness: { herdCare: HerdCareRow[]; crew: CrewRow[] };
  herds: { id: string; feedReserveKg?: number }[];
}

function herdRow(observation: unknown, herdId: string): HerdCareRow {
  const view = observation as ObservationView;
  const row = view.readiness.herdCare.find(
    (candidate) => candidate.herdId === herdId,
  );
  if (row === undefined) throw new Error(`missing herd-care row ${herdId}`);
  return row;
}

describe('F1 readiness reasons are accepted husbandry_task aliases', () => {
  test('care-due reason codes resolve straight into husbandry_task', async () => {
    const run = await createRun({ seed: '1', catalog });
    const { createSession, invokeTool } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const session = createSession(run);
    for (const reason of ['feed_reserve_empty', 'pen_cleaning_due']) {
      const result = await invokeTool(session, 'husbandry_task', {
        herdId: 'H-001',
        task: reason,
      });
      expect(result.code).toBe('OK');
    }
  });
});

describe('F3 blocked capabilities surface alternatives pre-call', () => {
  test('missing water_system names repair_infrastructure_asset on the row', async () => {
    const run = await createRun({ seed: '1', catalog });
    const { buildObservation } = await import(
      '../../../src/farmbench/engine/observe.ts'
    );
    const base = run.state as unknown as {
      structures: { id: string }[];
      livestock: unknown[];
    } & Record<string, unknown>;
    const blocked = {
      ...base,
      structures: base.structures.filter(
        (structure) => structure.id !== 'water_system',
      ),
    };
    const observation = buildObservation(blocked as never);
    const row = herdRow(observation, 'H-001');
    expect(row.blockedCapabilities).toContain('water_system');
    expect(row.alternatives).toContain('repair_infrastructure_asset');
  });
});

describe('F4 reserve lead time and top-up', () => {
  test('a partial reserve below the day need raises feed_reserve_low', async () => {
    const run = await createRun({ seed: '1', catalog });
    const { buildObservation } = await import(
      '../../../src/farmbench/engine/observe.ts'
    );
    const base = run.state as unknown as {
      livestock: Record<string, unknown>[];
    } & Record<string, unknown>;
    const herd = {
      ...base.livestock[0],
      feedReserveKg: 1,
      waterReserveL: 999,
      care: { lastFedYearIndex: 0, lastFedDay: 1, recentTasks: [] },
    };
    const crafted = { ...base, livestock: [herd, ...base.livestock.slice(1)] };
    const observation = buildObservation(crafted as never);
    const row = herdRow(observation, String(herd.id));
    expect(row.due).toContain('feed_reserve_low');
    expect(
      row.reasons?.find((entry) => entry.reason === 'feed_reserve_low')?.task,
    ).toBe('feed');
  });

  test('feeding tops the reserve up to the day need', async () => {
    const run = await createRun({ seed: '1', catalog });
    const { createSession, invokeTool } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const { herdCareNeed } = await import(
      '../../../src/farmbench/engine/care-need.ts'
    );
    const session = createSession(run);
    await invokeTool(session, 'husbandry_task', {
      herdId: 'H-001',
      task: 'feed',
    });
    const observed = await invokeTool(session, 'get_observation', {});
    const view = observed.data as unknown as ObservationView;
    const herd = view.herds.find((candidate) => candidate.id === 'H-001');
    const state = run.state;
    const need = herdCareNeed(state, state.livestock[0]!);
    expect(herd?.feedReserveKg ?? 0).toBeGreaterThanOrEqual(need.feedKg);
  });
});

describe('F5 one chore per resolved task', () => {
  test('feed + feed_reserve_empty collapse to a single reason row', async () => {
    const run = await createRun({ seed: '1', catalog });
    const { buildObservation } = await import(
      '../../../src/farmbench/engine/observe.ts'
    );
    const base = run.state as unknown as {
      clock: Record<string, unknown>;
      livestock: Record<string, unknown>[];
    } & Record<string, unknown>;
    const herd = {
      ...base.livestock[0],
      feedReserveKg: 0,
      waterReserveL: 0,
      care: {
        lastFedYearIndex: 0,
        lastFedDay: 1,
        lastWaterCheckYearIndex: 0,
        lastWaterCheckDay: 1,
        lastBeddingYearIndex: 0,
        lastBeddingDay: 1,
        recentTasks: [],
      },
    };
    const crafted = {
      ...base,
      clock: { ...base.clock, day: 20, yearIndex: 0 },
      livestock: [herd, ...base.livestock.slice(1)],
    };
    const observation = buildObservation(crafted as never);
    const row = herdRow(observation, String(herd.id));
    expect(row.due.filter((reason) => reason === 'feed')).toHaveLength(1);
    expect(row.reasons?.filter((entry) => entry.task === 'feed')).toHaveLength(
      1,
    );
  });
});

describe('F6 crew readiness links qualified care chores', () => {
  test('a hired operator lists the care chores their skill qualifies', async () => {
    const run = await createRun({ seed: '1', catalog });
    const { createSession, invokeTool } = await import(
      '../../../src/farmbench/runner/dispatcher.ts'
    );
    const session = createSession(run);
    await invokeTool(session, 'hire_worker', {
      workerId: 'W-1',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 1800,
    });
    const observed = await invokeTool(session, 'get_observation', {});
    const view = observed.data as unknown as ObservationView;
    const crew = view.readiness.crew.find(
      (candidate) => candidate.workerId === 'W-1',
    );
    expect(crew?.qualifiedCareTasks).toContain('feed');
    expect(crew?.qualifiedCareTasks).not.toContain('inspect');
  });
});

describe('F7 care alerts point at the chore tool', () => {
  test('care notice codes resolve to husbandry_task', async () => {
    const { noticeEnablingTool } = await import(
      '../../../src/farmbench/engine/observe-alerts.ts'
    );
    expect(noticeEnablingTool('CARE_OVERDUE')).toBe('husbandry_task');
    expect(noticeEnablingTool('HUSBANDRY_DISCIPLINE')).toBe('husbandry_task');
    expect(noticeEnablingTool('HERD_HUNGER_THIRST')).toBe('husbandry_task');
  });
});

describe('F8 husbandry_task schema enumerates the chore vocabulary', () => {
  test('task schema carries the CARE_TASKS ids and reason aliases', async () => {
    const { exportToolSchemas } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const schema = exportToolSchemas().find(
      (candidate) => candidate.name === 'husbandry_task',
    );
    const properties = schema?.inputSchema['properties'] as Record<
      string,
      { enum?: string[] }
    >;
    const allowed = properties['task']?.enum ?? [];
    expect(allowed).toContain('pen_cleaning');
    expect(allowed).toContain('pond');
    expect(allowed).toContain('feed_reserve_empty');
    expect(schema?.description).toContain('pond');
  });
});

describe('F9 a reason-less herd-care row states why it is present', () => {
  test('low health and disease fill presentBecause while due is empty', async () => {
    const run = await createRun({ seed: '1', catalog });
    const { buildObservation } = await import(
      '../../../src/farmbench/engine/observe.ts'
    );
    const base = run.state as unknown as {
      clock: { day: number };
      livestock: Record<string, unknown>[];
    } & Record<string, unknown>;
    const herd = {
      ...base.livestock[0],
      healthPct: 50,
      feedReserveKg: 99,
      waterReserveL: 99,
      disease: {
        pathogen: 'respiratory',
        severity: 0.5,
        daysRemaining: 5,
        quarantined: false,
      },
      care: {
        lastBeddingYearIndex: 0,
        lastBeddingDay: base.clock.day,
        recentTasks: [],
      },
    };
    const crafted = { ...base, livestock: [herd, ...base.livestock.slice(1)] };
    const observation = buildObservation(crafted as never);
    const row = herdRow(observation, String(herd.id));
    expect(row.due).toEqual([]);
    expect(row.presentBecause).toContain('health_below_70');
    expect(row.presentBecause).toContain('disease');
  });
});
