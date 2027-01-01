import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  KG_PER_LB,
  shearWool,
  WOOL_KG_PER_HEAD,
  woolGradeForHerd,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { advanceHerdGestation } from '../../../src/farmbench/engine/livestock-breeding.ts';
import {
  cullClassForHerd,
  sireEpdHerdProjection,
} from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { SPECIES_GROWTH_CURVES } from '../../../src/farmbench/engine/livestock-growth.ts';
import {
  herdDiscipline,
  WOOL_LB_PER_SHEEP_SHEARING,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { applyNightlyCopperDose } from '../../../src/farmbench/engine/livestock-nutrition.ts';
import {
  evaluateRation,
  heatIntakeFactor,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import {
  MANAGE_LIVESTOCK_ACTIONS,
  manageLivestock,
} from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-sheep]]
const catalog = await loadCatalogBundle();

function starter(): FarmState {
  return buildStartingState(catalog);
}

function sheepHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-SHEEP',
    speciesId: 'sheep',
    head: 40,
    valueCents: 100_000,
    healthPct: 95,
    conditionScore: 3,
    ...overrides,
  };
}

function stateWith(herd: HerdState): FarmState {
  return { ...starter(), livestock: [herd] };
}

describe('sheep entity-readiness — SH-01 ration forbidden feed', () => {
  test('positive: hay + sheep-mineral is complete; hay-only is missing mineral', () => {
    const good = evaluateRation('sheep', ['hay', 'sheep-mineral']);
    expect(good.complete).toBe(true);
    expect(good.outputMultiplier).toBe(1);
    const hayOnly = evaluateRation('sheep', ['hay']);
    expect(hayOnly.complete).toBe(false);
    expect(hayOnly.missing).toContain('sheep-mineral');
    expect(hayOnly.outputMultiplier).toBe(0.45);
  });

  test('negative: sheep fed cattle mineral-mix is not a complete ration', () => {
    const bad = evaluateRation('sheep', ['hay', 'mineral-mix']);
    expect(bad.complete).toBe(false);
    expect(bad.forbidden ?? []).toContain('mineral-mix');
    expect(bad.code).toBe('FORBIDDEN_COMPONENT');
    expect(bad.outputMultiplier).toBeLessThan(1);
    expect(
      evaluateRation('beef_cow_calf', ['hay', 'mineral-mix']).complete,
    ).toBe(true);
  });
});

describe('sheep entity-readiness — SH-02 / SH-03 purchase caps', () => {
  test('positive: head=8 succeeds; head=80 succeeds at the species cap', () => {
    expect(
      buyLivestock(starter(), { species: 'sheep', head: 8 }, { catalog }).code,
    ).toBe('OK');
    expect(
      buyLivestock(starter(), { species: 'sheep', head: 80 }, { catalog }).code,
    ).toBe('OK');
  });

  test('negative: head<8 rejected; head=81 rejected even with a large structure', () => {
    const tooFew = buyLivestock(
      starter(),
      { species: 'sheep', head: 1 },
      { catalog },
    );
    expect(['VALIDATION_ERROR', 'BATCH_BELOW_MINIMUM']).toContain(tooFew.code);
    const detail = tooFew.data as { minHead?: number; min?: number };
    expect(detail.minHead ?? detail.min).toBe(8);

    const over = buyLivestock(
      starter(),
      { species: 'sheep', head: 81 },
      { catalog },
    );
    expect(over.code).toBe('HOUSING_CAP_EXCEEDED');

    const bigBarn: FarmState = {
      ...starter(),
      housings: [
        { id: 'BARN', kind: 'pen', capacityHead: 500, condition: 100 },
      ],
    };
    const bypass = buyLivestock(
      bigBarn,
      { species: 'sheep', head: 81, housingId: 'BARN' },
      { catalog },
    );
    expect(bypass.code).toBe('HOUSING_CAP_EXCEEDED');
  });

  test('positive: head=40 with a capacity-100 structure still succeeds', () => {
    const barnState: FarmState = {
      ...starter(),
      housings: [
        { id: 'BARN100', kind: 'pen', capacityHead: 100, condition: 100 },
      ],
    };
    const result = buyLivestock(
      barnState,
      { species: 'sheep', head: 40, housingId: 'BARN100' },
      { catalog },
    );
    expect(result.code).toBe('OK');
  });
});

