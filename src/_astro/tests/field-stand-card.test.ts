import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  FieldConditionCard,
  FieldStandCard,
} from '../src/components/game/field-stand-card.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#field-stand-card]]
function contextWith(fields: readonly unknown[]): TurnContext {
  return { fields } as unknown as TurnContext;
}

function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

function textOf(element: ReactElement): string {
  return render(element).document.body.textContent ?? '';
}

function outlook() {
  return {
    fieldId: 'F-1',
    day: 12,
    settled: {
      tMinC: 8,
      tMaxC: 21,
      precipMm: 1,
      relativeHumidityPct: 62,
    },
    forecast: {
      basis: 'advisory-forecast',
      settlementInput: false,
      tMinC: 9,
      tMaxC: 22,
      precipMm: 2,
      relativeHumidityPct: 60,
      band: {
        targetDay: 12,
        horizonDays: 1,
        uncertaintyLabel: 'central-80-band',
        basis: 'advisory-forecast',
        settlementInput: false,
        tMinC: { p10: 7, p50: 9, p90: 12 },
        tMaxC: { p10: 19, p50: 22, p90: 26 },
        precipMm: { p10: 0, p50: 2, p90: 5 },
      },
    },
    enablingTool: 'get_weather_forecast',
  };
}

describe('FieldStandCard', () => {
  test('shows the replant badge only when the engine flag is true', () => {
    const flagged = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn' },
            emergedPlantsPerAcre: 18_000,
            replantRecommended: true,
          },
        ]),
      }),
    );
    expect(flagged).toContain('Replant recommended');

    const notFlagged = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-2',
            crop: { id: 'corn' },
            emergedPlantsPerAcre: 100,
            replantRecommended: false,
          },
        ]),
      }),
    );
    expect(notFlagged).not.toContain('Replant recommended');
  });

  test('shows crust loss without inventing a client-side threshold', () => {
    const high = render(
      createElement(FieldStandCard, {
        context: contextWith([
          { fieldId: 'F-1', crop: { id: 'corn' }, crustLossPct: 35 },
        ]),
      }),
    );
    expect(high.document.body.textContent).toContain('35% of emergence');
    expect(high.document.body.textContent).not.toContain('High crust loss');

    const boundary = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          { fieldId: 'F-2', crop: { id: 'corn' }, crustLossPct: 20 },
        ]),
      }),
    );
    expect(boundary).not.toContain('High crust loss');

    const above = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-3',
            crop: { id: 'corn' },
            crustLossPct: 20.5,
            replantRecommended: true,
          },
        ]),
      }),
    );
    expect(above).toContain('Replant recommended');
  });

  test('labels the weather outlook as an estimate with units', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn' },
            weatherOutlook: outlook(),
          },
        ]),
      }),
    );
    expect(text).toContain('Forecast');
    expect(text).toContain('estimate');
    expect(text).toContain('central-80-band');
    expect(text).toContain('low 7–12 °C');
    expect(text).toContain('high 19–26 °C');
    expect(text).toContain('rain 0–5 mm');
  });

  test('shows the empty state without a crop stand', () => {
    expect(
      textOf(createElement(FieldStandCard, { context: contextWith([]) })),
    ).toContain('No crop stand reported yet.');
    expect(
      textOf(
        createElement(FieldStandCard, {
          context: contextWith([{ fieldId: 'F-1', acres: 20 }]),
        }),
      ),
    ).toContain('No crop stand reported yet.');
  });

  test('renders emerged plants per acre and the replant action hint', () => {
    const calls: string[] = [];
    const window = render(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn' },
            emergedPlantsPerAcre: 24_000,
          },
        ]),
        onOpenAction: (id) => calls.push(id),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('24,000 plants/ac');
    expect(text).toContain('Replant this field');
    expect(text).toContain('second planting pass');
    expect(calls).toEqual([]);
  });

  test('omits the replant action without a handler', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([{ fieldId: 'F-1', crop: { id: 'corn' } }]),
      }),
    );
    expect(text).not.toContain('Replant this field');
  });

  test('compares emergence with the engine target instead of deriving a call', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn' },
            emergedPlantsPerAcre: 27_000,
            targetPlantsPerAcre: 30_000,
            replantRecommended: false,
          },
        ]),
      }),
    );
    expect(text).toContain('Emerged 27,000 of 30,000 target (90%).');
    expect(text).toContain('Engine verdict: no replant call.');
    expect(text).toContain('target 30000 plants/ac');
  });

  test('reports stand GDD progress from the published fields', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn' },
            standGddAccrued: 1240,
            gddFraction: 0.62,
          },
        ]),
      }),
    );
    expect(text).toContain('GDD progress');
    expect(text).toContain('62%');
    expect(text).toContain('1,240 GDD');
    expect(text).toContain('progress, not a stage');
  });

  test('reads flower cuts taken, expected and GDD to the next cut', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'sunflower' },
            flowerCutting: {
              cutsThisYear: 3,
              expectedCutsPerYear: 9,
              gddToNextCut: 120.5,
              enablingTool: 'harvest_field',
            },
          },
        ]),
      }),
    );
    expect(text).toContain('3 of 9 this year');
    expect(text).toContain('next cut after 120.5 GDD');
    expect(text).toContain('cut with Harvest Field');
    expect(text).toContain('Bloom stage: Not published');
  });

  test('omits the flower row for a non-flower stand', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([{ fieldId: 'F-1', crop: { id: 'corn' } }]),
      }),
    );
    expect(text).not.toContain('Flower cuts');
  });

  test('says the target is not published when the engine has none', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn' },
            emergedPlantsPerAcre: 24_000,
          },
        ]),
      }),
    );
    expect(text).toContain('Target population not published.');
  });

  test('reconciles a persisted establishment credit with the stand it produced', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'pumpkin' },
            emergedPlantsPerAcre: 4_370,
            targetPlantsPerAcre: 4_900,
            populationBonusSplit: {
              population: 4_370,
              target: 4_900,
              establishmentBonusPct: 2,
              basis: 'emerged plants are population truth',
              enablingTool: 'raise_transplants',
            },
          },
        ]),
      }),
    );
    expect(text).toContain('Establishment credit');
    expect(text).toContain('2%');
    expect(text).toContain('stand 4,370 of 4,900 target');
    expect(text).toContain('next step: Raise Transplants');
  });

  test('hides a zero establishment credit instead of reconciling nothing', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn' },
            emergedPlantsPerAcre: 24_000,
            targetPlantsPerAcre: 30_000,
            populationBonusSplit: {
              population: 24_000,
              target: 30_000,
              establishmentBonusPct: 0,
              basis: 'emerged plants are population truth',
              enablingTool: 'get_field_status',
            },
          },
        ]),
      }),
    );
    expect(text).not.toContain('Establishment credit');
  });

  test('shows a growth stage ribbon from the engine stage words', () => {
    const text = textOf(
      createElement(FieldStandCard, {
        context: contextWith([
          {
            fieldId: 'F-1',
            crop: { id: 'corn', stage: 'Flowering V12' },
          },
        ]),
      }),
    );
    expect(text).toContain('Flowering');
    expect(text).toContain('Flowering V12');
  });
});

