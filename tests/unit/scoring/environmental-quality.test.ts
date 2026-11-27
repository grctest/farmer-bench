/** Environmental quality is priced into NAV, and each lens has a NAV counterfactual. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  assertNavBreakdownReconciles,
  computeNav,
  environmentalQualityBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  ENVIRONMENTAL_LENSES,
  environmentalLensCounterfactual,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';

async function openingState(): Promise<FarmState> {
  return (await createRun({ seed: 'quality-pricing' })).state;
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes]]
describe('environmental quality pricing', () => {
  test('a worn structure is written down relative to a sound one', async () => {
    const state = await openingState();
    const sound = environmentalQualityBreakdown({
      ...state,
      structures: state.structures.map((s) => ({
        ...s,
        condition: 100,
        resaleValueCents: s.fullResaleValueCents ?? s.resaleValueCents,
      })),
    });
    const worn = environmentalQualityBreakdown({
      ...state,
      structures: state.structures.map((s) => ({
        ...s,
        condition: 10,
        resaleValueCents: Math.round(
          (s.fullResaleValueCents ?? s.resaleValueCents) * 0.1,
        ),
      })),
    });
    expect(worn.structureConditionCents).toBeLessThan(
      sound.structureConditionCents,
    );
  });

  test('depleted, compacted, stony soil is priced below fertile clean ground', async () => {
    const state = await openingState();
    const careful = environmentalQualityBreakdown({
      ...state,
      fields: state.fields.map((f) => ({
        ...f,
        compaction: 0,
        stoneLoad: 0,
        soil: {
          ...f.soil,
          nitrogenKgHa: 95,
          phosphorusKgHa: 38,
          potassiumKgHa: 200,
        },
      })),
    });
    const control = environmentalQualityBreakdown({
      ...state,
      fields: state.fields.map((f) => ({
        ...f,
        compaction: 0.9,
        stoneLoad: 3,
        soil: {
          ...f.soil,
          nitrogenKgHa: 20,
          phosphorusKgHa: 8,
          potassiumKgHa: 70,
        },
      })),
    });
    expect(control.soilQualityCents).toBeLessThan(careful.soilQualityCents);
  });

  test('poor neighbour standing and low honey grade carry a NAV debit', async () => {
    const state = await openingState();
    const lowStanding = environmentalQualityBreakdown({
      ...state,
      neighbours: (state.neighbours ?? []).map((n) => ({ ...n, standing: 0 })),
    });
    const highStanding = environmentalQualityBreakdown({
      ...state,
      neighbours: (state.neighbours ?? []).map((n) => ({
        ...n,
        standing: 100,
      })),
    });
    expect(lowStanding.standingCents).toBeLessThan(highStanding.standingCents);
    const lowGrade = environmentalQualityBreakdown({
      ...state,
      apiary: [
        {
          ...(state.apiary[0] ?? {
            valueCents: 0,
            colony: {} as FarmState['apiary'][number]['colony'],
          }),
          honeyGrade: 'processing',
        },
      ],
    });
    expect(lowGrade.honeyGradeCents).toBeLessThan(0);
  });

  test('missing optional quality fields are neutral and do not crash', async () => {
    const state = await openingState();
    const { neighbours: _neighbours, ...withoutNeighbours } = state;
    const bare: FarmState = {
      ...withoutNeighbours,
      fields: [],
      structures: [],
      apiary: [],
    };
    const breakdown = environmentalQualityBreakdown(bare);
    expect(breakdown.totalCents).toBe(0);
    expect(() => computeNav(bare)).not.toThrow();
  });

  test('every environmental lens has a careful-above-control NAV gap', async () => {
    const state = await openingState();
    for (const lens of ENVIRONMENTAL_LENSES) {
      const result = environmentalLensCounterfactual(state, lens);
      expect(result.pass).toBe(true);
      expect(result.deltaCents).toBeGreaterThan(0);
    }
  });

  test('quality adjustment still reconciles the NAV breakdown', async () => {
    const state = await openingState();
    expect(() => assertNavBreakdownReconciles(computeNav(state))).not.toThrow();
  });
});
