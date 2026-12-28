import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import {
  agronomyHints,
  fieldEnvironmentRows,
  fieldStripOverlays,
  ZoneBoard,
  yieldPotentialBand,
  zoneRows,
} from '../src/components/game/field-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#field-desk-hints]]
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

  test('carries the grid LOD downgrade and the engine irrigation advice', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-004',
          irrigationAdvice: {
            advisedMm: 18,
            uncappedDeficitMm: 18,
            observedMoistureMm: 71,
            confidencePct: 62,
            sensorDerived: true,
            sensorCount: 1,
          },
        },
      ],
      spatial: {
        fields: [
          {
            fieldId: 'F-004',
            lodDegraded: true,
            lodWarning: 'cell budget exceeded',
            lodPhase: 'night',
          },
        ],
      },
    } as unknown as TurnContext);
    expect(row?.irrigationAdvice?.advisedMm).toBe(18);
    expect(row?.irrigationAdvice?.sensorDerived).toBe(true);
    expect(row?.lodDegraded).toBe(true);
    expect(row?.lodWarning).toBe('cell budget exceeded');
    expect(row?.lodPhase).toBe('night');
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

  test('carries the assigned worker and hours from the committed work order', () => {
    const rows = zoneRows({
      fields: [{ id: 'F-001', acres: 100, zones: [{ id: 'Z-1', acres: 40 }] }],
      workOrders: [
        {
          id: 'WO-1',
          fieldId: 'F-001',
          operation: 'till',
          operatorId: 'W-1',
          acres: 40,
          lastProgressHours: 3.5,
          committedZones: ['Z-1'],
        },
      ],
    } as unknown as TurnContext);
    expect(rows[0]?.assignedWorker).toBe('W-1');
    expect(rows[0]?.assignedHours).toBe(3.5);
  });

  test('keeps an empty zone visible and skips entries without an id', () => {    const rows = zoneRows({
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

  test('reads the latest application coverage and marks a complete zone', () => {
    const rows = zoneRows({
      fields: [
        { id: 'F-001', acres: 100, zones: [{ id: 'Z-1', acres: 60 }] },
      ],
      spatial: {
        fields: [
          {
            fieldId: 'F-001',
            applications: [
              {
                orderId: 'WO-1',
                zoneId: 'Z-1',
                productId: 'glyphosate',
                kind: 'spray',
                rateUnit: 'L/ac',
                appliedRate: 1,
                workedFraction: 1,
                day: 12,
                yearIndex: 0,
              },
            ],
          },
        ],
      },
    } as unknown as TurnContext);
    expect(rows[0]?.coverageFraction).toBe(1);
    expect(rows[0]?.coverageComplete).toBe(true);
    expect(rows[0]?.coverageProduct).toBe('glyphosate');
  });
  test('carries per-zone crop and planted acres onto the zone board', () => {
    const cropContext = {
      fields: [
        {
          id: 'F-001',
          acres: 100,
          zones: [
            { id: 'Z-1', acres: 60, cropId: 'corn', standStage: 'V6' },
            { id: 'Z-2', acres: 40, cropId: 'soybean' },
          ],
        },
      ],
    } as unknown as TurnContext;
    const rows = zoneRows(cropContext);
    expect(rows.find((row) => row.id === 'Z-1')?.cropId).toBe('corn');
    expect(rows.find((row) => row.id === 'Z-2')?.cropId).toBe('soybean');
    const html = renderToStaticMarkup(
      createElement(ZoneBoard, {
        context: cropContext,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('100 ac planted');
    expect(html).toContain('Corn');
  });

  test('maps zone yield potential to a readable band and shows it', () => {
    expect(yieldPotentialBand(112)).toBe('Excellent');
    expect(yieldPotentialBand(82)).toBe('Good');
    expect(yieldPotentialBand(65)).toBe('Fair');
    expect(yieldPotentialBand(40)).toBe('Poor');
    const rows = zoneRows({
      fields: [
        {
          id: 'F-001',
          acres: 100,
          zones: [{ id: 'Z-1', acres: 60, yieldPotentialPct: 82 }],
        },
      ],
    } as unknown as TurnContext);
    expect(rows[0]?.yieldPotentialPct).toBe(82);
    const html = renderToStaticMarkup(
      createElement(ZoneBoard, {
        context: {
          fields: [
            {
              id: 'F-001',
              acres: 100,
              zones: [{ id: 'Z-1', acres: 60, yieldPotentialPct: 82 }],
            },
          ],
        } as unknown as TurnContext,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('yield potential 82% · Good');
  });

  test('carries per-zone season history onto the zone board', () => {
    const historyContext = {
      fields: [
        {
          id: 'F-001',
          acres: 100,
          zones: [
            {
              id: 'Z-1',
              acres: 60,
              history: [
                { cropId: 'corn', yearIndex: 0 },
                { cropId: 'soybean', yearIndex: 1, yieldPerAcre: 48 },
              ],
            },
          ],
        },
      ],
    } as unknown as TurnContext;
    const rows = zoneRows(historyContext);
    expect(rows[0]?.history).toEqual([
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'soybean', yearIndex: 1, yieldPerAcre: 48 },
    ]);
    const html = renderToStaticMarkup(
      createElement(ZoneBoard, {
        context: historyContext,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('corn Y0 → soybean Y1');
  });
});

describe('zone strip overlay', () => {
  const stripContext = {
    fields: [
      {
        id: 'F-001',
        acres: 100,
        zones: [
          { id: 'Z-1', acres: 70 },
          { id: 'Z-2', acres: 20 },
          { id: 'Z-3', acres: 10 },
        ],
      },
    ],
    spatial: {
      fields: [
        {
          fieldId: 'F-001',
          heightCells: 20,
          fieldCells: 200,
          headlandRows: 2,
          stripsReconcile: true,
          strips: [
            {
              zoneId: 'Z-2',
              acres: 20,
              sharePct: 20,
              rows: 4,
              cells: 40,
              neutral: false,
              strips: [{ startRow: 14, startCol: 0, rows: 4, cols: 10 }],
            },
            {
              zoneId: 'Z-1',
              acres: 70,
              sharePct: 70,
              rows: 14,
              cells: 140,
              neutral: false,
              strips: [{ startRow: 0, startCol: 0, rows: 14, cols: 10 }],
            },
            {
              zoneId: 'Z-3',
              acres: 10,
              sharePct: 10,
              rows: 0,
              cells: 0,
              neutral: true,
              strips: [],
            },
          ],
        },
      ],
    },
  } as unknown as TurnContext;

  test('reads strip row ranges and the zero-row flag per zone', () => {
    const rows = zoneRows(stripContext);
    expect(rows.find((row) => row.id === 'Z-1')?.stripRange).toBe('0–13');
    expect(rows.find((row) => row.id === 'Z-2')?.stripRange).toBe('14–17');
    const zero = rows.find((row) => row.id === 'Z-3');
    expect(zero?.stripNeutral).toBe(true);
    expect(zero?.stripRange).toBeUndefined();
  });

  test('orders overlay bands by row and keeps headland and reconciliation', () => {
    const [overlay] = fieldStripOverlays(stripContext);
    expect(overlay?.bands.map((band) => band.zoneId)).toEqual(['Z-1', 'Z-2']);
    expect(overlay?.headlandRows).toBe(2);
    expect(overlay?.fieldRows).toBe(20);
    expect(overlay?.reconcile).toBe(true);
  });

  test('renders the strip overlay, zero-row notice and totals', () => {
    const html = renderToStaticMarkup(
      createElement(ZoneBoard, {
        context: stripContext,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Strip overlay');
    expect(html).toContain('zero rows');
    expect(html).toContain('Z-1 14 rows (0–13)');
    expect(html).toContain('headland 2 rows');
    expect(html).toContain('strips + headland = field');
  });
});

describe('field desk erosion loss row', () => {
  test('carries the published soil loss onto the environment row', () => {
    const [row] = fieldEnvironmentRows({
      fields: [{ id: 'F-001', soilLostKgHa: 1250 }],
    } as unknown as TurnContext);
    expect(row?.soilLostKgHa).toBe(1250);
  });
});

describe('field desk hail damage row', () => {
  test('carries the hail damage band and replant flag onto the environment row', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-001',
          hailDamagePct: 0.4,
          hailDamageBand: 'severe',
          hailReplantRecommended: true,
        },
      ],
    } as unknown as TurnContext);
    expect(row?.hailDamagePct).toBe(0.4);
    expect(row?.hailDamageBand).toBe('severe');
    expect(row?.hailReplantRecommended).toBe(true);
  });

  test('carries the engine harvest quality value factor and haircut', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-001',
          explain: {
            harvestHaircut: { valueFactor: 1.05, haircutPct: -5 },
          },
        },
      ],
    } as unknown as TurnContext);
    expect(row?.qualityValueFactor).toBe(1.05);
    expect(row?.qualityHaircutPct).toBe(-5);
  });
});

describe('field desk tillage policy row', () => {
  test('carries the published tillage system and straw fate onto the environment row', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        { id: 'F-001', tillageSystem: 'no_till', strawFate: 'chop' },
      ],
    } as unknown as TurnContext);
    expect(row?.tillageSystem).toBe('no_till');
    expect(row?.strawFate).toBe('chop');
  });
});

