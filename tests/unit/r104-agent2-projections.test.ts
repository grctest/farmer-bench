/** Round-104 agent-2 sweep: weedRisk projection on the field observation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('field weed risk projection', () => {
  test('publishes seedbank, resistance, carryover, projection and alerts', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const withWeeds = {
      ...field,
      weedSeedbank: 0.65,
      herbicideCarryover: 0.45,
    };
    const observation = buildObservation(
      { ...base, fields: [withWeeds, ...base.fields.slice(1)] } as never,
      {},
    );
    const risk = (
      observation.fields.find((entry) => entry.id === field.id) as
        | {
            weedRisk?: {
              seedbank: number;
              stage: string;
              carryover: number;
              resistance: number;
              projection: readonly number[];
              alerts: readonly { code: string; enablingTool: string }[];
              advisory: boolean;
            };
          }
        | undefined
    )?.weedRisk;
    expect(risk?.seedbank).toBe(0.65);
    expect(risk?.stage).toBe('large');
    expect(risk?.carryover).toBe(0.45);
    expect(risk?.projection).toHaveLength(3);
    expect(risk?.advisory).toBe(true);
    const codes = risk?.alerts.map((alert) => alert.code);
    expect(codes).toContain('WEED_SEEDBANK_HIGH');
    expect(codes).toContain('HERBICIDE_CARRYOVER_HIGH');
  });

  test('falls back to the default seedbank and reports no alerts on clean ground', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const observation = buildObservation(
      {
        ...base,
        fields: [
          { ...field, weedSeedbank: 0.1, herbicideCarryover: 0 },
          ...base.fields.slice(1),
        ],
      } as never,
      {},
    );
    const risk = (
      observation.fields.find((entry) => entry.id === field.id) as
        | { weedRisk?: { alerts: readonly unknown[]; stage: string } }
        | undefined
    )?.weedRisk;
    expect(risk?.stage).toBe('small');
    expect(risk?.alerts).toEqual([]);
  });
});