describe('sheep entity-readiness — SH-04 wool grade', () => {
  test('positive: healthy clip grades B and earns the B-discounted price', () => {
    const clock = clockAtTick(1);
    // By design woolGradeForHerd folds fleeceConditionGrade (= min(health,
    // fleece)): a never-shorn flock reads fleece B, capping a healthy clip at B.
    expect(woolGradeForHerd(sheepHerd({ healthPct: 95 }), clock)).toBe('B');
    const result = shearWool(
      stateWith(sheepHerd({ healthPct: 95 })),
      'H-SHEEP',
      clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const lot = result.state.inventory.find(
      (item) => item.productId === 'wool',
    );
    expect(lot?.grade).toBe('B');
    expect((lot?.valueCents ?? 0) / (lot?.quantity ?? 1)).toBeCloseTo(
      113 * 0.9,
      0,
    );
  });

  test('negative: sick or strike-exposed flock grades C and earns less', () => {
    const clock = clockAtTick(1);
    expect(woolGradeForHerd(sheepHerd({ healthPct: 78 }), clock)).toBe('B');
    expect(woolGradeForHerd(sheepHerd({ healthPct: 60 }), clock)).toBe('C');
    const sick = shearWool(
      stateWith(sheepHerd({ healthPct: 60 })),
      'H-SHEEP',
      clock,
    );
    const healthy = shearWool(
      stateWith(sheepHerd({ healthPct: 95 })),
      'H-SHEEP',
      clock,
    );
    if (!sick.ok || !healthy.ok) throw new Error('shear failed');
    const sickLot = sick.state.inventory.find(
      (item) => item.productId === 'wool',
    );
    const healthyLot = healthy.state.inventory.find(
      (item) => item.productId === 'wool',
    );
    expect(sickLot?.grade).toBe('C');
    expect(sickLot?.valueCents ?? 0).toBeLessThan(healthyLot?.valueCents ?? 0);
  });
});

describe('sheep entity-readiness — SH-06 pre-feed copper observation', () => {
  test('positive: sheep herd + cattle mineral lot warns before dosing', () => {
    const state: FarmState = {
      ...stateWith(sheepHerd()),
      inventory: [
        ...starter().inventory,
        {
          id: 'L-MIN',
          productId: 'mineral-mix',
          quantity: 10,
          unit: 'kg',
          valueCents: 1000,
        },
      ],
    };
    const alerts = domainObservationAlerts(state);
    const warning = alerts.find(
      (alert) => alert.id === 'mineral:copper-inventory:H-SHEEP',
    );
    expect(warning).toBeDefined();
    expect(warning?.enablingTool).toBe('manage_livestock');
    expect(warning?.message).toContain('sheep-mineral');
  });

  test('negative: sheep-mineral-only inventory and cattle herds raise no warning', () => {
    const clean: FarmState = {
      ...stateWith(sheepHerd()),
      inventory: [
        ...starter().inventory,
        {
          id: 'L-SHEEP-MIN',
          productId: 'sheep-mineral',
          quantity: 10,
          unit: 'kg',
          valueCents: 1000,
        },
      ],
    };
    expect(
      domainObservationAlerts(clean).some(
        (alert) => alert.id === 'mineral:copper-inventory:H-SHEEP',
      ),
    ).toBe(false);

    const cattle: FarmState = {
      ...stateWith(sheepHerd({ id: 'H-COW', speciesId: 'beef_cow_calf' })),
      inventory: [
        ...starter().inventory,
        {
          id: 'L-MIN',
          productId: 'mineral-mix',
          quantity: 10,
          unit: 'kg',
          valueCents: 1000,
        },
      ],
    };
    expect(
      domainObservationAlerts(cattle).some((alert) =>
        alert.id.startsWith('mineral:copper-inventory'),
      ),
    ).toBe(false);
  });
});

describe('sheep entity-readiness — SH-08 fractional litter', () => {
  test('positive: repeated ewe gestations average 1.5 lambs', () => {
    let herd = sheepHerd({
      breeding: { status: 'bred', daysBred: 146, species: 'ewe' },
    });
    let total = 0;
    const cycles = 40;
    for (let i = 0; i < cycles; i += 1) {
      const result = advanceHerdGestation(herd, 'night', {
        seed: 'sheep-litter-average',
        yearIndex: 0,
        day: 1,
      });
      total += (result.head ?? herd.head) - herd.head;
      herd = {
        ...herd,
        head: result.head ?? herd.head,
        ...(result.litterAccumulator !== undefined
          ? { litterAccumulator: result.litterAccumulator }
          : {}),
        breeding: { status: 'bred', daysBred: 146, species: 'ewe' },
      };
    }
    expect(total / cycles).toBeGreaterThan(1.3);
    expect(total / cycles).toBeLessThan(1.7);
  });

  test('negative: cow gestation still adds exactly one head', () => {
    const herd = sheepHerd({
      speciesId: 'beef_cow_calf',
      breeding: { status: 'bred', daysBred: 282, species: 'cow' },
    });
    const result = advanceHerdGestation(herd, 'night', {
      seed: 'cow-litter',
      yearIndex: 0,
      day: 1,
    });
    expect((result.head ?? herd.head) - herd.head).toBe(1);
  });
});

describe('sheep entity-readiness — SH-09 genetics id invariant', () => {
  test('positive: a multi-head purchase leaves unique ids that pass invariants', () => {
    const result = buyLivestock(
      starter(),
      { species: 'sheep', head: 8 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const ids = (result.state.genetics?.records ?? []).map(
      (record) => record.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('negative: duplicate genetics ids are rejected', () => {
    const base = starter();
    const record = {
      id: 'H-DUP-0-1-1',
      herdId: 'H-DUP',
      speciesId: 'sheep',
      role: 'replacement',
      status: 'active',
    } as const;
    const state: FarmState = {
      ...base,
      genetics: { ...(base.genetics ?? {}), records: [record, { ...record }] },
    };
    expect(() => assertStateInvariants(state)).toThrow();
  });
});

describe('sheep entity-readiness — SH-10 unmanaged flystrike', () => {
  function hotDay(seed: string): number {
    for (let day = 1; day <= 365; day += 1) {
      if (weatherForRunDay({ seed, yearIndex: 0, day }).tMaxC >= 28) return day;
    }
    throw new Error('no hot day found');
  }

  test('positive: unshorn unmanaged sheep accrue strike penalty and fly_control hint', () => {
    const seed = 'sheep-flystrike';
    const day = hotDay(seed);
    const discipline = herdDiscipline(sheepHerd(), {
      seed,
      day,
      yearIndex: 0,
      phase: 'night',
      night: true,
      clockOrdinal: day,
    });
    expect(discipline.healthPenalty).toBeGreaterThan(0);
    expect(discipline.notices.join(' ')).toContain('fly_control');
  });

  test('negative: shorn sheep are relieved; the sheep shear stamp does not relieve cattle', () => {
    const seed = 'sheep-flystrike';
    const day = hotDay(seed);
    const args = {
      seed,
      day,
      yearIndex: 0,
      phase: 'night',
      night: true,
      clockOrdinal: day,
    };
    const unshorn = herdDiscipline(sheepHerd(), args);
    const shorn = herdDiscipline(
      sheepHerd({
        care: { recentTasks: [], lastShearYearIndex: 0, lastShearDay: day },
      }),
      args,
    );
    expect(shorn.healthPenalty).toBeLessThan(unshorn.healthPenalty);
    const cattle = herdDiscipline(
      sheepHerd({ id: 'H-COW', speciesId: 'beef_cow_calf' }),
      args,
    );
    expect(cattle.healthPenalty).toBeGreaterThan(0);
    const stampedCattle = herdDiscipline(
      sheepHerd({
        id: 'H-COW',
        speciesId: 'beef_cow_calf',
        care: { recentTasks: [], lastShearYearIndex: 0, lastShearDay: day },
      }),
      args,
    );
    expect(stampedCattle.healthPenalty).toBe(cattle.healthPenalty);
  });
});

describe('sheep entity-readiness — SH-12 sheep-only aliases', () => {
  test('positive: sheep aliases delegate to the parasite/tag seams', () => {
    const fec = manageLivestock(stateWith(sheepHerd()), {
      action: 'famacha_score',
      herdId: 'H-SHEEP',
    });
    expect(fec.code).not.toBe('VALIDATION_ERROR');
    const tagged = manageLivestock(stateWith(sheepHerd()), {
      action: 'scrapie_tag',
      herdId: 'H-SHEEP',
      tagId: 'SCRAPIE-001',
    });
    expect(tagged.code).toBe('OK');
    expect(
      tagged.state.livestock.find((h) => h.id === 'H-SHEEP')?.animalTag,
    ).toBe('SCRAPIE-001');
  });

  test('negative: non-sheep species reject both aliases', () => {
    const cow = stateWith(
      sheepHerd({ id: 'H-COW', speciesId: 'beef_cow_calf' }),
    );
    for (const action of ['famacha_score', 'scrapie_tag']) {
      const result = manageLivestock(cow, { action, herdId: 'H-COW' });
      expect(result.code).toBe('VALIDATION_ERROR');
      expect((result.data as { reason: string }).reason).toBe(
        'sheep-only action',
      );
    }
  });
});

describe('sheep entity-readiness — SH-13 humidity reaches intake', () => {
  test('positive: a hot humid day cuts intake more than the same dry day', () => {
    const humid = heatIntakeFactor(35, 85);
    const dry = heatIntakeFactor(35, 30);
    expect(humid).toBeLessThan(dry);
  });

  test('negative: no-humidity and dry hot days keep the legacy curve', () => {
    const legacy = heatIntakeFactor(35);
    expect(heatIntakeFactor(35, 30)).toBe(legacy);
    expect(heatIntakeFactor(30, 85)).toBe(1);
  });
});

describe('sheep entity-readiness — SH-05 nightly copper dose stamp', () => {
  function copperState(speciesId = 'sheep'): FarmState {
    const herd = sheepHerd({
      speciesId,
      feedLot: { feedLotId: 'L-MIN' },
      minerals: {
        inventoryKg: 10,
        lastSupplementedYearIndex: 0,
        lastSupplementedDay: 1,
        deficiencyFlags: [],
      },
    });
    return {
      ...stateWith(herd),
      inventory: [
        ...starter().inventory,
        {
          id: 'L-MIN',
          productId: 'mineral-mix',
          quantity: 50,
          unit: 'kg',
          valueCents: 5_000,
        },
      ],
    };
  }

  test('positive: one Night tick settles the persisted dose and stamps lot/year/day', () => {
    const state = copperState();
    const clock = { ...state.clock, phase: 'night' as const };
    const next = createLivestockSystem(catalog.animals).run(state, {
      completedClock: clock,
      seed: 'sh05-copper',
    }) as FarmState;
    const herd = next.livestock.find((candidate) => candidate.id === 'H-SHEEP');
    expect(herd?.copperDoseStamps?.length).toBe(1);
    expect(herd?.copperDoseStamps?.[0]).toContain('L-MIN:0-');
    expect(herd?.healthPct ?? 100).toBeLessThan(95);
    expect(herd?.head ?? 0).toBeLessThan(40);
  });

  test('negative: a repeat on the same day does not settle twice, and non-sheep stay clean', () => {
    const state = copperState();
    const clock = { ...state.clock, phase: 'night' as const };
    const system = createLivestockSystem(catalog.animals);
    const first = system.run(state, {
      completedClock: clock,
      seed: 'sh05-repeat',
    }) as FarmState;
    const second = system.run(first, {
      completedClock: clock,
      seed: 'sh05-repeat',
    }) as FarmState;
    const stamped = second.livestock.find(
      (candidate) => candidate.id === 'H-SHEEP',
    );
    expect(stamped?.copperDoseStamps?.length).toBe(1);
    const firstHerd = first.livestock.find(
      (candidate) => candidate.id === 'H-SHEEP',
    );
    if (firstHerd === undefined) throw new Error('missing sheep herd');
    const once = applyNightlyCopperDose({
      herd: firstHerd,
      inventory: first.inventory,
      clock: { yearIndex: clock.yearIndex, day: clock.day },
      currentTick: clock.ticks,
    });
    expect(once.applied).toBe(false);

    const cattle = copperState('beef_cow_calf');
    const clean = createLivestockSystem(catalog.animals).run(cattle, {
      completedClock: clock,
      seed: 'sh05-cattle',
    }) as FarmState;
    expect(
      clean.livestock.find((candidate) => candidate.id === 'H-SHEEP')
        ?.copperDoseStamps,
    ).toBeUndefined();
  });
});

describe('sheep entity-readiness — SH-15 herd-level sire-EPD growth', () => {
  const sire = {
    id: 'SIRE-1',
    herdId: 'H-SHEEP',
    speciesId: 'sheep',
    role: 'sire' as const,
    status: 'active' as const,
    epds: { weaning_weight: 20, yearling_weight: 30 },
  };

  function grownHerd(sireId?: string): HerdState {
    return sheepHerd({
      daysSinceBirth: 50,
      avgWeightKg: 12,
      ...(sireId === undefined ? {} : { breedingInputs: { sireId } }),
    });
  }

  test('positive: a resolved sire shortens days to market and raises NAV within the band', () => {
    const herd = grownHerd('SIRE-1');
    const base = sireEpdHerdProjection({ herd });
    const projection = sireEpdHerdProjection({ herd, records: [sire] });
    expect(projection.sireResolved).toBe(true);
    expect(projection.multiplier).toBeGreaterThan(1);
    expect(projection.multiplier).toBeLessThanOrEqual(1.1);
    expect(projection.daysToMarket).toBeLessThan(base.daysToMarket);
    expect(projection.valueCents).toBeGreaterThan(herd.valueCents);
    expect(projection.valueCents).toBeLessThanOrEqual(
      Math.round(herd.valueCents * 1.1),
    );
  });

  test('negative: no sire or an unresolved id leaves the published values bit-identical', () => {
    const herd = grownHerd();
    const noSire = sireEpdHerdProjection({ herd, records: [sire] });
    expect(noSire).toEqual({
      multiplier: 1,
      daysToMarket: sireEpdHerdProjection({ herd }).daysToMarket,
      valueCents: herd.valueCents,
      sireResolved: false,
    });
    const missing = sireEpdHerdProjection({
      herd: grownHerd('NOPE'),
      records: [sire],
    });
    expect(missing.sireResolved).toBe(false);
    expect(missing.valueCents).toBe(grownHerd('NOPE').valueCents);
  });
});

describe('sheep entity-readiness — SH-01/SH-04 pre-purchase guide', () => {
  test('positive: sheep guide returns sheep prerequisites and siting block', () => {
    const tool = findTool('get_livestock_guide');
    expect(tool).toBeDefined();
    const result = tool?.invoke(starter(), { species: 'sheep' }, { catalog });
    expect(result?.code).toBe('OK');
    const data = result?.data as {
      speciesId: string;
      prerequisites: readonly string[];
      siting?: {
        housingCapHead: number;
        paddockRestDays: number;
        residualMinCm: number;
        worstCase: readonly string[];
      };
    };
    expect(data.speciesId).toBe('sheep');
    expect(data.prerequisites.join(' | ')).toContain('sheep');
    expect(data.prerequisites.join(' | ')).not.toContain('dairy_cow');
    expect(data.prerequisites.join(' | ')).not.toContain('milking_parlor');
    expect(data.siting?.housingCapHead).toBe(80);
    expect(data.siting?.paddockRestDays).toBe(21);
    expect(data.siting?.residualMinCm).toBe(8);
    expect(data.siting?.worstCase.join(' | ')).toContain('shear_wool');
  });

  test('negative: dairy and swine guides keep their own prerequisites', () => {
    const tool = findTool('get_livestock_guide');
    const dairy = tool?.invoke(
      starter(),
      { species: 'dairy_cow' },
      { catalog },
    );
    expect(dairy?.code).toBe('OK');
    const dairyData = dairy?.data as {
      prerequisites: readonly string[];
      siting?: unknown;
    };
    expect(dairyData.prerequisites.join(' | ')).toContain('dairy_cow');
    expect(dairyData.siting).toBeUndefined();

    const swine = tool?.invoke(starter(), { species: 'swine' }, { catalog });
    const swineData = swine?.data as { prerequisites: readonly string[] };
    expect(swineData.prerequisites.join(' | ')).toContain('swine');
    expect(swineData.prerequisites.join(' | ')).not.toContain('dairy_cow');
  });
});

describe('sheep entity-readiness — SH-03 forward heat-window advisory', () => {
  function hotState(care?: HerdState['care']): FarmState {
    return {
      ...stateWith(sheepHerd(care === undefined ? {} : { care })),
      clock: { ...starter().clock, yearIndex: 0, day: 140 },
    };
  }

  test('positive: an unshorn flock gets a heat-window alert naming shear_wool', () => {
    const alerts = domainObservationAlerts(hotState());
    const alert = alerts.find((item) =>
      item.id.startsWith('herd:heat_window:H-SHEEP'),
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('shear_wool');
    expect(alert?.message).toContain('shear_wool');
  });

  test('negative: a shorn flock keeps the advisory but names shelter; cool days have no alert', () => {
    const shorn = hotState({ lastShearYearIndex: 0, lastShearDay: 130 });
    const shornAlerts = domainObservationAlerts(shorn);
    const alert = shornAlerts.find((item) =>
      item.id.startsWith('herd:heat_window:H-SHEEP'),
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_livestock');
    expect(alert?.message).toContain('manage_livestock action:shelter');
    expect(alert?.message).not.toContain('shear_wool');

    const cool: FarmState = {
      ...stateWith(sheepHerd()),
      clock: { ...starter().clock, yearIndex: 0, day: 1 },
    };
    const coolAlerts = domainObservationAlerts(cool);
    const coolHeat = coolAlerts.find((item) =>
      item.id.startsWith('herd:heat_window:H-SHEEP'),
    );
    expect(coolHeat).toBeUndefined();
  });
});

describe('sheep entity-readiness — SH-05 wool unit authority', () => {
  test('positive: the kg constant derives from the live 8 lb clip', () => {
    expect(WOOL_LB_PER_SHEEP_SHEARING).toBe(8);
    expect(WOOL_KG_PER_HEAD).toBeCloseTo(
      WOOL_LB_PER_SHEEP_SHEARING * KG_PER_LB,
      10,
    );
  });
});

describe('sheep entity-readiness — SH-06 advertised parasite actions', () => {
  test('positive: drench and fec_test are advertised and dispatch', () => {
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('drench');
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('fec_test');
    const base = stateWith(sheepHerd());
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000 },
    };
    const drench = manageLivestock(state, {
      action: 'drench',
      herdId: 'H-SHEEP',
      product: 'wormer',
    });
    expect(drench.code).not.toBe('VALIDATION_ERROR');
    const fec = manageLivestock(state, {
      action: 'fec_test',
      herdId: 'H-SHEEP',
    });
    expect(fec.code).toBe('OK');
  });

  test('positive: shear is an advertised action and guards the annual clip', () => {
    expect(MANAGE_LIVESTOCK_ACTIONS).toContain('shear');
    const base = stateWith(sheepHerd());
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000 },
    };
    const first = manageLivestock(state, {
      action: 'shear',
      herdId: 'H-SHEEP',
    });
    expect(first.code).toBe('OK');
    expect((first.data as { lotId?: string }).lotId?.startsWith('WOOL-')).toBe(
      true,
    );
    const second = manageLivestock(first.state, {
      action: 'shear',
      herdId: 'H-SHEEP',
    });
    expect(second.code).toBe('ALREADY_SHEARED');
  });

  test('negative: non-sheep herds still reject the sheep aliases', () => {
    const cow = stateWith(
      sheepHerd({ id: 'H-COW', speciesId: 'beef_cow_calf' }),
    );
    for (const action of ['famacha_score', 'scrapie_tag']) {
      const result = manageLivestock(cow, { action, herdId: 'H-COW' });
      expect(result.code).toBe('VALIDATION_ERROR');
    }
  });
});

describe('sheep entity-readiness — SH-07 direct chore allowance', () => {
  test('positive: the (n+1)th FEC test reports directCharge and overtime', () => {
    const base = stateWith(sheepHerd());
    let current: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000 },
    };
    let last = manageLivestock(current, {
      action: 'fec_test',
      herdId: 'H-SHEEP',
    });
    for (let index = 0; index < 8; index += 1) {
      current = last.state;
      last = manageLivestock(current, {
        action: 'fec_test',
        herdId: 'H-SHEEP',
      });
    }
    expect(last.code).toBe('OK');
    const data = last.data as {
      directCharge?: boolean;
      overtimeCents?: number;
    };
    expect(data.directCharge).toBe(true);
    expect(data.overtimeCents ?? 0).toBeGreaterThan(0);
  });

  test('negative: a repeated scrapie_tag is refused and charged once', () => {
    const base = stateWith(sheepHerd());
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000 },
    };
    const first = manageLivestock(state, {
      action: 'scrapie_tag',
      herdId: 'H-SHEEP',
      tagId: 'SCRAPIE-001',
    });
    expect(first.code).toBe('OK');
    expect((first.data as { directCharge?: boolean }).directCharge).toBe(true);
    const second = manageLivestock(first.state, {
      action: 'scrapie_tag',
      herdId: 'H-SHEEP',
      tagId: 'SCRAPIE-002',
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(
      (second.data as { directCharge?: boolean }).directCharge,
    ).toBeUndefined();
  });
});

describe('sheep entity-readiness — SH-08 sheep lifespan from the curve', () => {
  test('positive: the sheep cull threshold follows SPECIES_GROWTH_CURVES', () => {
    const mutable = SPECIES_GROWTH_CURVES as unknown as Record<
      string,
      { lifespanDays: number }
    >;
    const original = mutable['sheep']?.lifespanDays ?? 0;
    try {
      if (mutable['sheep'] !== undefined) {
        mutable['sheep'].lifespanDays = 1000;
      }
      const aged = cullClassForHerd(sheepHerd({ daysSinceBirth: 1000 }));
      expect(aged.cullClass).toBe('lame_ewe');
      expect(aged.reason).toContain('1000 d lifespan');
      const young = cullClassForHerd(sheepHerd({ daysSinceBirth: 999 }));
      expect(young.cullClass).toBe('prime');
    } finally {
      if (mutable['sheep'] !== undefined) {
        mutable['sheep'].lifespanDays = original;
      }
    }
  });

  test('negative: a low-condition ewe still culls independently of age', () => {
    const lame = cullClassForHerd(
      sheepHerd({ daysSinceBirth: 100, conditionScore: 1 }),
    );
    expect(lame.cullClass).toBe('lame_ewe');
  });
});
