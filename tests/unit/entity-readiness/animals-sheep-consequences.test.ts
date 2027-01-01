/** Consequences regression tests for the sheep report (06-sheep). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  woolGradeForHerd,
  woolMoistureTaintForState,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import {
  donationOutletDecision,
  neighbourSaleBlock,
} from '../../../src/farmbench/engine/community.ts';
import {
  advancePaddocksNight,
  PADDOCK_FENCE_BREAK_WIND_MS,
  paddockAccessGate,
} from '../../../src/farmbench/engine/grazing.ts';
import { cullClassForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { recordTreatment } from '../../../src/farmbench/engine/livestock-health.ts';
import {
  herdLamenessScoreForState,
  lamenessScoreForHerd,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { sheepCarcassGradeForHerd as gradeFromProcessing } from '../../../src/farmbench/engine/livestock-processing.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { publishWeatherSeed } from '../../../src/farmbench/engine/run-config.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  performSpeciesChore,
  registerSpeciesDetail,
} from '../../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  cullQuoteForHerd,
  manageLivestock,
} from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { cropAnimalExpansionToolEntries } from '../../../src/farmbench/tools/registry/crop-animal-expansion.ts';
import { foundationToolEntries } from '../../../src/farmbench/tools/registry/foundation.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-sheep-consequences]]
const catalog = await loadCatalogBundle();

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

function stateWith(
  herd: HerdState,
  overrides: Partial<FarmState> = {},
): FarmState {
  return { ...buildStartingState(catalog), livestock: [herd], ...overrides };
}

function wetStateWith(herd: HerdState): FarmState {
  const base = publishWeatherSeed(stateWith(herd), 'sheep-wet');
  return { ...base, clock: { ...base.clock, day: 43 } };
}

function toolByName<T extends { readonly tool: { readonly name: string } }>(
  entries: readonly T[],
  name: string,
): T['tool'] {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool ${name}`);
  return entry.tool;
}

describe('06-sheep F-01 — graded lameness reaches cull, grade and auction', () => {
  test('positive: a cull-lame ewe classes lame_ewe and grades below prime', () => {
    const herd = sheepHerd({
      head: 90,
      healthPct: 90,
      conditionScore: 3,
      parasiteProgramme: { lastFootbathYearIndex: 0, lastFootbathDay: 1 },
    });
    const state = wetStateWith(herd);
    const lameness = herdLamenessScoreForState(state, herd);
    expect(lameness).toBeGreaterThanOrEqual(2);
    const assessment = cullClassForHerd(herd, { lamenessScore: lameness });
    expect(assessment.cullClass).toBe('lame_ewe');
    expect(gradeFromProcessing(herd, { lamenessScore: lameness })).not.toBe(
      'A',
    );
    expect(gradeFromProcessing(herd, { lamenessScore: lameness })).toBe(
      gradeFromProcessing(herd, { lamenessScore: lameness }),
    );
  });

  test('negative: a fresh footbath clears the wet lameness point', () => {
    const herd = sheepHerd({
      head: 90,
      healthPct: 90,
      conditionScore: 3,
      parasiteProgramme: { lastFootbathYearIndex: 0, lastFootbathDay: 42 },
    });
    const state = wetStateWith(herd);
    expect(herdLamenessScoreForState(state, herd)).toBeLessThan(2);
    const quote = cullQuoteForHerd(state, herd);
    expect(quote.cullClass).toBe('prime');
  });
});

describe('06-sheep F-02 — overdue shear alert is observable', () => {
  test('positive: a 400-day-unshorn flock emits a shear alert naming shear_wool', () => {
    const base = buildStartingState(catalog);
    const herd = sheepHerd({
      care: {
        recentTasks: [],
        lastShearYearIndex: 0,
        lastShearDay: 1,
      },
      woolLastShearYearIndex: 0,
    });
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 36 },
      livestock: [herd],
    };
    const observation = buildObservation(state, { catalog });
    const alert = observation.alerts.find(
      (candidate) => candidate.id === 'sheep:H-SHEEP:shear_due',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('shear_wool');
    expect(observation.herds[0]?.wool?.grade).toBe('C');

    const statusTool = toolByName(foundationToolEntries, 'get_herd_status');
    const status = statusTool.invoke(state, { herdId: 'H-SHEEP' });
    const alerts = (
      status.data as {
        herds: { alerts: { code: string; enablingTool: string }[] }[];
      }
    ).herds[0]?.alerts;
    expect(
      alerts?.some(
        (candidate) =>
          candidate.code === 'SHEAR_DUE' &&
          candidate.enablingTool === 'shear_wool',
      ),
    ).toBe(true);
  });

  test('negative: a shorn flock has no shear alert', () => {
    const herd = sheepHerd({
      woolLastShearYearIndex: 0,
      care: {
        recentTasks: [],
        lastShearYearIndex: 0,
        lastShearDay: 1,
      },
    });
    const state = stateWith(herd);
    const observation = buildObservation(state, { catalog });
    expect(
      observation.alerts.some(
        (candidate) => candidate.id === 'sheep:H-SHEEP:shear_due',
      ),
    ).toBe(false);
  });
});

describe('06-sheep F-03 — direct mineral copper records a dose stamp', () => {
  function copperState(productId: 'mineral-mix' | 'sheep-mineral'): FarmState {
    const base = stateWith(sheepHerd({ head: 10 }));
    return {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-MIN',
          productId,
          quantity: 50,
          unit: 'kg',
          valueCents: 5_000,
        },
      ],
    };
  }

  test('negative: cattle mineral doses copper and stamps the lot/day', () => {
    const state = copperState('mineral-mix');
    const result = manageLivestock(
      state,
      {
        action: 'minerals',
        herdId: 'H-SHEEP',
        inventoryLotId: 'L-MIN',
        quantityKg: 4,
      },
      { catalog },
    );
    expect(result.code).toBe('COPPER_TOXICITY');
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === 'H-SHEEP',
    );
    expect(herd?.copperDoseStamps?.length).toBe(1);
    expect(herd?.copperDoseStamps?.[0]).toContain('L-MIN:0-');

    const replay = manageLivestock(
      result.state,
      {
        action: 'minerals',
        herdId: 'H-SHEEP',
        inventoryLotId: 'L-MIN',
        quantityKg: 1,
      },
      { catalog },
    );
    const replayed = replay.state.livestock.find(
      (candidate) => candidate.id === 'H-SHEEP',
    );
    expect(replayed?.copperDoseStamps?.length).toBe(1);
    expect(
      replay.state.ledger.postings.filter((posting) =>
        posting.memo?.includes('Copper toxicity treatment'),
      ).length,
    ).toBe(
      result.state.ledger.postings.filter((posting) =>
        posting.memo?.includes('Copper toxicity treatment'),
      ).length,
    );
  });

  test('positive: the copper-free sheep bag never stamps or poisons', () => {
    const state = copperState('sheep-mineral');
    const result = manageLivestock(
      state,
      {
        action: 'minerals',
        herdId: 'H-SHEEP',
        inventoryLotId: 'L-MIN',
        quantityKg: 4,
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === 'H-SHEEP',
    );
    expect(herd?.copperDoseStamps).toBeUndefined();
    expect(herd?.treatments ?? []).toEqual([]);
  });
});

describe('06-sheep F-04 — restock preserves copper, shear and parasite history', () => {
  test('negative: a retired herd carries its stamps onto the replacement id', () => {
    const base = buildStartingState(catalog);
    const retired = sheepHerd({
      id: 'H-OLD',
      head: 0,
      copperDoseStamps: ['L-MIN:0-1', 'L-MIN:0-2', 'L-MIN:0-3'],
      woolLastShearYearIndex: 0,
      parasiteProgramme: { lastFecYearIndex: 0, lastFecDay: 1, fecEpg: 300 },
      care: { recentTasks: [], lastShearYearIndex: 0, lastShearDay: 1 },
      tickMortalityDebt: 0.5,
    });
    const state = { ...base, livestock: [retired] };
    const result = buyLivestock(
      state,
      {
        speciesId: 'sheep',
        head: 10,
        replacesHerdId: 'H-OLD',
      },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const newId = (result.data as { herdId: string }).herdId;
    const replacement = result.state.livestock.find(
      (candidate) => candidate.id === newId,
    );
    expect(replacement?.copperDoseStamps).toEqual([
      'L-MIN:0-1',
      'L-MIN:0-2',
      'L-MIN:0-3',
    ]);
    expect(replacement?.woolLastShearYearIndex).toBe(0);
    expect(replacement?.parasiteProgramme?.fecEpg).toBe(300);
    expect(replacement?.care?.lastShearYearIndex).toBe(0);
    expect(replacement?.tickMortalityDebt).toBe(0.5);
  });

  test('positive: a brand-new herd id starts with no stamps', () => {
    const base = buildStartingState(catalog);
    const result = buyLivestock(
      base,
      { speciesId: 'sheep', head: 10 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const newId = (result.data as { herdId: string }).herdId;
    const replacement = result.state.livestock.find(
      (candidate) => candidate.id === newId,
    );
    expect(replacement?.copperDoseStamps).toBeUndefined();
    expect(replacement?.woolLastShearYearIndex).toBeUndefined();
  });
});

describe('06-sheep F-05 / F-11 — shear_wool charges the shear cost and reports the lot', () => {
  test('negative: shear_wool posts one 2,000c debit and returns lot details', () => {
    const base = stateWith(sheepHerd({ head: 10 }));
    const beforeCash = base.finance.cashCents;
    const tool = toolByName(cropAnimalExpansionToolEntries, 'shear_wool');
    const result = tool.invoke(base, { herdId: 'H-SHEEP' });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(beforeCash - 2_000);
    const data = result.data as {
      quantityLb: number;
      lotId: string;
      grade: string;
      valueCents: number;
      costCents: number;
    };
    expect(data.quantityLb).toBe(80);
    expect(data.lotId).toBe('WOOL-0-H-SHEEP');
    expect(data.grade).toBe('B');
    expect(data.valueCents).toBeGreaterThan(0);
    expect(data.costCents).toBe(2_000);

    const replay = tool.invoke(result.state, { herdId: 'H-SHEEP' });
    expect(replay.code).toBe('ALREADY_SHEARED');
    expect(replay.state.finance.cashCents).toBe(result.state.finance.cashCents);
  });
});

describe('06-sheep F-06 — severe wind breaks a paddock fence', () => {
  function paddock() {
    return {
      id: 'P-1',
      acres: 5,
      forageKgHa: 2_000,
      forageCeilingKgHa: 2_000,
      forageCeilingMaxKgHa: 2_000,
      restDays: 25,
      residualCm: 10,
      parasiteLoad: 0,
      fenceOk: true,
      waterHeated: true,
    };
  }

  test('negative: a gale night flips fenceOk false and blocks access', () => {
    const [broken] = advancePaddocksNight([paddock()], {
      cropYearDay: 100,
      rainMm: 5,
      windMs: PADDOCK_FENCE_BREAK_WIND_MS,
    });
    expect(broken?.fenceOk).toBe(false);
    expect(
      paddockAccessGate({
        paddockId: 'P-1',
        fenceOk: broken?.fenceOk ?? true,
        waterHeated: true,
        tMinC: 15,
      }).code,
    ).toBe('FENCE_DOWN');
  });

  test('positive: a calm night leaves the fence standing', () => {
    const [intact] = advancePaddocksNight([paddock()], {
      cropYearDay: 100,
      rainMm: 5,
      windMs: PADDOCK_FENCE_BREAK_WIND_MS - 1,
    });
    expect(intact?.fenceOk).toBe(true);
  });
});

describe('06-sheep F-08 — species chores refresh the programme stamps', () => {
  test('negative: parasite_check stamps the FEC but does not clear a stale footbath', () => {
    const registered = registerSpeciesDetail(
      stateWith(sheepHerd({ head: 40 })),
      'H-SHEEP',
    );
    if (!registered.ok) throw new TypeError('register failed');
    const afterParasite = performSpeciesChore(
      registered.state,
      'H-SHEEP',
      'parasite_check',
      registered.state.clock,
    );
    if (!afterParasite.ok) throw new TypeError('chore failed');
    const herd = afterParasite.state.livestock.find(
      (candidate) => candidate.id === 'H-SHEEP',
    );
    expect(herd?.parasiteProgramme?.lastFecYearIndex).toBe(0);
    expect(herd?.parasiteProgramme?.lastFecDay).toBe(1);
    const wet = wetStateWith(herd ?? sheepHerd());
    expect(
      lamenessScoreForHerd(herd ?? sheepHerd(), 3, { wet: true }),
    ).toBeGreaterThanOrEqual(1);
    expect(
      herdLamenessScoreForState(wet, herd ?? sheepHerd()),
    ).toBeGreaterThanOrEqual(1);
  });

  test('positive: hoof_check refreshes the footbath stamp and clears wet lameness', () => {
    const registered = registerSpeciesDetail(
      wetStateWith(sheepHerd({ head: 40 })),
      'H-SHEEP',
    );
    if (!registered.ok) throw new TypeError('register failed');
    const afterHoof = performSpeciesChore(
      registered.state,
      'H-SHEEP',
      'hoof_check',
      registered.state.clock,
    );
    if (!afterHoof.ok) throw new TypeError('chore failed');
    const herd = afterHoof.state.livestock.find(
      (candidate) => candidate.id === 'H-SHEEP',
    );
    if (herd === undefined) throw new TypeError('missing herd');
    expect(herd.parasiteProgramme?.lastFootbathDay).toBe(43);
    expect(herdLamenessScoreForState(afterHoof.state, herd)).toBe(0);
  });
});

describe('06-sheep F-09 — shared outlets re-read the source herd withdrawal', () => {
  function lotFrom(herdId: string) {
    return {
      id: `L-LAMB-${herdId}`,
      productId: 'lamb',
      quantity: 100,
      unit: 'lb',
      valueCents: 10_000,
      origin: { herdId, day: 1, yearIndex: 0 },
    };
  }

  test('negative: a withdrawn source herd raises the residue refusal on donation/trade', () => {
    const base = stateWith(sheepHerd({ head: 10 }));
    const treatment = recordTreatment('H-SHEEP', 'oxytetracycline', 0, 8);
    const baseHerd = base.livestock[0];
    if (baseHerd === undefined) throw new TypeError('missing base herd');
    const state: FarmState = {
      ...base,
      livestock: [{ ...baseHerd, treatments: [treatment] }],
    };
    const lot = lotFrom('H-SHEEP');
    const refused = ['a', 'b', 'c', 'd', 'e', 'f'].some(
      (seed) =>
        donationOutletDecision(state, lot, undefined, seed).allowed === false,
    );
    expect(refused).toBe(true);
    const tradeRefused = ['a', 'b', 'c', 'd', 'e', 'f'].some(
      (seed) => neighbourSaleBlock(state, 'lamb', lot, seed) !== null,
    );
    expect(tradeRefused).toBe(true);
  });

  test('positive: a clean source herd lot donates and trades', () => {
    const state = stateWith(sheepHerd({ head: 10 }));
    const lot = lotFrom('H-SHEEP');
    expect(donationOutletDecision(state, lot, undefined, 'a').allowed).toBe(
      true,
    );
    expect(neighbourSaleBlock(state, 'lamb', lot, 'a')).toBeNull();
  });
});

describe('06-sheep F-10 — a wet shear day moisture-taints the fleece', () => {
  test('negative: a wet day grades A -> B, a dry day stays A', () => {
    const herd = sheepHerd({
      head: 40,
      healthPct: 95,
      care: {
        recentTasks: [],
        lastShearYearIndex: 0,
        lastShearDay: 1,
      },
    });
    const wet = wetStateWith(herd);
    expect(woolMoistureTaintForState(wet, herd)).toBe(true);
    expect(
      woolGradeForHerd(herd, wet.clock, {
        moistureTaint: woolMoistureTaintForState(wet, herd),
      }),
    ).toBe('B');

    const dry = stateWith(herd, {
      clock: { ...buildStartingState(catalog).clock, day: 1 },
    });
    expect(woolMoistureTaintForState(dry, herd)).toBe(false);
    expect(
      woolGradeForHerd(herd, dry.clock, {
        moistureTaint: woolMoistureTaintForState(dry, herd),
      }),
    ).toBe('A');
  });
});
