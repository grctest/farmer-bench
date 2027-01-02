/** Targeted regressions for the nuisance-complaint-farmer environmental audit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyCommunityComplaintEvents,
  communityObservationBlock,
  communityReport,
  MAX_CAUSAL_COMPLAINTS_PER_KIND_PER_SEASON,
  nearestDriftExposedNeighbour,
  nearestSensitiveNeighbour,
} from '../../../src/farmbench/engine/community.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#nuisance-complaint-remediation]]
const catalog = await loadCatalogBundle();
const SEED = '1';

async function seedRun(): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  return run.state;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

describe('F1 - completed work orders do not raise noise complaints', () => {
  test('a complete harvest order stays quiet while a queued one complains', async () => {
    const base = await seedRun();
    const night = { ...base.clock, phase: 'night' as const };
    const order = {
      id: 'WO-COMPLETE',
      operation: 'harvest',
      status: 'complete',
    };
    const quiet = {
      ...base,
      workOrders: [order],
    } as Parameters<typeof applyCommunityComplaintEvents>[0];
    const quietNext = applyCommunityComplaintEvents(quiet, night);
    expect(
      quietNext.notices?.some((notice) => notice.code === 'COMPLAINT_NOISE'),
    ).toBe(false);

    const loud = {
      ...base,
      workOrders: [{ ...order, status: 'queued' }],
    } as Parameters<typeof applyCommunityComplaintEvents>[0];
    const loudNext = applyCommunityComplaintEvents(loud, night);
    expect(
      loudNext.notices?.some((notice) => notice.code === 'COMPLAINT_NOISE'),
    ).toBe(true);
  });
});

describe('F2/F5 - kind-aware targets and drift-exposed farms', () => {
  test('drift targets the crop-matched farm instead of the water body', async () => {
    const base = await seedRun();
    const night = { ...base.clock, phase: 'night' as const };
    const withSprayViolation = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        compliance: {
          ...base.extendedSystems?.compliance,
          violations: [{ kind: 'spray_offlabel' }],
        },
      },
    } as Parameters<typeof applyCommunityComplaintEvents>[0];
    const next = applyCommunityComplaintEvents(withSprayViolation, night);
    const notice = next.notices?.find(
      (candidate) => candidate.code === 'COMPLAINT_DRIFT',
    );
    expect(notice?.neighbourId).toBe('neighbour-hansen');
  });

  test('catalog noise events target the town, not neighbour zero', async () => {
    const base = await seedRun();
    const clock = base.clock;
    const withEvent = {
      ...base,
      events: [
        {
          id: 'EV-NOISE',
          eventId: 'neighbour_noise_complaint',
          startTick: clock.ticks,
          expiresAtTick: clock.ticks + 4,
          severity: 'low' as const,
        },
      ],
    } as Parameters<typeof applyCommunityComplaintEvents>[0];
    const next = applyCommunityComplaintEvents(withEvent, clock);
    const notice = next.notices?.find(
      (candidate) => candidate.code === 'COMMUNITY_COMPLAINT',
    );
    expect(notice?.neighbourId).toBe('neighbour-town');
  });

  test('the adjacent corn farm is a drift-exposed candidate', async () => {
    const base = await seedRun();
    const onlyHansen = {
      ...base,
      neighbours: (base.neighbours ?? []).filter(
        (neighbour) => neighbour.id === 'neighbour-hansen',
      ),
    };
    expect(nearestSensitiveNeighbour(onlyHansen)?.id).toBe('neighbour-hansen');
    expect(nearestDriftExposedNeighbour(onlyHansen)?.id).toBe(
      'neighbour-hansen',
    );
  });
});

describe('F3/F4 - reachable handles for complaint answers and reputation', () => {
  test('respond_to_complaint accepts complaintId without a neighbourId', async () => {
    const state = await seedRun();
    const filed = invoke('file_complaint', state, {
      neighbourId: 'neighbour-hansen',
      kind: 'noise',
      magnitude: 1,
      evidence: state.fields[0]?.id ?? '',
    });
    const complaintId = (filed.data as { readonly complaintId?: string })
      .complaintId;
    expect(complaintId).toBeDefined();
    const responded = invoke('respond_to_complaint', filed.state, {
      complaintId,
    });
    expect(responded.code).toBe('OK');
    const tool = findTool('respond_to_complaint');
    if (tool === undefined) throw new Error('missing respond_to_complaint');
    expect(validateToolArgs(tool, { complaintId }).ok).toBe(true);
    expect(validateToolArgs(tool, {}).ok).toBe(false);
  });

  test('get_reputation accepts an empty whole-graph read', async () => {
    const tool = findTool('get_reputation');
    if (tool === undefined) throw new Error('missing get_reputation');
    expect(validateToolArgs(tool, {}).ok).toBe(true);
    const result = invoke('get_reputation', await seedRun(), {});
    expect(result.code).toBe('OK');
    expect(result.data).toHaveProperty('community');
  });
});

describe('F6 - wildlife crop damage targets a land neighbour', () => {
  test('a deer-damaged corn field complains to the corn farm, not the creek', async () => {
    const base = await seedRun();
    const night = { ...base.clock, phase: 'night' as const };
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const damaged = {
      ...field,
      cropStand: {
        ...(field.cropStand ?? {}),
        cropId: 'corn',
      },
      wildlife: {
        ...(field.wildlife ?? {}),
        observations: [
          {
            id: `OBS-${field.id}`,
            yearIndex: night.yearIndex,
            day: night.day,
            values: { deer: 0.82 },
          },
        ],
      },
    };
    const state = {
      ...base,
      fields: [damaged, ...base.fields.slice(1)],
    } as unknown as Parameters<typeof applyCommunityComplaintEvents>[0];
    const next = applyCommunityComplaintEvents(state, night);
    const notice = next.notices?.find(
      (candidate) => candidate.code === 'CROP_DAMAGE_COMPLAINT',
    );
    expect(notice?.neighbourId).toBe('neighbour-hansen');
  });
});

describe('F7 - catalog event severity moves complaint magnitude', () => {
  test('high severity docks more standing than low severity', async () => {
    const base = await seedRun();
    const clock = base.clock;
    const make = (severity: 'low' | 'high') =>
      applyCommunityComplaintEvents(
        {
          ...base,
          events: [
            {
              id: `EV-${severity}`,
              eventId: 'neighbour_runoff_complaint',
              startTick: clock.ticks,
              expiresAtTick: clock.ticks + 4,
              severity,
            },
          ],
        } as Parameters<typeof applyCommunityComplaintEvents>[0],
        clock,
      );
    const low = make('low');
    const high = make('high');
    const lowNotice = low.notices?.find(
      (notice) => notice.code === 'COMMUNITY_COMPLAINT',
    );
    const highNotice = high.notices?.find(
      (notice) => notice.code === 'COMMUNITY_COMPLAINT',
    );
    const lowStanding =
      low.neighbours?.find((n) => n.id === lowNotice?.neighbourId)?.standing ??
      50;
    const highStanding =
      high.neighbours?.find((n) => n.id === highNotice?.neighbourId)
        ?.standing ?? 50;
    expect(highStanding).toBeLessThan(lowStanding);
  });
});

describe('F8 - repeat nuisances compound and are season-capped', () => {
  test('consecutive nights compound and the season cap stops runaway filing', async () => {
    const base = await seedRun();
    const withSpill = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        waste: {
          ...base.extendedSystems?.waste,
          spills: [{ id: 'SPILL-1', day: 1 }],
        },
      },
    } as Parameters<typeof applyCommunityComplaintEvents>[0];
    let state = withSpill;
    for (
      let day = 1;
      day <= MAX_CAUSAL_COMPLAINTS_PER_KIND_PER_SEASON + 3;
      day++
    ) {
      const clock = { ...base.clock, day, phase: 'night' as const };
      state = applyCommunityComplaintEvents(state, clock);
    }
    const filed =
      state.notices?.filter((notice) => notice.code === 'COMPLAINT_ODOUR')
        .length ?? 0;
    expect(filed).toBe(MAX_CAUSAL_COMPLAINTS_PER_KIND_PER_SEASON);
  });
});

describe('F9/F10/I1-I4 - state reads publish complaints and standing economics', () => {
  test('observation neighbours carry complaint counts', async () => {
    const base = await seedRun();
    const filed = invoke('file_complaint', base, {
      neighbourId: 'neighbour-hansen',
      kind: 'drift',
      magnitude: 1,
    });
    const observation = buildObservation(filed.state, { seed: SEED });
    const row = observation.externalities?.neighbours.find(
      (neighbour) => neighbour.id === 'neighbour-hansen',
    );
    expect(row?.complaints).toBeGreaterThan(0);
  });

  test('community reads publish complaint kinds and standing economics', async () => {
    const base = await seedRun();
    const block = communityObservationBlock(base);
    expect(block.complaintKinds).toContain('crop_damage');
    expect(block.complaintKinds).toHaveLength(6);
    expect(block.standingEconomics.navCentsPerPoint).toBe(400);
    expect(block.standingEconomics.neutralStanding).toBe(50);
    expect(block.coopPremium.minStanding).toBe(65);
    const report = communityReport(base);
    expect(report.complaintKinds).toHaveLength(6);
    expect(report.standingEconomics.saleMultiplierPerPoint).toBe(0.001);
  });
});

describe('F11 - file_complaint enforces the published proximity radius', () => {
  test('a complaint against the far co-op is rejected without mutation', async () => {
    const base = await seedRun();
    const result = invoke('file_complaint', base, {
      neighbourId: 'neighbour-coop',
      kind: 'noise',
    });
    expect(result.code).toBe('OUT_OF_RANGE');
    expect(result.state).toBe(base);
  });
});

// Keep the catalog import exercised; starter state stays canonical.
test('canonical starter state remains valid', () => {
  const state = buildStartingState(catalog);
  expect(state.neighbours?.length ?? 0).toBeGreaterThan(0);
});
