import { describe, expect, test } from 'bun:test';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import {
  agronomyHints,
  fieldEnvironmentRows,
  zoneRows,
} from '../src/components/game/field-desk.tsx';

const context = { fields: [] } as unknown as TurnContext;

function field(
  fields: Record<string, string | number | boolean>,
): EntityRecordView {
  return { kind: 'field', id: 'F-001', fields };
}

describe('field desk agronomy hints', () => {
  test('explains why a field is blocked', () => {
    const hints = agronomyHints(
      field({ trafficable: false, trafficabilityReason: 'soil saturated' }),
      context,
      [],
    );
    expect(hints).toContainEqual({
      label: 'Trafficability',
      value: 'soil saturated',
      tone: 'danger',
    });
  });

  test('falls back when no trafficability reason is published', () => {
    const hints = agronomyHints(field({ trafficable: false }), context, []);
    expect(hints).toContainEqual({
      label: 'Trafficability',
      value: 'blocked until dry',
      tone: 'danger',
    });
  });

  test('does not flag trafficability when the field is passable', () => {
    const hints = agronomyHints(field({ trafficable: true }), context, []);
    expect(hints.some((hint) => hint.label === 'Trafficability')).toBe(false);
  });

  test('reads zone rows and layer entries out of arrays', () => {
    const zoneContext = {
      fields: [
        {
          fieldId: 'F-001',
          zones: [{ cropId: 'corn', stage: 'V6' }],
        },
      ],
    } as unknown as TurnContext;
    const hints = agronomyHints(field({}), zoneContext, []);
    expect(hints).toContainEqual({ label: 'Crop', value: 'corn' });
    expect(hints).toContainEqual({ label: 'Growth stage', value: 'V6' });
  });

  test('groups rain and ponding with millimetre units', () => {
    const hints = agronomyHints(
      field({ rainMmLast24h: 12.5, rainMmLast48h: 20, pondedMm: 3 }),
      context,
      [],
    );
    expect(hints).toContainEqual({
      label: 'Weather exposure · Rain 24h',
      value: '12.5 mm',
    });
    expect(hints).toContainEqual({
      label: 'Weather exposure · Rain 48h',
      value: '20 mm',
    });
    expect(hints).toContainEqual({
      label: 'Weather exposure · Ponding',
      value: '3 mm',
    });
  });

  test('shows season progress as a percent and stand GDD against target', () => {
    const hints = agronomyHints(
      field({ gddFraction: 0.42, standGddAccrued: 504, gddTarget: 1200 }),
      context,
      [],
    );
    expect(hints).toContainEqual({
      label: 'Growth · Season progress',
      value: '42%',
    });
    expect(hints).toContainEqual({
      label: 'Growth · GDD',
      value: '504/1200 GDD',
    });
  });

  test('reads live metrics and caps the hint list', () => {
    const live = [
      { label: 'trafficable', value: false },
      { label: 'trafficabilityReason', value: 'frozen ground' },
      { label: 'rainMmLast24h', value: 4 },
      { label: 'gddFraction', value: 0.1 },
      { label: 'stage', value: 'growing' },
      { label: 'moisturePct', value: 22 },
      { label: 'nitrateKgHa', value: 8 },
      { label: 'pestPressure', value: 2 },
      { label: 'weedPressure', value: 3 },
      { label: 'soilWaterMm', value: 90 },
      { label: 'phosphorusKgHa', value: 12 },
    ];
    const hints = agronomyHints(field({}), context, live);
    expect(hints[0]).toEqual({
      label: 'Trafficability',
      value: 'frozen ground',
      tone: 'danger',
    });
    expect(hints.length).toBeLessThanOrEqual(10);
  });

  test('returns no hints without a field record', () => {
    expect(agronomyHints(undefined, context, [])).toEqual([]);
    expect(agronomyHints(field({}), context, [])).toEqual([]);
    expect(agronomyHints({ kind: 'herd', id: 'H-001' }, context, [])).toEqual(
      [],
    );
  });
});

