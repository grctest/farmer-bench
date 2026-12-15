import { describe, expect, test } from 'bun:test';
import {
  coverMixCredit,
  STONE_PICKER_ACRES_PER_HOUR,
  stoneSurvey,
  weedPassPlan,
} from '../src/game/field-ops-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#field-ops-plan]]
describe('stoneSurvey', () => {
  test('verdicts on load versus ceiling and computes hours at 3 ac/h', () => {
    const above = stoneSurvey({
      id: 'F-1',
      acres: 34,
      stoneLoad: 8,
      stoneCeiling: 5,
      stoneBruiseRiskPct: 12,
      stoneAfterPick: 1,
      stoneBruiseRiskAfterPickPct: 2,
    });
    expect(above.verdict).toBe('pick');
    expect(above.hours).toBeCloseTo(34 / STONE_PICKER_ACRES_PER_HOUR, 1);
    expect(above.stoneAfterPick).toBe(1);
    expect(above.headline).toContain('picking pays');

    const below = stoneSurvey({
      id: 'F-2',
      acres: 10,
      stoneLoad: 2,
      stoneCeiling: 5,
    });
    expect(below.verdict).toBe('skip');
    expect(below.headline).toContain('skip');
  });

  test('empty state when no survey is reported', () => {
    const survey = stoneSurvey({ id: 'F-3' });
    expect(survey.verdict).toBe('unknown');
    expect(survey.headline).toContain('No stone survey');
    expect(survey.hours).toBeUndefined();
  });
});

describe('weedPassPlan', () => {
  test('refuses a broadcast crop and points at an alternative', () => {
    const plan = weedPassPlan({
      id: 'F-1',
      weedStage: 'vegetative',
      weedPressure: 0.3,
      rowCrop: false,
    });
    expect(plan.refusal).toContain('broadcast');
    expect(plan.nextStep).toBeDefined();
  });

  test('refuses a late-stage pass and a clean field', () => {
    const late = weedPassPlan({
      id: 'F-1',
      weedStage: 'flowering',
      weedPressure: 0.4,
      rowCrop: true,
    });
    expect(late.band).toBe('late');
    expect(late.refusal).toContain('past the workable stage');

    const clean = weedPassPlan({
      id: 'F-2',
      weedStage: 'vegetative',
      weedPressure: 0,
      rowCrop: true,
    });
    expect(clean.refusal).toContain('No weed pressure');
  });

  test('warns on crop injury risk and exposes row spacing', () => {
    const plan = weedPassPlan({
      id: 'F-1',
      weedStage: 'vegetative',
      weedPressure: 0.2,
      rowCrop: true,
      rowSpacingM: 0.76,
      hoeInjuryRisk: 0.34,
    });
    expect(plan.refusal).toBeUndefined();
    expect(plan.rowSpacingM).toBe(0.76);
    expect(plan.injuryRiskPct).toBe(34);
    expect(plan.injuryWarning).toContain('High crop-injury risk');

    const marginal = weedPassPlan({
      id: 'F-1',
      weedStage: 'vegetative',
      weedPressure: 0.2,
      rowCrop: true,
      hoeInjuryRisk: 0.2,
    });
    expect(marginal.injuryWarning).toContain('Marginal');
  });

  test('carries the engine next tool into the refusal next step', () => {
    const plan = weedPassPlan({
      id: 'F-1',
      weedStage: 'flowering',
      weedPressure: 0.4,
      rowCrop: true,
      weedControl: {
        nextEnablingTool: 'spray_field',
        activationTool: 'start_work_order',
      },
    });
    expect(plan.nextStep).toContain('spray_field');
  });
});

describe('coverMixCredit', () => {
  test('reads biomass, service credit and the termination window', () => {
    const credit = coverMixCredit({
      id: 'F-1',
      coverMix: {
        forageKgHa: 3200,
        stage: 'termination',
        nextTool: 'terminate_cover',
        serviceCreditCents: 5000,
        terminationWindow: { season: 'spring', startDay: 100, endDay: 130 },
      },
    });
    expect(credit).toEqual({
      fieldId: 'F-1',
      forageKgHa: 3200,
      stage: 'termination',
      nextTool: 'terminate_cover',
      serviceCreditCents: 5000,
      terminationWindow: { startDay: 100, endDay: 130 },
    });
  });

  test('returns undefined without a cover-mix stand', () => {
    expect(coverMixCredit({ id: 'F-2' })).toBeUndefined();
    expect(coverMixCredit(undefined)).toBeUndefined();
  });
});
