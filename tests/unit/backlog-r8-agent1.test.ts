/** Round-8 market observations: saleable-lot quote age. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r8-agent1]]
const base = await createRun({ seed: 'r8-agent1' });

describe('round-8 saleable lot quote age', () => {
  test('a stale market close publishes the quote day and its age', () => {
    const state = {
      ...base.state,
      clock: { ...base.state.clock, yearIndex: 0, day: 4 },
      market: {
        ...(base.state.market ?? {
          pricesCents: {},
          basePricesCents: {},
          priceProvenance: {},
        }),
        lastClose: { yearIndex: 0, day: 1 },
      },
    } as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    const lot = observation.sales?.saleableLots?.[0];
    expect(lot?.quoteYearIndex).toBe(0);
    expect(lot?.quoteDay).toBe(1);
    expect(lot?.quoteAgeDays).toBe(3);
  });

  test('a same-day close reads as age zero with the current quote day', () => {
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    const lot = observation.sales?.saleableLots?.[0];
    expect(lot?.quoteDay).toBe(base.state.clock.day);
    expect(lot?.quoteAgeDays).toBe(0);
  });
});

describe('round-8 pest pressure economic threshold', () => {
  test('scouted pressure publishes the break-even threshold and scout age', () => {
    const field = base.state.fields[0]!;
    const state = {
      ...base.state,
      clock: { ...base.state.clock, yearIndex: 0, day: 40 },
      fields: [
        {
          ...field,
          cropStand: {
            ...(field.cropStand ?? {}),
            cropId: 'corn',
            stage: 'vegetative',
            gddAccrued: 400,
            gddTarget: 1400,
            plantingYear: 0,
            plantingDay: 1,
            cumulativeQuality: 0.9,
            qualityHistory: [],
          },
          scoutingHistory: [
            {
              id: 'S-1',
              yearIndex: 0,
              day: 37,
              pressure: 0.6,
              uncertainty: 0.1,
              source: 'walk',
            },
          ],
        },
      ],
    } as unknown as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    const pest = observation.fields[0]?.pestPressure;
    expect(pest?.profileId).toBe('corn_rootworm');
    expect(pest?.economicThreshold).toBeGreaterThan(0);
    // The threshold reads the live quality channel (`pestQuality^0.15`), so a
    // corn-rootworm pass breaks even a little above the 0.2 action threshold.
    expect(pest?.economicThreshold).toBeGreaterThan(
      pest?.actionThreshold ?? 0,
    );
    expect(pest?.economicThreshold).toBeLessThan(0.5);
    expect(pest?.preventableLossCentsPerAcre).toBeGreaterThan(0);
    expect(pest?.netBenefitCentsPerAcre).toBeGreaterThan(0);
    expect(pest?.scoutingAgeDays).toBe(3);
    expect(pest?.cropValueBasis).toBe('provisional_flat_proxy');
  });
});

describe('round-8 herbicide carryover band', () => {
  test('a persisted carryover publishes its band, plant-back and decay horizon', () => {
    const field = base.state.fields[0]!;
    const state = {
      ...base.state,
      fields: [{ ...field, herbicideCarryover: 0.55 }],
    } as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    const row = observation.fields[0];
    expect(row?.herbicideCarryover).toBe(0.55);
    expect(row?.herbicideCarryoverBand).toBe('caution');
    expect(row?.herbicidePlantBackDays).toBe(17);
    expect(row?.herbicideDaysToSafe ?? 0).toBeGreaterThan(0);
  });

  test('an absent carryover stays absent instead of a zero band', () => {
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    expect(observation.fields[0]?.herbicideCarryover).toBeUndefined();
  });
});

describe('round-8 tile installation preview', () => {
  test('a field without tile publishes its install cost and projected capacity', () => {
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    const preview = observation.fields[0]?.tileInstallPreview;
    expect(preview?.costCents).toBeGreaterThan(0);
    expect(preview?.drainageCoefficientMmPerDay).toBe(12);
    expect(preview?.enablingTool).toBe('install_tile');
    expect(preview?.enablingArgs).toEqual({
      fieldId: base.state.fields[0]!.id,
    });
  });
});

describe('round-8 protectant window', () => {
  test('a crop-bound fungicide window publishes its opening, deadline and verdict', () => {
    const field = base.state.fields[0]!;
    const state = {
      ...base.state,
      clock: { ...base.state.clock, yearIndex: 0, day: 195 },
      fields: [
        {
          ...field,
          cropStand: {
            ...(field.cropStand ?? {}),
            cropId: 'dry_bean',
            stage: 'vegetative',
            predictedFloweringDay: 200,
            gddAccrued: 400,
            gddTarget: 1400,
            plantingYear: 0,
            plantingDay: 1,
            cumulativeQuality: 0.9,
            qualityHistory: [],
          },
        },
      ],
    } as unknown as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    const window = observation.fields[0]?.protectantWindow;
    expect(window?.profileId).toBe('dry_bean_sclerotinia');
    expect(window?.windowStartDay).toBe(193);
    expect(window?.deadlineDay).toBe(210);
    expect(window?.status).toBe('open');
    expect(window?.verdict).toBe('green');
  });
});

describe('round-8 drift exposure band', () => {
  test('sprayStop publishes a drift band and the label buffer for the crop', () => {
    const field = base.state.fields[0]!;
    const state = {
      ...base.state,
      fields: [
        {
          ...field,
          cropStand: {
            ...(field.cropStand ?? {}),
            cropId: 'potato',
            stage: 'vegetative',
            gddAccrued: 400,
            gddTarget: 1400,
            plantingYear: 0,
            plantingDay: 1,
            cumulativeQuality: 0.9,
            qualityHistory: [],
          },
        },
      ],
    } as unknown as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r8-agent1',
    });
    const band = observation.fields[0]?.sprayStop?.driftBand;
    expect(band?.band).toBeDefined();
    expect(['low', 'moderate', 'high'].includes(band?.band ?? '')).toBe(true);
    expect(band?.requiredBufferM).toBeGreaterThan(0);
  });
});