describe('field environment rows', () => {
  test('reads the water band, drainage, rain and microclimate from a field', () => {
    const rows = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-001',
          soilWaterMm: 61,
          fieldCapacityMm: 90,
          wiltingPointMm: 30,
          pondDepthMm: 4,
          drainageRetention: {
            fraction: 0.4,
            basis: 'controlled outlet set on day 120',
          },
          seasonPrecipMm: 214,
          seasonAnchorGapMm: -54,
          soilTexture: 'silt loam',
          microclimate: {
            relativeElevationM: 2,
            frostPocketOffsetC: -1.5,
            drydownRatePctPerDay: 2,
            hailRiskMultiplier: 1.2,
          },
          trafficable: false,
          trafficabilityReason: 'saturated after 38 mm',
        },
      ],
    } as unknown as TurnContext);
    expect(rows).toEqual([
      {
        fieldId: 'F-001',
        soilWaterMm: 61,
        fieldCapacityMm: 90,
        wiltingPointMm: 30,
        pondedMm: 4,
        pondedModelled: true,
        drainageRetainedFraction: 0.4,
        drainageBasis: 'controlled outlet set on day 120',
        seasonPrecipMm: 214,
        seasonAnchorGapMm: -54,
        soilTexture: 'silt loam',
        microclimate: {
          relativeElevationM: 2,
          frostPocketOffsetC: -1.5,
          drydownRatePctPerDay: 2,
          hailRiskMultiplier: 1.2,
          explicit: false,
        },
        trafficable: false,
        trafficabilityReason: 'saturated after 38 mm',
      },
    ]);
  });

  test('prefers recorded ponding over the modelled depth', () => {
    const [row] = fieldEnvironmentRows({
      fields: [{ id: 'F-002', pondedMm: 3, pondDepthMm: 9 }],
    } as unknown as TurnContext);
    expect(row?.pondedMm).toBe(3);
    expect(row?.pondedModelled).toBeUndefined();
  });

  test('leaves unpublished values undefined instead of inventing zeros', () => {
    const [row] = fieldEnvironmentRows({
      fields: [{ id: 'F-003' }],
    } as unknown as TurnContext);
    expect(row?.fieldId).toBe('F-003');
    expect(row?.soilWaterMm).toBeUndefined();
    expect(row?.fieldCapacityMm).toBeUndefined();
    expect(row?.drainageRetainedFraction).toBeUndefined();
    expect(row?.seasonPrecipMm).toBeUndefined();
    expect(row?.microclimate).toBeUndefined();
  });
});

describe('field environment spray stop', () => {
  test('carries the spray verdict and drift decision', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-004',
          sprayStop: {
            workWindowStatus: 'closed',
            workWindowCode: 'LIGHTNING_WINDOW',
            driftDecision: {
              proceed: false,
              code: 'DRIFT_RISK_EXCEEDED',
              risk: 0.8,
              tolerance: 0.5,
            },
          },
        },
      ],
    } as unknown as TurnContext);
    expect(row?.sprayStop).toEqual({
      workWindowStatus: 'closed',
      workWindowCode: 'LIGHTNING_WINDOW',
      driftCode: 'DRIFT_RISK_EXCEEDED',
      driftRisk: 0.8,
      driftTolerance: 0.5,
    });
  });

  test('omits the spray stop when the engine did not project one', () => {
    const [row] = fieldEnvironmentRows({
      fields: [{ id: 'F-005' }],
    } as unknown as TurnContext);
    expect(row?.sprayStop).toBeUndefined();
  });
});

describe('zone board rows', () => {
  test('reads zones with acreage weight share, heaviest first', () => {
    const rows = zoneRows({
      fields: [
        {
          id: 'F-001',
          acres: 100,
          zones: [
            { id: 'Z-2', acres: 10 },
            {
              id: 'Z-1',
              acres: 60,
              standStage: 'V6',
              gddAccrued: 300,
              gddTarget: 600,
            },
          ],
        },
      ],
    } as unknown as TurnContext);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      fieldId: 'F-001',
      id: 'Z-1',
      acres: 60,
      weightSharePct: 60,
      standStage: 'V6',
      gddAccrued: 300,
      gddTarget: 600,
    });
    expect(rows[1]?.weightSharePct).toBe(10);
  });

  test('keeps an empty zone visible and skips entries without an id', () => {
    const rows = zoneRows({
      fields: [
        {
          id: 'F-002',
          acres: 50,
          zones: [{ id: 'Z-EMPTY', acres: 0 }, { acres: 12 }],
        },
      ],
    } as unknown as TurnContext);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'Z-EMPTY', acres: 0, weightSharePct: 0 });
  });

  test('leaves weight share unpublished when the field acreage is missing', () => {
    const rows = zoneRows({
      fields: [{ id: 'F-003', zones: [{ id: 'Z-1', acres: 4 }] }],
    } as unknown as TurnContext);
    expect(rows[0]?.weightSharePct).toBeUndefined();
  });

  test('carries strip rows, cells and burn-adjusted nutrient quality', () => {
    const rows = zoneRows({
      fields: [
        { id: 'F-001', acres: 100, zones: [{ id: 'Z-1', acres: 60 }] },
      ],
      spatial: {
        fields: [
          {
            fieldId: 'F-001',
            strips: [
              {
                zoneId: 'Z-1',
                acres: 60,
                sharePct: 60,
                rows: 6,
                cells: 60,
                strips: [{ startRow: 0, startCol: 0, rows: 6, cols: 10 }],
                neutral: false,
              },
            ],
            nutrientQByZone: { 'Z-1': 0.72 },
          },
        ],
      },
    } as unknown as TurnContext);
    expect(rows[0]).toMatchObject({
      id: 'Z-1',
      stripRows: 6,
      stripCells: 60,
      nutrientQuality: 0.72,
    });
  });
});
