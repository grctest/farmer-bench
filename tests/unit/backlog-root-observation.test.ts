/** Root-taken observation-surface regressions: PP-07 APH history, CN-01/SF-01 provenance. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog(): Awaited<ReturnType<typeof loadCatalogBundle>> {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

describe('backlog-root observation regressions', () => {
  test('SF-01/CN-01: crop guide publishes catalog provenance and its gaps', () => {
    const fixture = requireCatalog();
    const tool = findTool('get_crop_guide');
    if (tool === undefined) throw new Error('get_crop_guide missing');
    const result = tool.invoke(
      buildStartingState(fixture),
      { crop: 'canola' },
      { catalog: fixture },
    );
    const data = result.data as {
      readonly provenance?: Record<string, unknown> | null;
      readonly provenanceGaps?: readonly { readonly field: string }[];
    };
    expect(data.provenance).not.toBeNull();
    expect(data.provenance?.['yield']).toBeDefined();
    expect(
      data.provenanceGaps?.some((gap) => gap.field === 'gdd'),
    ).toBe(true);
  });

  test('PP-07: insurance coverage basis carries retained APH yield history', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const yearIndex = base.clock.yearIndex;
    const withHistory: FarmState = {
      ...base,
      harvestLog: [
        {
          cropId: 'corn',
          yearIndex: yearIndex - 3,
          day: 300,
          bushels: 7200,
          acres: 40,
        },
        {
          cropId: 'corn',
          yearIndex: yearIndex - 2,
          day: 300,
          bushels: 7600,
          acres: 40,
        },
        {
          cropId: 'corn',
          yearIndex: yearIndex - 1,
          day: 300,
          bushels: 8000,
          acres: 40,
        },
      ],
      insurance: {
        policies: [
          {
            policyId: 'root-aph-policy',
            coverageLevel: 0.75,
            unitStructure: 'basic',
            fields: ['f1'],
            insuredAcres: 40,
            aph: 190,
            projectedPriceCents: 475,
            premiumCents: 1000,
            subsidyPct: 0.62,
            salesClosingDay: 60,
            acreageReportDay: 40,
            premiumDueDay: 270,
            cropId: 'corn',
            aphHistoryYears: 3,
          },
        ],
      },
    };
    const tool = findTool('get_insurance_status');
    if (tool === undefined) throw new Error('get_insurance_status missing');
    const result = tool.invoke(withHistory, {}, { catalog: fixture });
    const data = result.data as {
      readonly coverageBasis?: {
        readonly note?: string;
        readonly quotes?: readonly {
          readonly cropId: string;
          readonly projectedPriceCentsPerBu: number;
          readonly harvestPriceCentsPerBu: number;
          readonly aphBuPerAcre: number;
          readonly guaranteeBuPerAcreByCoverage: Record<string, number>;
        }[];
        readonly policies?: readonly {
          readonly aphSource?: string;
          readonly aphHistoryYears?: number;
          readonly aphHistory?: readonly number[];
        }[];
      };
    };
    const policy = data.coverageBasis?.policies?.[0];
    expect(policy?.aphSource).toBe('harvest_history');
    expect(policy?.aphHistoryYears).toBe(3);
    expect(policy?.aphHistory).toEqual([180, 190, 200]);
    expect(data.coverageBasis?.note).not.toContain('no multi-year');
    const cornQuote = data.coverageBasis?.quotes?.find(
      (quote) => quote.cropId === 'corn',
    );
    expect(cornQuote?.harvestPriceCentsPerBu).toBe(475);
    expect(cornQuote?.guaranteeBuPerAcreByCoverage['75']).toBeCloseTo(153.75);
  });

  test('FC3: buildObservation publishes the flower cooler readout', () => {
    const fixture = requireCatalog();
    const base = buildStartingState(fixture);
    const state: FarmState = {
      ...base,
      structures: [
        ...base.structures,
        {
          id: 'root-cooler',
          name: 'Flower cooler',
          capacity: 2400,
          capacityUnit: 'bunch',
          condition: 80,
          resaleValueCents: 300000,
          bunchCapacity: 2400,
          holdingTempC: 3.5,
          holdingRhPct: 92.5,
        },
      ],
    };
    const observation = buildObservation(state);
    const cooler = observation.flowerCooler?.[0];
    expect(cooler?.structureId).toBe('root-cooler');
    expect(cooler?.capacityBunches).toBe(2400);
    expect(cooler?.failed).toBe(false);
    expect(cooler?.spoilageFactor).toBe(1);
  });
});
