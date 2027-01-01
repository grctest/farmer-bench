/** W4 regressions for poultry registration, egg credits and species chores. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  layerProductionFactor,
  placeChicks,
  poultryAlerts,
  poultryNextActions,
  registerPoultryCycle,
} from '../../src/farmbench/engine/poultry.ts';
import {
  advanceSpeciesChoresNight,
  performSpeciesChore,
  registerSpeciesDetail,
  speciesChoreAlerts,
} from '../../src/farmbench/engine/species-husbandry.ts';
import type { HerdState } from '../../src/farmbench/engine/state/herd-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { speciesHusbandryToolEntries } from '../../src/farmbench/tools/registry/species-husbandry.ts';

// @lat: [[unit#Unit test suite#w4-poultry]]
const base = await createRun({ seed: 'w4-poultry' });

/** Returns one herd or fails the test loudly. */
function herdIn(state: FarmState, herdId: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

/** Patches one herd while leaving the rest of the farm untouched. */
function withHerd(
  state: FarmState,
  herdId: string,
  patch: Partial<HerdState>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? { ...herd, ...patch } : herd,
    ),
  };
}

describe('CF-18: registering a mature flock seeds a laying batch', () => {
  test('a registered opening flock keeps a live laying batch and lay multiplier', () => {
    const result = registerPoultryCycle(base.state, 'H-001');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const herd = herdIn(result.state, 'H-001');
    const batch = herd.poultryCycle?.batches.find(
      (candidate) => candidate.phase === 'laying',
    );
    expect(batch?.kind).toBe('layers');
    expect(batch?.birdCount).toBe(60);
    expect(batch?.photoperiodHours).toBe(14);
    expect(batch?.shellQualityPct).toBe(100);
    expect(batch?.placementDay).toBe(base.state.clock.day);
    const factor = layerProductionFactor(herd);
    expect(factor.layingHead).toBe(60);
    expect(factor.multiplier).toBeGreaterThan(0.9);
  });

  test('registration remains single-shot', () => {
    const first = registerPoultryCycle(base.state, 'H-001');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const repeat = registerPoultryCycle(first.state, 'H-001');
    expect(repeat.ok).toBe(false);
    if (!repeat.ok) expect(repeat.code).toBe('ALREADY_CONTAINED');
  });
});