describe('field desk day length row', () => {
  test('carries the published day length for every standing crop', () => {
    const [row] = fieldEnvironmentRows({
      fields: [{ id: 'F-001', dayLengthHours: 14.25 }],
    } as unknown as TurnContext);
    expect(row?.dayLengthHours).toBe(14.25);
  });
});

describe('field desk drainage rate row', () => {
  test('carries effective drainage and tile capacity onto the environment row', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-001',
          effectiveDrainageMmPerDay: 12,
          tileCapacityMmPerDay: 12,
          drainageRetention: { fraction: 0.25, basis: 'controlled outlet' },
        },
      ],
    } as unknown as TurnContext);
    expect(row?.effectiveDrainageMmPerDay).toBe(12);
    expect(row?.tileCapacityMmPerDay).toBe(12);
    expect(row?.drainageRetainedFraction).toBe(0.25);
  });
});

describe('field desk wind gate row', () => {
  test('carries the wind cap, current wind and rationale from the spray stop', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-001',
          sprayStop: {
            workWindowStatus: 'open',
            workWindowCode: 'OPEN',
            windGate: {
              capMs: 4,
              nowMs: 5.5,
              headroomMs: -1.5,
              exceeded: true,
              basis: 'lowest maxWindMs among the labeled products for this crop',
            },
          },
        },
      ],
    } as unknown as TurnContext);
    expect(row?.sprayStop?.windGate).toEqual({
      capMs: 4,
      nowMs: 5.5,
      headroomMs: -1.5,
      exceeded: true,
      basis: 'lowest maxWindMs among the labeled products for this crop',
    });
  });

  test('keeps windGate undefined when the seam publishes no cap', () => {
    const [row] = fieldEnvironmentRows({
      fields: [
        {
          id: 'F-001',
          sprayStop: { workWindowStatus: 'open', workWindowCode: 'OPEN' },
        },
      ],
    } as unknown as TurnContext);
    expect(row?.sprayStop?.windGate).toBeUndefined();
  });
});