describe('FieldConditionCard', () => {
  test('reads the condition facts the field observation publishes', () => {
    const text = textOf(
      createElement(FieldConditionCard, {
        context: contextWith([
          {
            id: 'F-9',
            ph: 6.2,
            limeStale: true,
            soilWaterMm: 42,
            fieldCapacityMm: 80,
            wiltingPointMm: 20,
            waterFilledPoreSpace: 55,
            trafficable: false,
            trafficabilityReason: 'wet soil',
            tileInstalled: true,
            tileConditionPct: 70,
            outletBlocked: true,
            effectiveDrainageMmPerDay: 4,
            pestPressure: {
              profileName: 'Corn rootworm',
              kind: 'insect',
              pressure: 30,
              actionThreshold: 20,
              provisional: false,
            },
          },
        ]),
      }),
    );
    expect(text).toContain('F-9');
    expect(text).toContain('pH');
    expect(text).toContain('lime stale');
    expect(text).toContain('42 mm of 80 mm capacity');
    expect(text).toContain('wilting at 20 mm');
    expect(text).toContain('WFPS');
    expect(text).toContain('55%');
    expect(text).toContain('wet soil');
    expect(text).toContain('tile installed');
    expect(text).toContain('outlet blocked');
    expect(text).toContain('Corn rootworm');
    expect(text).toContain('30 vs threshold 20');
  });

  test('renders nothing when no field publishes a condition', () => {
    const text = textOf(
      createElement(FieldConditionCard, {
        context: contextWith([{ id: 'F-1', crop: { id: 'corn' } }]),
      }),
    );
    expect(text).toBe('');
  });
});
