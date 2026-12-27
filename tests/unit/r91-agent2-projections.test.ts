/** Round-91 agent-2 sweep: wet/frozen ground wear multiplier on the field row. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('field work-wear projection', () => {
  test('publishes the wear multiplier and fuel uplift for saturated ground', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const wet = {
      ...field,
      soil: {
        ...field.soil,
        waterMm: field.soil.fieldCapacityMm,
        temperatureC: 0,
      },
    };
    const observation = buildObservation(
      { ...base, fields: [wet, ...base.fields.slice(1)] } as never,
      {},
    );
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          workWearMultiplier?: number;
          terrainFuelUpliftPct?: number;
        }
      | undefined;
    expect(row?.workWearMultiplier).toBe(2.5);
    expect(row?.terrainFuelUpliftPct).toBe(15);
  });

  test('leaves a dry, warm field at neutral wear', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const dry = {
      ...field,
      soil: {
        ...field.soil,
        waterMm: field.soil.wiltingPointMm,
        temperatureC: 20,
      },
    };
    const observation = buildObservation(
      { ...base, fields: [dry, ...base.fields.slice(1)] } as never,
      {},
    );
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          workWearMultiplier?: number;
          terrainFuelUpliftPct?: number;
        }
      | undefined;
    expect(row?.workWearMultiplier).toBe(1);
    expect(row?.terrainFuelUpliftPct).toBe(0);
  });
});

describe('weather work-window reasons', () => {
  test('forwards reasons and the enabling tool when the ground is untrafficable', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const blocked = { ...field, trafficable: false };
    const observation = buildObservation(
      { ...base, fields: [blocked, ...base.fields.slice(1)] } as never,
      {},
    );
    const workWindow = (
      observation.weather as unknown as {
        workWindow?: {
          harvest?: {
            status?: string;
            code?: string;
            reasons?: readonly string[];
            enablingTool?: string;
          };
        };
      }
    ).workWindow?.harvest;
    expect(workWindow?.code).toBe('TRAFFICABILITY');
    expect(workWindow?.reasons).toContain('trafficability');
    expect(workWindow?.enablingTool).toBe('install_tile');
  });
});

