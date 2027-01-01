/** Wave-2 health and disease regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  runHealthDiagnostic,
  scheduleHealthProgramme,
} from '../../src/farmbench/engine/herd-health-programme.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import {
  advanceHerdDisease,
  pathogensForHerd,
  programmeCoveragePct,
  VACCINATION_MIN_INTERVAL_DAYS,
  vaccinateHerd,
  vaccinationCoverageFor,
} from '../../src/farmbench/engine/livestock-disease.ts';
import { healthCoverageRiskFactor } from '../../src/farmbench/engine/livestock-health.ts';
import {
  depopulationPlan,
  isNotifiablePathogen,
  NATURAL_NOTIFIABLE_CLASSIFICATIONS,
  notifiableClassificationFor,
  orderStandstill,
  REPORTABLE_PATHOGENS,
  standstillStatus,
} from '../../src/farmbench/engine/livestock-reportable.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
  HerdVaccinationRecord,
} from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#w2-health]]
const catalog = await loadCatalogBundle();
const HERD = 'H-001';
const DAY = 30;
const YEAR = 0;
const clock = { day: DAY, yearIndex: YEAR, phase: 'night' };

function bareHerd(): HerdState {
  return {
    id: 'H-TEST',
    speciesId: 'dairy_cow',
    head: 10,
    valueCents: 100_000,
    healthPct: 90,
  };
}

function doses(
  pathogen: string,
  count: number,
  expiresYearIndex = 1,
  expiresDay = 365,
): HerdVaccinationRecord[] {
  return Array.from({ length: count }, () => ({
    pathogen,
    yearIndex: 0,
    day: 1,
    expiresDay,
    expiresYearIndex,
  }));
}

const diseaseInput = {
  day: DAY,
  yearIndex: YEAR,
  phase: 'night',
  densityRatio: 2,
  ranging: false,
  introductionMultiplier: 10,
};

function infectionSeed(herd: HerdState): string {
  for (let index = 0; index < 5000; index += 1) {
    const seed = `w2-health-${index}`;
    const result = advanceHerdDisease(herd, { ...diseaseInput, seed });
    if (result.newInfection !== null) return seed;
  }
  throw new Error('no infection seed found');
}

describe('livestock disease vaccination coverage', () => {
  test('a matching live dose grants coverage scaled by efficacy', () => {
    const herd = bareHerd();
    expect(vaccinationCoverageFor(herd, 'respiratory', clock)).toBe(0);
    const dosed: HerdState = {
      ...herd,
      vaccinations: [...doses('respiratory', 1), ...doses('enteric', 4)],
    };
    expect(vaccinationCoverageFor(dosed, 'respiratory', clock)).toBeCloseTo(
      0.25,
    );
    const weak: HerdState = {
      ...herd,
      vaccinations: [
        {
          ...(doses('respiratory', 1)[0] as HerdVaccinationRecord),
          efficacy: 0.5,
        } as HerdVaccinationRecord,
      ],
    };
    expect(vaccinationCoverageFor(weak, 'respiratory', clock)).toBeCloseTo(
      0.125,
    );
    expect(
      vaccinationCoverageFor(dosed, 'respiratory', clock, 0.5),
    ).toBeCloseTo(0.125);
  });

  test('expired doses lapse only at the year boundary', () => {
    const record = doses('respiratory', 1, 1, 10)[0] as HerdVaccinationRecord;
    const herd: HerdState = { ...bareHerd(), vaccinations: [record] };
    expect(
      vaccinationCoverageFor(herd, 'respiratory', {
        day: 364,
        yearIndex: 0,
      }),
    ).toBeCloseTo(0.25);
    expect(
      vaccinationCoverageFor(herd, 'respiratory', {
        day: 1,
        yearIndex: 1,
      }),
    ).toBeCloseTo(0.25);
    expect(
      vaccinationCoverageFor(herd, 'respiratory', {
        day: 11,
        yearIndex: 1,
      }),
    ).toBe(0);
  });

  test('irrelevant and expired records do not zero the infection risk', () => {
    const herd = bareHerd();
    const seed = infectionSeed(herd);
    expect(
      advanceHerdDisease(herd, { ...diseaseInput, seed }).newInfection,
    ).not.toBeNull();
    const pathogens = pathogensForHerd(herd);
    const striking =
      pathogens[Math.abs(DAY + herd.id.length) % pathogens.length];
    if (striking === undefined) throw new Error('no striking pathogen');
    for (const pathogen of pathogens.filter((entry) => entry !== striking)) {
      const irrelevant: HerdState = {
        ...bareHerd(),
        vaccinations: doses(pathogen, 4),
      };
      expect(
        advanceHerdDisease(irrelevant, { ...diseaseInput, seed }).newInfection,
      ).not.toBeNull();
    }
    const expired: HerdState = {
      ...bareHerd(),
      vaccinations: doses(striking, 4, 0, 1),
    };
    expect(
      advanceHerdDisease(expired, { ...diseaseInput, seed }).newInfection,
    ).not.toBeNull();
    const protectedHerd: HerdState = {
      ...bareHerd(),
      vaccinations: doses(striking, 4),
    };
    expect(
      advanceHerdDisease(protectedHerd, { ...diseaseInput, seed }).newInfection,
    ).toBeNull();
  });

  test('vaccinateHerd enforces a minimum interval per pathogen', () => {
    const first = vaccinateHerd(bareHerd(), 'respiratory', {
      day: 10,
      yearIndex: 0,
    });
    const early = vaccinateHerd(first, 'respiratory', {
      day: 10 + VACCINATION_MIN_INTERVAL_DAYS - 1,
      yearIndex: 0,
    });
    expect(early.vaccinations).toHaveLength(1);
    const later = vaccinateHerd(first, 'respiratory', {
      day: 10 + VACCINATION_MIN_INTERVAL_DAYS,
      yearIndex: 0,
    });
    expect(later.vaccinations).toHaveLength(2);
    const otherPathogen = vaccinateHerd(first, 'enteric', {
      day: 11,
      yearIndex: 0,
    });
    expect(otherPathogen.vaccinations).toHaveLength(2);
  });
});

describe('programme vaccination cold chain', () => {
  function scheduled(): FarmState {
    const base = buildStartingState(catalog);
    const result = scheduleHealthProgramme(base, HERD, 'vaccinate', base.clock);
    if (!result.ok) throw new Error('schedule failed');
    return result.state;
  }

  test('a sound fridge records a programme vaccination with efficacy data', () => {
    const state = scheduled();
    const result = runHealthDiagnostic(
      state,
      HERD,
      'vaccinate',
      1,
      state.clock,
      'w2-vaccine-good',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('diagnostic failed');
    expect(result.data.vaccineEfficacy).toBe(1);
    expect(result.data.vaccineEffective).toBe(true);
    const herd = result.state.livestock.find((entry) => entry.id === HERD);
    expect(herd?.vaccinations?.length).toBe(1);
  });

  test('a warmed fridge suppresses the programme vaccination', () => {
    const state = scheduled();
    const warmed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          fridgeTempC: 20,
          fridgeExcursions: 10,
        },
      },
    };
    const result = runHealthDiagnostic(
      warmed,
      HERD,
      'vaccinate',
      1,
      warmed.clock,
      'w2-vaccine-warm',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('diagnostic failed');
    expect(result.data.vaccineEfficacy).toBe(0);
    expect(result.data.vaccineEffective).toBe(false);
    const herd = result.state.livestock.find((entry) => entry.id === HERD);
    expect(herd?.vaccinations ?? []).toHaveLength(0);
  });
});

describe('notifiable natural outbreaks', () => {
  test('a live natural pathogen is reportable and depopulable', () => {
    expect(REPORTABLE_PATHOGENS as readonly string[]).toContain('respiratory');
    expect(Object.values(NATURAL_NOTIFIABLE_CLASSIFICATIONS)).toContain(
      'respiratory',
    );
    expect(isNotifiablePathogen('respiratory')).toBe(true);
    const outbreak: HerdState = {
      ...bareHerd(),
      disease: {
        pathogen: 'respiratory',
        severity: 0.6,
        daysRemaining: 14,
        quarantined: true,
      },
    };
    expect(notifiableClassificationFor(outbreak)).toBe('respiratory');
    const order = orderStandstill(outbreak, {
      pathogen: outbreak.disease?.pathogen ?? 'respiratory',
    });
    expect(order.reportable).toBe(true);
    expect(standstillStatus(order.herd).reportable).toBe(true);
    const plan = depopulationPlan(order.herd, {
      headCount: 5,
      reason: 'containment',
    });
    expect(plan.allowed).toBe(true);
    expect(plan.indemnityCents).toBe(Math.round(plan.valueRemovedCents * 0.5));
  });
});

describe('live cold-chain efficacy reaches the night tick', () => {
  const seed = 'cc-202638';

  function night(state: FarmState): FarmState {
    const system = createLivestockSystem(catalog.animals);
    return system.run(state, {
      completedClock: { ...state.clock, phase: 'night' as const },
      seed,
    }) as FarmState;
  }

  function withDose(state: FarmState, excursions: number): FarmState {
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          fridgeTempC: 20,
          fridgeExcursions: excursions,
        },
      },
      livestock: state.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              vaccinations: [
                {
                  pathogen: 'respiratory',
                  yearIndex: 0,
                  day: 1,
                  expiresYearIndex: 1,
                  expiresDay: 1,
                  efficacy: 1,
                },
              ],
            }
          : herd,
      ),
    };
  }

  function diseased(state: FarmState): string | undefined {
    return state.livestock.find((herd) => herd.id === HERD)?.disease?.pathogen;
  }

  test('a later fridge excursion re-degrades an existing full-potency record', () => {
    const starting = buildStartingState(catalog);
    const base: FarmState = {
      ...starting,
      clock: { ...starting.clock, day: 3 },
    };
    expect(diseased(night(withDose(base, 0)))).toBeUndefined();
    expect(diseased(night(withDose(base, 10)))).toBe('respiratory');
  });
});

describe('programme coverage feeds the night disease multiplier', () => {
  test('coverage is null without tasks and bounded to 0..100', () => {
    expect(programmeCoveragePct(bareHerd(), clock)).toBeNull();
    expect(healthCoverageRiskFactor(0)).toBe(1);
    expect(healthCoverageRiskFactor(100)).toBe(0.5);
    expect(healthCoverageRiskFactor(500)).toBe(0.5);
  });

  test('full coverage lowers the night infection draw', () => {
    let riskySeed: string | undefined;
    for (let index = 0; index < 5000; index += 1) {
      const seed = `w2-coverage-${index}`;
      const result = advanceHerdDisease(bareHerd(), {
        ...diseaseInput,
        seed,
        coveragePct: 0,
      });
      if (result.newInfection !== null) {
        riskySeed = seed;
        break;
      }
    }
    if (riskySeed === undefined) throw new Error('no risky seed found');
    expect(
      advanceHerdDisease(bareHerd(), {
        ...diseaseInput,
        seed: riskySeed,
        coveragePct: 0,
      }).newInfection,
    ).not.toBeNull();
    expect(
      advanceHerdDisease(bareHerd(), {
        ...diseaseInput,
        seed: riskySeed,
        coveragePct: 100,
      }).newInfection,
    ).toBeNull();
  });
});
