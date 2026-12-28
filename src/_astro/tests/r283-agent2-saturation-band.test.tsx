/** Round-283 agent-2 sweep: field saturation band published and shown on the environment board. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { buildObservation } from '../../farmbench/engine/observe.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { TurnContext } from '../src/api/types.ts';
import { FieldEnvironmentBoard } from '../src/components/game/field-desk.tsx';

const catalog = await loadCatalogBundle();

describe('field saturation band', () => {
  test('observation publishes a saturation band for each field', () => {
    const observation = buildObservation(buildStartingState(catalog));
    const band = observation.fields[0]?.saturationBand;
    expect(typeof band).toBe('string');
    expect(['saturated', 'wet', 'field capacity', 'recharging']).toContain(
      band,
    );
  });

  test('FieldEnvironmentBoard prints the saturation band', () => {
    const context = {
      fields: [{ id: 'F-1', saturationBand: 'wet' }],
      weather: { days: [] },
      workers: [],
    } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(FieldEnvironmentBoard, { context }),
    );
    expect(text).toContain('Saturation band: wet.');
  });
});
