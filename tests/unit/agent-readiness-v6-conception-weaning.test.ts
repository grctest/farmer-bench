/** Regressions for the agent-readiness v6 conception-to-weaning findings (F-01..F-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { SYNC_PROTOCOLS } from '../../src/farmbench/engine/advanced-reproduction.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import {
  advanceHerdGestation,
  BREEDING_WINDOWS,
} from '../../src/farmbench/engine/livestock-breeding.ts';
import { WEAN_MIN_AGE_DAYS } from '../../src/farmbench/engine/livestock-growth.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { advancedReproductionToolEntries } from '../../src/farmbench/tools/registry/advanced-reproduction.ts';
import {
  availableToolsForState,
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-conception-weaning';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function boughtState(
  speciesId: string,
  head: number,
  extra: Record<string, unknown> = {},
): FarmState {
  const bought = buyLivestock(
    baseState(),
    { speciesId, head, ...extra },
    { catalog },
  );
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  return bought.state;
}

function findHerd(state: FarmState, speciesId: string): HerdState {
  const herd = state.livestock.find(
    (candidate) => candidate.speciesId === speciesId,
  );
  if (herd === undefined) throw new Error(`missing ${speciesId} herd`);
  return herd;
}

function patchHerd(
  state: FarmState,
  herdId: string,
  patch: Partial<HerdState>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === herdId ? { ...candidate, ...patch } : candidate,
    ),
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code?: string; data?: unknown; state: FarmState } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

describe('F-01 young-stock age reads the persisted birth stamp', () => {
  function calfState(ageDays: number): { state: FarmState; herdId: string } {
    const bought = boughtState('beef_cow_calf', 6);
    const herd = findHerd(bought, 'beef_cow_calf');
    const day = ageDays + 1;
    const state: FarmState = {
      ...bought,
      clock: { ...bought.clock, yearIndex: 0, day },
      livestock: [
        {
          ...herd,
          // Dam age and dam weight are deliberately mature so the old bug
          // (weaning off the dam clock) would pass this gate.
          daysSinceBirth: 900,
          avgWeightKg: 600,
          colostrum: {
            lastBirthYearIndex: 0,
            lastBirthDay: 1,
            reserveL: 0,
            newborns: 1,
          },
        },
      ],
    };
    return { state, herdId: herd.id };
  }

  test('positive: unassisted calving stamp blocks wean before 180d and allows at 180d', () => {
    const before = calfState(179);
    const refused = invoke('manage_livestock', before.state, {
      action: 'wean',
      herdId: before.herdId,
      headCount: 1,
    });
    expect(refused.code).toBe('WEAN_NOT_READY');

    const after = calfState(180);
    const accepted = invoke('manage_livestock', after.state, {
      action: 'wean',
      herdId: after.herdId,
      headCount: 1,
    });
    expect(accepted.code).toBe('OK');
    expect(
      accepted.state.livestock.find((h) => h.id === after.herdId)?.weanedHead,
    ).toBe(1);
  });

  test('negative: caller day/weight overrides cannot bypass the birth stamp', () => {
    const before = calfState(30);
    const result = invoke('manage_livestock', before.state, {
      action: 'wean',
      herdId: before.herdId,
      headCount: 1,
      daysSinceBirth: 180,
      weightKg: 250,
    });
    expect(result.code).toBe('WEAN_NOT_READY');
    expect((dataOf(result)['ignoredArgs'] as string[]) ?? []).toContain(
      'daysSinceBirth',
    );
  });

  test('growth_curve reads the same young-stock age', () => {
    const calf = calfState(45);
    const report = invoke('manage_livestock', calf.state, {
      action: 'growth_curve',
      herdId: calf.herdId,
    });
    expect(dataOf(report)['ageDays']).toBe(45);
  });
});

describe('F-02 weaning and lambing actions are advertised', () => {
  test('positive: MANAGE_LIVESTOCK_ACTIONS and description advertise weaning', () => {
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('wean');
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('wean_calves');
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('lambing_prep');
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    expect(schema?.description).toMatch(/wean/i);
    expect(schema?.description).toMatch(/beef-calf/);
  });

  test('positive: provider schema accepts action=wean with headCount', () => {
    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('missing manage_livestock');
    expect(
      validateToolArgs(tool, {
        action: 'wean',
        herdId: 'H-001',
        headCount: 2,
      }).ok,
    ).toBe(true);
  });

  test('negative: unknown action is still rejected without mutation', () => {
    const state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    const result = invoke('manage_livestock', state, {
      action: 'not_a_real_action',
      herdId: herd.id,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('F-03 provider schema admits breeding/shelter/lambing levers', () => {
  test('positive: schema exposes the lever keys and validation accepts them', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    if (schema === undefined) throw new Error('manage_livestock missing');
    const properties = (schema.inputSchema as Record<string, unknown>)[
      'properties'
    ] as Record<string, unknown>;
    const has = (camel: string, snake?: string): boolean =>
      properties[camel] !== undefined ||
      (snake !== undefined && properties[snake] !== undefined);
    expect(has('heatDetection', 'heat_detection')).toBe(true);
    expect(has('nitrogenTankLevelPct', 'nitrogen_tank_level_pct')).toBe(true);
    expect(has('technicianId')).toBe(true);
    expect(has('sireBirthWeightKg', 'sire_birth_weight_kg')).toBe(true);
    expect(has('gestationDays', 'gestation_days')).toBe(true);
    expect(has('pensReady')).toBe(true);
    expect(has('iodineStocked')).toBe(true);
    expect(has('shelterKind', 'shelter_kind')).toBe(true);

    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('manage_livestock missing');
    expect(
      validateToolArgs(tool, {
        action: 'breed',
        herdId: 'H-001',
        method: 'ai',
        sireId: 'S-01',
        heatDetection: 'observed',
        nitrogenTankLevelPct: 90,
        technicianId: 'TECH-1',
        sireBirthWeightKg: 40,
        gestationDays: 283,
        breedingSpecies: 'cow',
      }).ok,
    ).toBe(true);
  });

  test('negative: unknown key is still rejected by the closed schema', () => {
    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('manage_livestock missing');
    expect(
      validateToolArgs(tool, {
        action: 'breed',
        herdId: 'H-001',
        sireGenomeMagic: 1,
      }).ok,
    ).toBe(false);
  });
});

describe('F-04 timed-AI description agrees with protocol daysToAi', () => {
  test('positive: description names the published 7/10/14-day AI dates', () => {
    const entry = advancedReproductionToolEntries.find(
      (candidate) => candidate.tool.name === 'schedule_sync_protocol',
    );
    expect(entry?.tool.description).toContain('7/10/14-day');
    expect(entry?.tool.description).not.toContain('next Night');
    expect(SYNC_PROTOCOLS.ovsynch.daysToAi).toBe(10);
    expect(SYNC_PROTOCOLS.presynch.daysToAi).toBe(14);
    expect(SYNC_PROTOCOLS.co_synch.daysToAi).toBe(7);
  });
});

describe('F-05 bovine conception-to-weaning horizon', () => {
  test('positive: a pre-bred cow reaches calving and weaning inside 365 days', () => {
    const gestation = BREEDING_WINDOWS.cow?.gestationDays ?? 0;
    const weanMin = WEAN_MIN_AGE_DAYS.beef_cow_calf ?? 0;
    expect(gestation + weanMin).toBeGreaterThan(365);
    const state = boughtState('beef_cow_calf', 6, { daysBred: 270 });
    const herd = findHerd(state, 'beef_cow_calf');
    expect(herd.breeding?.status).toBe('bred');
    expect(herd.breeding?.daysBred).toBe(270);
    let patched = herd;
    let calvedDay = 0;
    for (let offset = 1; offset <= gestation - 270; offset += 1) {
      const patch = advanceHerdGestation(patched, 'night', {
        seed: SEED,
        yearIndex: 0,
        day: offset,
      });
      patched = { ...patched, ...patch };
      if (patch.head !== undefined) {
        calvedDay = offset;
        break;
      }
    }
    expect(calvedDay).toBe(gestation - 270);
    expect(calvedDay + weanMin).toBeLessThanOrEqual(365);
  });

  test('negative: a day-1 fresh breeding needs more than one season', () => {
    const gestation = BREEDING_WINDOWS.cow?.gestationDays ?? 0;
    const weanMin = WEAN_MIN_AGE_DAYS.beef_cow_calf ?? 0;
    expect(1 + gestation + weanMin).toBeGreaterThan(365);
  });
});

describe('F-06 give_colostrum is herd-gated', () => {
  test('positive: hidden before ownership, visible after purchase', () => {
    const empty: FarmState = { ...baseState(), livestock: [] };
    expect(
      availableToolsForState(empty, 'M').some(
        (tool) => tool.name === 'give_colostrum',
      ),
    ).toBe(false);
    const owned = boughtState('beef_cow_calf', 6);
    expect(
      availableToolsForState(owned, 'M').some(
        (tool) => tool.name === 'give_colostrum',
      ),
    ).toBe(true);
  });

  test('negative: direct dispatch with no herd is refused non-destructively', () => {
    const empty: FarmState = { ...baseState(), livestock: [] };
    const result = invoke('give_colostrum', empty, { herdId: 'H-001' });
    expect(result.code).not.toBe('OK');
    expect(result.state).toBe(empty);
  });
});

describe('F-07 send_to_processing honours the head alias', () => {
  test('positive: head=1 is not rejected as headCount=0', () => {
    const state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    const result = invoke('send_to_processing', state, {
      species: 'beef_cow_calf',
      herdId: herd.id,
      head: 1,
    });
    expect(result.code).not.toBe('VALIDATION_ERROR');
  });

  test('negative: non-integer head is rejected non-destructively', () => {
    const state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    const result = invoke('send_to_processing', state, {
      species: 'beef_cow_calf',
      herdId: herd.id,
      head: 1.5,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('F-08 assist-window alert fires at seven days', () => {
  function bredStateAt(daysRemaining: number): FarmState {
    const state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    return patchHerd(state, herd.id, {
      breeding: {
        status: 'bred',
        daysBred: 283 - daysRemaining,
        species: 'cow',
      },
    });
  }

  function alertIds(state: FarmState): string[] {
    return buildObservation(state, { navCents: 0 }).alerts.map(
      (alert) => alert.id,
    );
  }

  test('positive: six days out is inside the assist window', () => {
    const state = bredStateAt(6);
    const herd = findHerd(state, 'beef_cow_calf');
    expect(alertIds(state)).toContain(`calving:${herd.id}:assist`);
  });

  test('negative: eight days out and twenty days out have no assist alert', () => {
    for (const days of [8, 20]) {
      const state = bredStateAt(days);
      const herd = findHerd(state, 'beef_cow_calf');
      expect(alertIds(state)).not.toContain(`calving:${herd.id}:assist`);
    }
  });
});

describe('F-09 stale forecast-only calving rows are retired', () => {
  test('positive: a Night calving retires the resolved forecast row', () => {
    const state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    const scheduledState: FarmState = {
      ...patchHerd(state, herd.id, {
        breeding: { status: 'bred', daysBred: 282, species: 'cow' },
        conditionScore: 3,
        feedReserveKg: 5_000,
        feedReserveValueCents: 150_000,
        waterReserveL: 50_000,
      }),
      scheduled: [
        {
          id: `BREED-${herd.id}-0-1`,
          dueDay: 283,
          dueYearIndex: 0,
          kind: 'parturition',
          forecastOnly: true,
          amountCents: null,
          productId: 'beef_cow_calf',
          quantity: 1,
          unit: 'head',
        },
      ],
    };
    const system = createLivestockSystem(catalog.animals);
    const after = system.run(scheduledState, {
      completedClock: clockAtTick(3),
      seed: SEED,
    }) as FarmState;
    expect(
      after.scheduled.filter(
        (item) =>
          item.kind === 'parturition' &&
          item.id.startsWith(`BREED-${herd.id}-`),
      ),
    ).toHaveLength(0);
  });

  test('positive: rebreeding replaces the herd forecast and calvingDue picks the latest', () => {
    let state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    state = patchHerd(state, herd.id, {
      daysSinceBirth: 900,
      conditionScore: 3,
      avgWeightKg: 600,
    });
    let first = invoke('manage_livestock', state, {
      action: 'breed',
      herdId: herd.id,
      method: 'natural',
      sireId: 'S-01',
    });
    // Natural service is a seeded roll: try seeds until the first service settles.
    for (let attempt = 0; attempt < 20 && first.code !== 'OK'; attempt += 1) {
      const tool = findTool('manage_livestock');
      if (tool === undefined) throw new Error('missing manage_livestock');
      first = tool.invoke(
        state,
        { action: 'breed', herdId: herd.id, method: 'natural', sireId: 'S-01' },
        { catalog, seed: `f09-${attempt}` },
      );
    }
    expect(first.code).toBe('OK');
    state = first.state;
    // Simulate the first pregnancy resolving, then breed again.
    state = patchHerd(state, herd.id, {
      breeding: { status: 'open', daysBred: 0, species: 'cow' },
    });
    let second = invoke('manage_livestock', state, {
      action: 'breed',
      herdId: herd.id,
      method: 'natural',
      sireId: 'S-01',
    });
    for (let attempt = 0; attempt < 20 && second.code !== 'OK'; attempt += 1) {
      const tool = findTool('manage_livestock');
      if (tool === undefined) throw new Error('missing manage_livestock');
      second = tool.invoke(
        state,
        { action: 'breed', herdId: herd.id, method: 'natural', sireId: 'S-01' },
        { catalog, seed: `f09-second-${attempt}` },
      );
    }
    expect(second.code).toBe('OK');
    const rows = second.state.scheduled.filter(
      (item) =>
        item.kind === 'parturition' && item.id.startsWith(`BREED-${herd.id}-`),
    );
    expect(rows).toHaveLength(1);
    const expectedDue = rows[0]?.dueDay;
    const observation = buildObservation(second.state, { navCents: 0 });
    const row = observation.herds.find(
      (candidate) => candidate.id === herd.id,
    ) as Record<string, unknown> | undefined;
    expect(
      (row?.['calvingDue'] as { dueDay?: number } | undefined)?.dueDay,
    ).toBe(expectedDue);
  });
});

describe('F-10 weanedHead is invariant bounded', () => {
  test('positive: weanedHead at head passes invariants', () => {
    const state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    expect(() =>
      assertStateInvariants(patchHerd(state, herd.id, { weanedHead: 6 })),
    ).not.toThrow();
  });

  test('negative: weanedHead above head fails closed', () => {
    const state = boughtState('beef_cow_calf', 6);
    const herd = findHerd(state, 'beef_cow_calf');
    expect(() =>
      assertStateInvariants(patchHerd(state, herd.id, { weanedHead: 7 })),
    ).toThrow(TypeError);
  });
});
