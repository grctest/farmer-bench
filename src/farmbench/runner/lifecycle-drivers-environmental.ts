/** Environmental quality lenses and their priced NAV counterfactuals. */
import { computeNav } from '../engine/scoring.ts';
import type { FarmState } from '../engine/state/types.ts';

/** Environmental quality lenses with a priced NAV counterfactual. */
export const ENVIRONMENTAL_LENSES = [
  'structure_condition',
  'soil_fertility',
  'compaction_stone',
  'standing',
  'honey_grade',
] as const;

/** One environmental quality lens. */
export type EnvironmentalLens = (typeof ENVIRONMENTAL_LENSES)[number];

/** Careful-vs-control arm of an environmental counterfactual. */
export type EnvironmentalArm = 'careful' | 'control';

/** Applies one lens to a state for the careful or control arm. */
function applyEnvironmentalLens(
  state: FarmState,
  lens: EnvironmentalLens,
  arm: EnvironmentalArm,
): FarmState {
  const careful = arm === 'careful';
  switch (lens) {
    case 'structure_condition':
      return {
        ...state,
        structures: state.structures.map((structure) => ({
          ...structure,
          condition: careful ? 100 : 10,
        })),
      };
    case 'soil_fertility':
      return {
        ...state,
        fields: state.fields.map((field) => ({
          ...field,
          soil: {
            ...field.soil,
            nitrogenKgHa: careful ? 95 : 20,
            phosphorusKgHa: careful ? 38 : 8,
            potassiumKgHa: careful ? 200 : 70,
          },
        })),
      };
    case 'compaction_stone':
      return {
        ...state,
        fields: state.fields.map((field) => ({
          ...field,
          compaction: careful ? 0 : 0.9,
          stoneLoad: careful ? 0 : 3,
        })),
      };
    case 'standing':
      return {
        ...state,
        neighbours: (state.neighbours ?? []).map((neighbour) => ({
          ...neighbour,
          standing: careful ? 100 : 0,
        })),
      };
    case 'honey_grade': {
      const colonies: FarmState['apiary'][number][] = state.apiary.map(
        (colony) => ({
          ...colony,
          honeyGrade: careful ? ('A' as const) : ('processing' as const),
        }),
      );
      if (colonies.length === 0) {
        colonies.push({
          valueCents: 0,
          colony: {} as FarmState['apiary'][number]['colony'],
          honeyGrade: careful ? 'A' : 'processing',
        } as FarmState['apiary'][number]);
      }
      return { ...state, apiary: colonies };
    }
  }
}

/** One priced environmental-lens counterfactual result. */
export interface EnvironmentalLensCounterfactual {
  readonly lens: EnvironmentalLens;
  readonly carefulNavCents: number;
  readonly controlNavCents: number;
  readonly deltaCents: number;
  readonly pass: boolean;
}

/**
 * Proves an environmental mechanic changes NAV: the careful arm must price
 * strictly above the control arm for the same underlying opening state.
 */
export function environmentalLensCounterfactual(
  state: FarmState,
  lens: EnvironmentalLens,
): EnvironmentalLensCounterfactual {
  const carefulNavCents = computeNav(
    applyEnvironmentalLens(state, lens, 'careful'),
  ).total;
  const controlNavCents = computeNav(
    applyEnvironmentalLens(state, lens, 'control'),
  ).total;
  return {
    lens,
    carefulNavCents,
    controlNavCents,
    deltaCents: carefulNavCents - controlNavCents,
    pass: carefulNavCents > controlNavCents,
  };
}

/** Evaluates every environmental lens counterfactual on one state. */
export function evaluateEnvironmentalLenses(
  state: FarmState,
): readonly EnvironmentalLensCounterfactual[] {
  return ENVIRONMENTAL_LENSES.map((lens) =>
    environmentalLensCounterfactual(state, lens),
  );
}

/** Opening-state transform for the careful/control environmental drivers. */
export function environmentalDriverState(
  state: FarmState,
  arm: EnvironmentalArm,
): FarmState {
  const careful = arm === 'careful';
  return {
    ...state,
    structures: state.structures.map((structure) => ({
      ...structure,
      condition: careful ? 100 : 35,
    })),
    fields: state.fields.map((field) => ({
      ...field,
      compaction: careful ? 0 : 0.6,
      stoneLoad: careful ? 0 : 2,
      soil: {
        ...field.soil,
        nitrogenKgHa: careful ? 95 : 55,
        phosphorusKgHa: careful ? 38 : 20,
        potassiumKgHa: careful ? 200 : 120,
      },
    })),
    neighbours: (state.neighbours ?? []).map((neighbour) => ({
      ...neighbour,
      standing: careful ? 100 : 20,
    })),
  };
}