describe('SC-01: egg collection credits dozen-valued units', () => {
  test('a collection books accrued dozens without minting egg units', () => {
    const registered = registerPoultryCycle(base.state, 'H-001');
    if (!registered.ok) throw new Error(registered.code);
    const state = withHerd(registered.state, 'H-001', {
      productUnits: 5 * 12,
    });
    const before = herdIn(state, 'H-001').productUnits ?? 0;
    const result = performSpeciesChore(
      state,
      'H-001',
      'collect_eggs',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const herd = herdIn(result.state, 'H-001');
    expect(herd.productUnits).toBe(before - 4 * 12);
    expect(herd.speciesDetail?.eggsCollectedDozens).toBe(4);
    const lot = result.state.inventory.find(
      (candidate) => candidate.id === result.data.eggLotId,
    );
    expect(lot?.quantity).toBe(4 * 12);
    expect(lot?.productId).toBe('eggs');
    const repeat = performSpeciesChore(
      result.state,
      'H-001',
      'collect_eggs',
      state.clock,
    );
    expect(repeat.ok).toBe(false);
    if (!repeat.ok) expect(repeat.code).toBe('PRECONDITION_FAILED');
  });
});

describe('SC-02/SC-05: species night pass', () => {
  test('litter decays, low litter and brooder hurt health, missed chores notify uniquely', () => {
    const state = withHerd(base.state, 'H-001', {
      healthPct: 100,
      speciesDetail: {
        kind: 'poultry',
        litterConditionPct: 40,
        brooderTempC: 22,
        lastBrooderCheckYearIndex: 0,
        lastBrooderCheckDay: 14,
        lastLitterYearIndex: 0,
        lastLitterDay: 1,
      },
    });
    const clock = { ...state.clock, day: 15, phase: 'night' as const };
    expect(advanceSpeciesChoresNight(state, state.clock)).toBe(state);
    const after = advanceSpeciesChoresNight(state, clock);
    const herd = herdIn(after, 'H-001');
    expect(herd.speciesDetail?.litterConditionPct).toBe(38);
    expect(herd.healthPct).toBe(97);
    expect(herd.speciesDetail?.brooderTempC).toBe(22);
    const missed = after.notices.filter(
      (notice) => notice.code === 'SPECIES_CHORE_MISSED',
    );
    expect(missed.length).toBeGreaterThan(0);
    expect(
      missed.some((notice) => notice.message.includes('manage_litter')),
    ).toBe(true);
    expect(new Set(after.notices.map((notice) => notice.id)).size).toBe(
      after.notices.length,
    );
  });

  test('a stale brooder stamp expires', () => {
    const state = withHerd(base.state, 'H-001', {
      speciesDetail: {
        kind: 'poultry',
        brooderTempC: 30,
        lastBrooderCheckYearIndex: 0,
        lastBrooderCheckDay: 1,
      },
    });
    const clock = { ...state.clock, day: 10, phase: 'night' as const };
    const after = advanceSpeciesChoresNight(state, clock);
    expect(herdIn(after, 'H-001').speciesDetail?.brooderTempC).toBeUndefined();
  });
});

describe('SC-04: hoof and parasite chores use the care seams', () => {
  test('foot_trim and deworm stamps accompany the species stamps', () => {
    const sheep: HerdState = {
      id: 'W4-SHEEP',
      speciesId: 'sheep',
      head: 10,
      valueCents: 1_000,
      healthPct: 80,
    };
    const state: FarmState = {
      ...base.state,
      livestock: [...base.state.livestock, sheep],
    };
    const hoof = performSpeciesChore(
      state,
      sheep.id,
      'hoof_check',
      state.clock,
    );
    expect(hoof.ok).toBe(true);
    if (!hoof.ok) return;
    const trimmed = herdIn(hoof.state, sheep.id);
    expect(
      trimmed.care?.recentTasks.some((task) => task.task === 'foot_trim'),
    ).toBe(true);
    expect(trimmed.healthPct).toBe(82);
    const drench = performSpeciesChore(
      hoof.state,
      sheep.id,
      'parasite_check',
      state.clock,
    );
    expect(drench.ok).toBe(true);
    if (!drench.ok) return;
    const dosed = herdIn(drench.state, sheep.id);
    expect(dosed.care?.recentTasks.some((task) => task.task === 'deworm')).toBe(
      true,
    );
    expect(dosed.healthPct).toBe(85);
  });
});

describe('SC-06/SC-07: alerts and honest registration contract', () => {
  test('unregistered eligible herds get an enabling tool and effect details', () => {
    const alerts = speciesChoreAlerts(base.state);
    const brooder = alerts.find(
      (alert) => alert.id === 'species:H-001:check_brooder',
    );
    expect(brooder?.enablingTool).toBe('register_species_detail');
    expect(brooder?.message).toContain('900c');
    expect(
      alerts.some((alert) => alert.id === 'species:H-001:collect_eggs'),
    ).toBe(true);
    expect(
      alerts.some((alert) => alert.id === 'species:H-001:walk_guardian_dogs'),
    ).toBe(false);
  });

  test('the registration tool description matches repeat-registration behavior', () => {
    const first = registerSpeciesDetail(base.state, 'H-001');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const repeat = registerSpeciesDetail(first.state, 'H-001');
    expect(repeat.ok).toBe(false);
    if (!repeat.ok) expect(repeat.code).toBe('PRECONDITION_FAILED');
    const tool = speciesHusbandryToolEntries.find(
      (entry) => entry.tool.name === 'register_species_detail',
    )?.tool;
    expect(tool?.description).toContain('PRECONDITION_FAILED');
    expect(tool?.description).not.toContain('idempotent');
    const invoked = tool?.invoke(first.state, { herdId: 'H-001' });
    expect(invoked).toBeDefined();
    if (invoked === undefined) return;
    expect(invoked.code).toBe('PRECONDITION_FAILED');
  });
});

describe('CF-11 residual: coop hint is reachable', () => {
  test('placing chicks without a coop returns and alerts create_housing', () => {
    const state = withHerd(base.state, 'H-001', {
      poultryCycle: {
        batches: [
          {
            id: 'W4-BATCH',
            kind: 'layers',
            phase: 'rearing',
            eggsSet: 0,
            hatched: 4,
            birdCount: 0,
            placementYearIndex: 0,
            placementDay: 1,
          },
        ],
        incubatorCapacityEggs: 500,
        moltCount: 0,
      },
    });
    const result = placeChicks(state, 'H-001', 'W4-BATCH', state.clock);
    expect(result.ok).toBe(true);
    expect(result.enablingTool).toBe('create_housing');
    expect(
      poultryAlerts(state).some(
        (alert) => alert.enablingTool === 'create_housing',
      ),
    ).toBe(true);
  });
});

describe('ENV-024: poultry next actions reach observation', () => {
  test('unregistered flocks yield a stable, idempotent register action', () => {
    const first = poultryNextActions(base.state);
    const second = poultryNextActions(base.state);
    expect(first).toEqual(second);
    expect(base.state.livestock[0]?.poultryCycle).toBeUndefined();
    const register = first.find(
      (action) => action.id === 'poultry:next:register:H-001',
    );
    expect(register).toBeDefined();
    expect(register?.enablingTool).toBe('manage_poultry');
    expect(register?.action).toBe('register');
    expect(register?.severity).toBe('low');
  });

  test('a low-light laying batch yields a light action', () => {
    const state = withHerd(base.state, 'H-001', {
      poultryCycle: {
        batches: [
          {
            id: 'W4-LAY',
            kind: 'layers',
            phase: 'laying',
            eggsSet: 0,
            hatched: 60,
            birdCount: 60,
            photoperiodHours: 10,
            placementYearIndex: 0,
            placementDay: 1,
          },
        ],
        incubatorCapacityEggs: 500,
        moltCount: 0,
      },
    });
    const light = poultryNextActions(state).find(
      (action) => action.id === 'poultry:next:light:W4-LAY',
    );
    expect(light).toBeDefined();
    expect(light?.enablingTool).toBe('manage_poultry');
    expect(light?.action).toBe('light');
  });

  test('buildObservation publishes next actions as alerts and a derived field', () => {
    const observation = buildObservation(base.state);
    expect(observation.poultryNextActions).toEqual(
      poultryNextActions(base.state),
    );
    const ids = observation.alerts.map((item) => item.id);
    expect(ids).toContain('poultry:next:register:H-001');
    expect(new Set(ids).size).toBe(ids.length);
    const alert = observation.alerts.find(
      (item) => item.id === 'poultry:next:register:H-001',
    );
    expect(alert?.enablingTool).toBe('manage_poultry');
    expect(alert?.action).toBe('register');
  });
});
