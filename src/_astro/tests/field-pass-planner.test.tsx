import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FieldPassPlanner } from '../src/components/game/field-pass-planner.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#field-pass-planner]]
describe('FieldPassPlanner field labels', () => {
  test('names the field in the weed row instead of printing the raw id', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldPassPlanner, {
        fields: [
          {
            id: 'F-1',
            weedStage: 'tillering',
            weedPressure: 0.3,
            rowCrop: true,
            rowSpacingM: 0.75,
            hoeInjuryRisk: 0.1,
          },
        ],
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Field F-1');
    expect(text).toContain('0.75 m rows (29.5 in)');
    expect(markup).not.toContain('>F-1<');
    expect(markup).not.toContain('font-mono');
  });

  test('explains the stone-load scale with dockage and strike odds', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldPassPlanner, {
        fields: [
          {
            id: 'F-2',
            acres: 60,
            stoneLoad: 2,
            stoneCeiling: 1,
            stoneBruiseRiskPct: 10,
            stoneBruiseDockageShare: 0.08,
            stoneStrikeOddsPct: 20,
            stoneAfterPick: 1,
            stoneBruiseRiskAfterPickPct: 4,
          },
        ],
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Scale 2 of 3');
    expect(text).toContain('8% bruise dockage');
    expect(text).toContain('20% strike odds');
    expect(text).toContain('4% bruise risk (est.)');
  });

  test('puts the row-hoe refusal reason in the disabled button title', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldPassPlanner, {
        fields: [
          {
            id: 'F-3',
            weedStage: 'tillering',
            weedPressure: 0.3,
            rowCrop: false,
          },
        ],
        onOpen: () => undefined,
      }),
    );
    expect(markup).toContain(
      'title="This is a broadcast crop; a between-row implement cannot work between rows."',
    );
  });
});
