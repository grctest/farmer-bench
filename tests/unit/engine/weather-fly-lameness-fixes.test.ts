/** Weather-driven fly/lameness husbandry readiness fixes (F1–F11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { updateLivestock } from '../../../src/farmbench/engine/livestock.ts';
import {
  herdDiscipline,
  lamenessScoreForHerd,
  programmePenalties,
  recordFootbath,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = '1';
const FLY_DAY = 100; // seed 1 is in fly season from day 93

function sheepBase() {
  const state = buildStartingState(catalog);
  const template = state.livestock[0];
  if (template === undefined) throw new Error('no template herd');
  return {
    state,
    sheep: {
      ...template,
      id: 'H-SHEEP',
      speciesId: 'sheep',
      head: 40,
      valueCents: 240_000,
      healthPct: 100,
    },
  };
}

function disciplineInput(day: number) {
  return {
    seed: SEED,
    day,
    yearIndex: 0,
    phase: 'night',
    night: true,
    clockOrdinal: day,
  };
}

describe('weather-fly-lameness fixes', () => {
  test('F1: footbath-only parasite programme still pays fly strike', () => {
    const { sheep } = sheepBase();
    const footbathed = recordFootbath(sheep, {
      yearIndex: 0,
      day: FLY_DAY,
      phase: 'morning',
      ticks: 0,
    });
    const result = herdDiscipline(footbathed, disciplineInput(FLY_DAY));
    expect(result.healthPenalty).toBeGreaterThanOrEqual(0.4);
    expect(result.mortalityRate).toBeGreaterThanOrEqual(0.001);
    expect(result.notices).toContain(
      'fly control not set for the season: strike and stress',
    );
  });

  test('F1/F8: programmePenalties fly block is ungated, FEC/housing stay gated', () => {
    const base = {
      speciesId: 'sheep',
      lastFecOrdinal: null,
      fecEpg: null,
      lastDrenchProduct: null,
      flyWindowId: null,
      currentFlyWindowId: 'FLY-0-summer',
      footbathRotationId: null,
      lastFootbathOrdinal: FLY_DAY,
      housingCheckOrdinal: null,
      clockOrdinal: FLY_DAY,
      wetMonth: false,
      flySeason: true,
    } as const;
    const footbathOnly = programmePenalties({
      ...base,
      activeProgramme: false,
    });
    expect(footbathOnly.healthPenaltyPerDay).toBe(0.4);
    expect(footbathOnly.mortalityRate).toBe(0.001);
    expect(footbathOnly.notices).toContain(
      'fly control not set for the season: strike and stress',
    );
    expect(footbathOnly.notices).not.toContain(
      'no FEC-driven drench plan: barber-pole builds silently',
    );
  });

  test('F8: fly-control-only programme does not levy FEC/housing penalties', () => {
    const { sheep } = sheepBase();
    const flyControlled = {
      ...sheep,
      parasiteProgramme: {
        flyControlWindowId: 'FLY-0-summer',
        flyControlDay: FLY_DAY,
      },
    };
    const result = herdDiscipline(flyControlled, disciplineInput(FLY_DAY));
    expect(result.healthPenalty).toBe(0);
    expect(result.notices).not.toContain(
      'no FEC-driven drench plan: barber-pole builds silently',
    );
    expect(result.notices).not.toContain(
      'lice/mange housing check overdue: winter itch becomes spring culls',
    );
  });

  test('F3: wet+fly notices keep the footbath warning', () => {
    const { sheep } = sheepBase();
    const result = herdDiscipline(sheep, disciplineInput(93));
    expect(result.notices).toContain(
      'footbath rotation slipped in wet weather: lameness spreads',
    );
  });

  test('F4: dirty bedding raises the lameness score; managed herds still count crowding', () => {
    const { sheep } = sheepBase();
    const clean = lamenessScoreForHerd(sheep, 100, {
      wet: true,
      densityRatio: 0.5,
    });
    const dirty = lamenessScoreForHerd(
      {
        ...sheep,
        predation: { beddingConditionPct: 40, pestCount: 0, events: [] },
      },
      100,
      { wet: true, densityRatio: 0.5 },
    );
    expect(dirty).toBeGreaterThan(clean);
    const managed = {
      ...sheep,
      head: 100,
      healthPct: 70,
      parasiteProgramme: { flyControlDay: 1 },
    };
    const result = herdDiscipline(managed, disciplineInput(1));
    expect(result.healthPenalty).toBeGreaterThanOrEqual(0.25);
  });

  test('F2: husbandry debit caps the per-tick recovery', () => {
    const { sheep } = sheepBase();
    const group = {
      ...sheep,
      healthPct: 80,
      conditionScore: 5,
      feedReserveKg: 1_000,
      waterReserveL: 1_000,
    };
    const recovered = updateLivestock(group, {
      feedKgPerHead: 1,
      waterLPerHead: 1,
      mortalityRate: 0,
      healthPenalty: 0,
    });
    const debited = updateLivestock(group, {
      feedKgPerHead: 1,
      waterLPerHead: 1,
      mortalityRate: 0,
      healthPenalty: 0.1625,
    });
    expect(recovered.healthPct).toBeGreaterThan(80);
    expect(debited.healthPct).toBeLessThan(recovered.healthPct);
  });

  test('F7: husbandry_task shear reports heatRelief in fly season', () => {
    const { state, sheep } = sheepBase();
    const rigged = {
      ...state,
      clock: { ...state.clock, day: FLY_DAY },
      livestock: [sheep],
    };
    const tool = findTool('husbandry_task');
    if (tool === undefined) throw new Error('missing husbandry_task');
    const result = tool.invoke(
      rigged,
      { herdId: sheep.id, task: 'shear' },
      { catalog, seed: SEED },
    ) as { code: string; data: Record<string, unknown> };
    expect(result.code).toBe('OK');
    expect(result.data['heatRelief']).toBe(true);
  });

  test('F11: dip_footbath gates species, stamps rotation and reports age', () => {
    const { state, sheep } = sheepBase();
    const layer = {
      ...sheep,
      id: 'H-LAYER',
      speciesId: 'layer',
      head: 60,
    };
    const rigged = {
      ...state,
      clock: { ...state.clock, day: FLY_DAY },
      livestock: [sheep, layer],
    };
    const tool = findTool('dip_footbath');
    if (tool === undefined) throw new Error('missing dip_footbath');
    const wrong = tool.invoke(
      rigged,
      { herdId: layer.id },
      { catalog, seed: SEED },
    ) as { code: string };
    expect(wrong.code).toBe('WRONG_SPECIES');
    const ok = tool.invoke(
      rigged,
      { herdId: sheep.id, chemical: 'footbath-zn' },
      { catalog, seed: SEED },
    ) as { code: string; data: Record<string, unknown>; state: typeof rigged };
    expect(ok.code).toBe('OK');
    expect(ok.data['daysUntilRebath']).toBe(21);
    expect(ok.data['footbathRotationId']).toBeUndefined();
    const stamp = ok.state.livestock[0]?.parasiteProgramme;
    expect(stamp?.footbathRotationId).toBe('footbath-zn');
    expect(stamp?.lastFootbathDay).toBe(FLY_DAY);
  });

  test('F5/F10: observation publishes readouts and absolute-ordinal freshness', () => {
    const { state, sheep } = sheepBase();
    const stamped = recordFootbath(sheep, {
      yearIndex: 0,
      day: 60,
      phase: 'morning',
      ticks: 0,
    });
    const obsState = {
      ...state,
      clock: { ...state.clock, day: 93 },
      livestock: [stamped],
    };
    const obs = buildObservation(obsState, { seed: SEED });
    const herd = obs.herds?.find((entry) => entry.id === sheep.id);
    expect(herd?.flyRiskBand).toBe('high');
    expect(herd?.flyRiskEnablingTool).toBe(
      'manage_livestock action=fly_control',
    );
    expect(herd?.lamenessScore).toBeGreaterThanOrEqual(1);
    expect(herd?.lamenessEnablingTool).toBe('dip_footbath');
    expect(herd?.daysSinceFootbath).toBe(33);
    expect(herd?.shearReliefActive).toBe(false);
    expect(
      obs.alerts?.some((alert) => alert.id === `pressure:lameness:${sheep.id}`),
    ).toBe(true);

    const rollover = {
      ...sheep,
      parasiteProgramme: {
        flyControlWindowId: 'FLY-1-summer',
        flyControlDay: 365 + 30,
      },
    };
    const rolled = buildObservation(
      {
        ...state,
        clock: { ...state.clock, yearIndex: 1, day: 93 },
        livestock: [rollover],
      },
      { seed: SEED },
    );
    expect(
      rolled.herds?.find((entry) => entry.id === sheep.id)?.flyRiskBand,
    ).toBe('managed');
  });

  test('F5: get_herd_status publishes fly, lameness and footbath state', () => {
    const { state, sheep } = sheepBase();
    const stamped = recordFootbath(sheep, {
      yearIndex: 0,
      day: 60,
      phase: 'morning',
      ticks: 0,
    });
    const rigged = {
      ...state,
      clock: { ...state.clock, day: 93 },
      livestock: [stamped],
    };
    const tool = findTool('get_herd_status');
    if (tool === undefined) throw new Error('missing get_herd_status');
    const result = tool.invoke(
      rigged,
      { herdId: sheep.id },
      { catalog, seed: SEED },
    ) as { code: string; data: { herds: Array<Record<string, unknown>> } };
    expect(result.code).toBe('OK');
    const herd = result.data.herds[0];
    expect(herd?.['flyRiskBand']).toBe('high');
    expect(herd?.['flyRiskEnablingTool']).toBe(
      'manage_livestock action=fly_control',
    );
    expect(herd?.['lamenessScore']).toBeGreaterThanOrEqual(1);
    expect(herd?.['lamenessEnablingTool']).toBe('dip_footbath');
    expect(herd?.['daysSinceFootbath']).toBe(33);
    expect(herd?.['shearReliefActive']).toBe(false);
  });
});
