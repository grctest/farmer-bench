import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  assetWatchRows,
  blockedAccessRows,
  capacityStatus,
  droughtBand,
  energySiteRows,
  irrigationEstimate,
  irrigationPlanner,
  irrigationSettlement,
  rightExpiryNotice,
  rightRenewal,
  sensorConfidence,
  stageWindow,
  stockWaterRows,
  waterServiceView,
  waterSourceOptions,
  waterSources,
  winterisation,
  winterisationChecklist,
  zoneFactors,
} from '../src/game/water-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#water-plan]]
function record(
  kind: string,
  id: string,
  fields: Readonly<Record<string, string | number | boolean>> = {},
  extra: Partial<EntityRecordView> = {},
): EntityRecordView {
  return { kind, id, fields, ...extra };
}

describe('waterSources', () => {
  test('maps wells, river rights and pivots from scalar fields', () => {
    const rows = waterSources([
      record('right', 'WR-F1', {
        sourceType: 'well',
        annualLimitMl: 25,
        acres: 40,
        expiresYearIndex: 4,
        energyCostCentsPerKwh: 12,
        status: 'active',
      }),
      record('well', 'WELL-F1', { capacityLpm: 3000, condition: 90 }),
      record(
        'machine',
        'M-1',
        { equipmentId: 'irrigation_pivot', pivotUniformityPct: 88 },
        { label: 'Pivot' },
      ),
      record('right', 'WR-F2', {
        sourceType: 'surface',
        annualLimitMl: 10,
        reliability: 0.75,
      }),
      record('fence', 'FENCE-1', { condition: 80 }),
    ]);

    expect(rows.map((row) => row.id).sort()).toEqual([
      'M-1',
      'WELL-F1',
      'WR-F1',
      'WR-F2',
    ]);
    const well = rows.find((row) => row.id === 'WELL-F1');
    expect(well?.kind).toBe('well');
    expect(well?.lpm).toBe(3000);
    const right = rows.find((row) => row.id === 'WR-F1');
    expect(right?.kind).toBe('well');
    expect(right?.annualMl).toBe(25);
    expect(right?.centsPerKwh).toBe(12);
    expect(right?.status).toBe('active');
    expect(right?.acres).toBe(40);
    expect(right?.expiryYear).toBe(4);
    const river = rows.find((row) => row.id === 'WR-F2');
    expect(river?.kind).toBe('river');
    expect(river?.reliabilityPct).toBe(75);
    expect(rows.find((row) => row.id === 'M-1')?.kind).toBe('pivot');
  });

  test('returns nothing when no record looks like a water source', () => {
    expect(waterSources([record('worker', 'W-1', { skill: 70 })])).toEqual([]);
  });
});

describe('capacityStatus', () => {
  test('sums used and limit values and derives the percentage and remainder', () => {
    expect(
      capacityStatus([{ waterBudget: { usedMl: 4, annualLimitMl: 10 } }]),
    ).toEqual({ usedMl: 4, limitMl: 10, usedPct: 40, leftMl: 6 });
  });

  test('aggregates nested right rows', () => {
    expect(
      capacityStatus([
        { rights: [{ annualLimitMl: 20, usedMl: 5 }] },
        { annualLimitMl: 10, usedMl: 5 },
      ]),
    ).toEqual({ usedMl: 10, limitMl: 30, usedPct: 33.3, leftMl: 20 });
  });

  test('keeps partial values when only one side is present', () => {
    expect(capacityStatus([{ usedMl: 2 }])).toEqual({ usedMl: 2 });
    expect(capacityStatus([{ remainingMl: 3 }])).toEqual({ leftMl: 3 });
    expect(capacityStatus([{ remainingLitres: 999 }])).toEqual({});
    expect(capacityStatus([])).toEqual({});
  });
});

describe('irrigationEstimate', () => {
  test('computes volume, hours, energy and cost from full input', () => {
    const estimate = irrigationEstimate({
      mm: 12,
      acres: 10,
      lpm: 1000,
      kwhPerMl: 1.8,
      centsPerKwh: 12,
    });
    expect(estimate.litres).toBeCloseTo(485_622.770688, 3);
    expect(estimate.hours).toBeCloseTo(8.0937, 3);
    expect(estimate.kwh).toBeCloseTo(0.8741, 3);
    expect(estimate.costCents).toBe(10);
  });

  test('only computes what the present values allow', () => {
    const partial = irrigationEstimate({ mm: 1, acres: 1 });
    expect(partial.litres).toBeCloseTo(4046.8564224, 3);
    expect(partial.hours).toBeUndefined();
    expect(partial.kwh).toBeUndefined();
    expect(partial.costCents).toBeUndefined();
    expect(irrigationEstimate({ mm: 12 })).toEqual({});
    expect(irrigationEstimate({ lpm: 1000 })).toEqual({});
    expect(irrigationEstimate({ centsPerKwh: 12 })).toEqual({});
  });
});

describe('stageWindow', () => {
  test('is empty when the field reports nothing', () => {
    expect(stageWindow({})).toEqual({});
  });

  test('reads the stage and window days', () => {
    expect(stageWindow({ stage: 'flowering', stageWindowDays: 5 })).toEqual({
      stage: 'flowering',
      windowDays: 5,
    });
  });

  test('reads a nested stage and the irrigation advice note', () => {
    const window = stageWindow({
      crop: { stage: 'grain fill' },
      waterBudget: {
        irrigationWindowAdvice: {
          weight: 1.4,
          inPeakWindow: true,
          peakStages: ['grain fill'],
        },
      },
    });
    expect(window.stage).toBe('grain fill');
    expect(window.note).toContain('peak');
    expect(window.note).toContain('1.4');
  });
});

describe('winterisation', () => {
  test('lists frost rows and warns on a burst', () => {
    const status = winterisation([
      record('field', 'F-1', { burstUntilDay: 312, repairCostCents: 65000 }),
      record('field', 'F-2', {
        winterised: false,
        dueDay: 280,
        daysLeft: 12,
        status: 'not winterised',
      }),
      record('fence', 'FENCE-1', { condition: 70 }),
    ]);
    expect(status.burst).toBe(true);
    expect(status.warning).toContain('Burst');
    expect(status.warning).toContain('F-1');
    expect(status.warning).toContain('650');
    expect(status.rows).toEqual([
      {
        id: 'F-2',
        dueDay: 280,
        daysLeft: 12,
        status: 'not winterised',
      },
    ]);
  });

  test('reports no burst when nothing is flagged', () => {
    expect(winterisation([])).toEqual({ rows: [], burst: false });
  });
});

describe('rightRenewal', () => {
  test('reads renewal facts from present right fields only', () => {
    expect(
      rightRenewal([
        record('right', 'WR-F1', {
          annualLimitMl: 25,
          usedMl: 5,
          acres: 40,
          expiresYearIndex: 4,
          expiresDay: 120,
          daysUntil: 30,
          renewalFeeCents: 12_000,
        }),
        record('right', 'WR-F2', { rightId: 'R-9', acres: 10 }),
      ]),
    ).toEqual([
      {
        id: 'WR-F1',
        acres: 40,
        expiresYear: 4,
        expiresDay: 120,
        daysLeft: 30,
        remainingMl: 20,
        renewalFeeCents: 12_000,
      },
      { id: 'WR-F2', rightId: 'R-9', acres: 10 },
    ]);
  });

  test('omits rights with no renewal data and non-right records', () => {
    expect(rightRenewal([])).toEqual([]);
    expect(rightRenewal([record('worker', 'W-1', { skill: 70 })])).toEqual([]);
    expect(rightRenewal([record('right', 'WR-2', {})])).toEqual([]);
  });
});

describe('rightExpiryNotice', () => {
  test('words expiry from the published year and the session year', () => {
    expect(rightExpiryNotice(4, 1)).toEqual({
      label: '3 years left',
      tone: 'future',
    });
    expect(rightExpiryNotice(2, 1)).toEqual({
      label: '1 year left',
      tone: 'future',
    });
    expect(rightExpiryNotice(1, 1)).toEqual({
      label: 'expires this year',
      tone: 'due',
    });
    expect(rightExpiryNotice(0, 1)).toEqual({
      label: 'expired',
      tone: 'expired',
    });
  });

  test('claims nothing when the right publishes no expiry year', () => {
    expect(rightExpiryNotice(undefined, 1)).toBeUndefined();
  });
});

describe('winterisationChecklist', () => {
  test('lists boolean-ish winter items and ignores year/day numbers', () => {
    const checklist = winterisationChecklist([
      {
        id: 'F-1',
        winterised: true,
        drainPurged: false,
        purgeLines: 'done',
        insulatePipes: 1,
        blowoutDone: 'pending',
        winterisedYearIndex: 1,
        winterisedDay: 280,
      },
      { id: 'F-2', condition: 80 },
    ]);
    expect(checklist.rows).toEqual([
      { id: 'F-1', item: 'winterised', done: true },
      { id: 'F-1', item: 'drainPurged', done: false },
      { id: 'F-1', item: 'purgeLines', done: true },
      { id: 'F-1', item: 'insulatePipes', done: true },
      { id: 'F-1', item: 'blowoutDone', done: false },
    ]);
    expect(checklist.repairWindow).toBeUndefined();
  });

  test('reads nested checklist items and the repair window', () => {
    const checklist = winterisationChecklist([
      {
        id: 'F-3',
        winterisation: { drainDone: true, purgeDone: false },
        burstDaysLeft: 12,
        burstCostEstimateCents: 65_000,
      },
    ]);
    expect(checklist.rows).toEqual([
      { id: 'F-3', item: 'drainDone', done: true },
      { id: 'F-3', item: 'purgeDone', done: false },
    ]);
    expect(checklist.repairWindow).toEqual({
      daysLeft: 12,
      burstCostCents: 65_000,
    });
  });

  test('is empty when nothing is reported', () => {
    expect(winterisationChecklist([])).toEqual({ rows: [] });
    expect(winterisationChecklist([{ id: 'F-4' }])).toEqual({ rows: [] });
  });
});

describe('zoneFactors', () => {
  test('keeps only the factors a field reports', () => {
    expect(
      zoneFactors([
        {
          id: 'F-1',
          soilWaterMm: 34,
          etDeficitFactor: 0.8,
          waterBudget: { kc: 1.1, stageWeightMm: 12 },
        },
        { id: 'F-2', waterStressKy: 0.8 },
      ]),
    ).toEqual([
      {
        fieldId: 'F-1',
        kc: 1.1,
        stressPct: 20,
        soilWaterMm: 34,
        stageWeightMm: 12,
      },
    ]);
  });

  test('is empty with no fields or no numeric factors', () => {
    expect(zoneFactors([])).toEqual([]);
    expect(zoneFactors([{ id: 'F-3', trafficable: true }])).toEqual([]);
  });
});

describe('sensorConfidence', () => {
  test('normalises confidence and keeps present readings only', () => {
    expect(
      sensorConfidence([
        record('sensor', 'S-1', {
          accuracy: 0.82,
          lastReadingDay: 12,
          active: true,
        }),
        record('sensor', 'S-2', { confidencePct: 64, status: 'outage' }),
        record('sensor', 'S-3', {}),
      ]),
    ).toEqual([
      {
        sensorId: 'S-1',
        confidencePct: 82,
        lastReadDay: 12,
        status: 'active',
      },
      { sensorId: 'S-2', confidencePct: 64, status: 'outage' },
      { sensorId: 'S-3' },
    ]);
  });

  test('ignores records that are not sensors', () => {
    expect(sensorConfidence([])).toEqual([]);
    expect(sensorConfidence([record('worker', 'W-1', { skill: 70 })])).toEqual(
      [],
    );
  });
});

describe('droughtBand', () => {
  test('turns a drought severity into a percent of normal', () => {
    expect(droughtBand([{ waterBudget: { droughtSeverity: 0.4 } }])).toEqual({
      pctOfNormal: 60,
      source: 'droughtSeverity',
      tone: 'warning',
      label: 'Moderate drought',
    });
  });

  test('prefers an explicit percent of normal', () => {
    expect(droughtBand([{ pctOfNormal: 82 }])).toEqual({
      pctOfNormal: 82,
      source: 'pctOfNormal',
      tone: 'success',
      label: 'Normal',
    });
  });

  test('reads the per-field drought severity published on the field row', () => {
    expect(droughtBand([{ droughtSeverity: 0.25 }])).toEqual({
      pctOfNormal: 75,
      source: 'droughtSeverity',
      tone: 'warning',
      label: 'Moderate drought',
    });
  });

  test('is muted with no drought field', () => {
    expect(droughtBand([])).toEqual({ tone: 'muted' });
  });
});

describe('waterServiceView', () => {
  test('reads the engine water service block per field', () => {
    expect(
      waterServiceView([
        {
          fieldId: 'F-1',
          waterService: {
            sourceId: 'WR-F1',
            kind: 'well',
            flowPerHour: 4200,
            tariffCentsPerUnit: 38,
            tariffUnit: 'ML',
            reliabilityPct: 90,
            curtailment: { rightPct: 0, advisoryRisk: 'low' },
            status: 'blocked',
            nextRejectionCode: 'WATER_RIGHT_EXPIRED',
            nextRejectionReason: 'The right expired.',
            probeMm: 1,
            pivotUniformityPct: null,
            pivotUniformityFactor: 1,
            pivotClogged: false,
            droughtSeverity: 0.2,
            priorityYear: 2014,
            expiresYearIndex: null,
            basis: 'advisory-projection',
            settlementInput: false,
            enablingTool: 'buy_water_right',
          },
        },
        { fieldId: 'F-2', soilWaterMm: 34 },
      ]),
    ).toEqual([
      {
        fieldId: 'F-1',
        sourceId: 'WR-F1',
        kind: 'well',
        flowPerHour: 4200,
        tariffCentsPerUnit: 38,
        tariffUnit: 'ML',
        reliabilityPct: 90,
        curtailmentRightPct: 0,
        curtailmentAdvisoryRisk: 'low',
        status: 'blocked',
        nextRejectionCode: 'WATER_RIGHT_EXPIRED',
        nextRejectionReason: 'The right expired.',
        droughtSeverity: 0.2,
        priorityYear: 2014,
        enablingTool: 'buy_water_right',
        basis: 'advisory-projection',
        settlementInput: false,
      },
    ]);
  });

  test('keeps only published members and never invents a source', () => {
    const [row] = waterServiceView([
      { id: 'F-1', waterService: { status: 'ok' } },
    ]);
    expect(row).toEqual({
      fieldId: 'F-1',
      sourceId: 'none',
      kind: 'unknown',
      status: 'ok',
    });
  });

  test('is empty when no field publishes the block', () => {
    expect(waterServiceView([])).toEqual([]);
    expect(waterServiceView([{ fieldId: 'F-1' }])).toEqual([]);
  });
});

describe('waterSourceOptions', () => {
  test('dedupes catalog sources and keeps drought-adjusted values', () => {
    const sources = {
      sources: [
        {
          id: 'src-well',
          sourceType: 'groundwater',
          reliabilityPct: 95,
          availabilityFactor: 0.8,
          reliableFlowLpm: 3000,
          costCentsPerMl: 420,
          recommended: false,
        },
        {
          id: 'src-river',
          sourceType: 'surface',
          reliabilityPct: 55,
          availabilityFactor: 0.4,
          reliableFlowLpm: 900,
          costCentsPerMl: 180,
          recommended: true,
        },
      ],
    };
    expect(
      waterSourceOptions([
        { fieldId: 'F-1', waterBudget: sources },
        { fieldId: 'F-2', waterBudget: sources },
      ]),
    ).toEqual([
      {
        id: 'src-well',
        sourceType: 'groundwater',
        reliableFlowLpm: 3000,
        costCentsPerMl: 420,
        reliabilityPct: 95,
        availabilityFactor: 0.8,
      },
      {
        id: 'src-river',
        sourceType: 'surface',
        reliableFlowLpm: 900,
        costCentsPerMl: 180,
        reliabilityPct: 55,
        availabilityFactor: 0.4,
        recommended: true,
      },
    ]);
    expect(waterSourceOptions([{ fieldId: 'F-3' }])).toEqual([]);
  });
});

describe('irrigationPlanner', () => {
  test('sorts by stage weight then driest soil and joins the service', () => {
    const rows = irrigationPlanner([
      {
        fieldId: 'F-1',
        cropId: 'corn',
        stage: 'emergence',
        soilWaterMm: 40,
        fieldCapacityMm: 60,
        waterBudget: {
          irrigationWindowAdvice: {
            weight: 1,
            inPeakWindow: false,
            peakStages: ['flowering'],
          },
        },
        waterService: {
          sourceId: 'WR-F1',
          kind: 'well',
          tariffCentsPerUnit: 38,
          status: 'ok',
          pivotUniformityPct: 92,
        },
      },
      {
        fieldId: 'F-2',
        cropId: 'corn',
        stage: 'flowering',
        soilWaterMm: 15,
        fieldCapacityMm: 60,
        waterBudget: {
          irrigationWindowAdvice: {
            weight: 1.5,
            inPeakWindow: true,
            peakStages: ['flowering'],
          },
        },
        waterService: {
          sourceId: 'WR-F2',
          kind: 'river',
          tariffCentsPerUnit: 20,
          status: 'blocked',
          nextRejectionCode: 'WATER_RIGHT_EXPIRED',
          nextRejectionReason: 'Right expired.',
        },
      },
      {
        fieldId: 'F-3',
        cropId: 'corn',
        stage: 'flowering',
        soilWaterMm: 10,
        fieldCapacityMm: 60,
        waterBudget: {
          irrigationWindowAdvice: {
            weight: 1.5,
            inPeakWindow: true,
            peakStages: ['flowering'],
          },
        },
      },
    ]);
    expect(rows.map((row) => row.fieldId)).toEqual(['F-3', 'F-2', 'F-1']);
    expect(rows[1]?.stageWeight).toBe(1.5);
    expect(rows[1]?.inPeakWindow).toBe(true);
    expect(rows[1]?.soilWaterPct).toBe(25);
    expect(rows[1]?.nextRejectionCode).toBe('WATER_RIGHT_EXPIRED');
    expect(rows[1]?.tariffCentsPerMl).toBe(20);
    expect(rows[2]?.soilWaterPct).toBe(66.7);
  });

  test('leaves unpublished values absent', () => {
    expect(irrigationPlanner([{ fieldId: 'F-9' }])).toEqual([
      { fieldId: 'F-9' },
    ]);
    expect(irrigationPlanner([])).toEqual([]);
  });
});

describe('assetWatchRows', () => {
  test('keeps well-formed watch rows and their engine order', () => {
    const rows = assetWatchRows([
      {
        assetId: 'IF-1',
        kind: 'ditch',
        condition: 12,
        serviceState: 'blocked',
        affects: ['field_access', 'drainage'],
        enablingTool: 'repair_infrastructure_asset',
        pausedWorkOrderIds: ['WO-1'],
      },
      {
        assetId: 'IF-2',
        kind: 'pump',
        condition: 55,
        serviceState: 'degraded',
        affects: ['irrigation'],
        pausedWorkOrderIds: [],
      },
    ]);
    expect(rows).toEqual([
      {
        assetId: 'IF-1',
        kind: 'ditch',
        condition: 12,
        serviceState: 'blocked',
        affects: ['field_access', 'drainage'],
        enablingTool: 'repair_infrastructure_asset',
        pausedWorkOrderIds: ['WO-1'],
      },
      {
        assetId: 'IF-2',
        kind: 'pump',
        condition: 55,
        serviceState: 'degraded',
        affects: ['irrigation'],
        pausedWorkOrderIds: [],
      },
    ]);
  });

  test('keeps the engine year-aware due countdown when published', () => {
    const rows = assetWatchRows([
      {
        assetId: 'IF-1',
        kind: 'pump',
        condition: 60,
        serviceState: 'degraded',
        affects: ['irrigation'],
        pausedWorkOrderIds: [],
        dueDay: 300,
        daysUntilDue: -70,
      },
    ]);
    expect(rows[0]?.daysUntilDue).toBe(-70);
    expect(rows[0]?.dueDay).toBe(300);
  });

  test('drops rows without an id, condition or known service state', () => {
    expect(
      assetWatchRows([
        { kind: 'ditch', condition: 10, serviceState: 'blocked' },
        { assetId: 'IF-1', serviceState: 'blocked' },
        { assetId: 'IF-2', condition: 10, serviceState: 'invented' },
        { assetId: 'IF-3', condition: 10, serviceState: 'ok' },
      ]).map((row) => row.assetId),
    ).toEqual(['IF-3']);
  });

  test('is empty when the observation carries no watch list', () => {
    expect(assetWatchRows(undefined)).toEqual([]);
    expect(assetWatchRows({ rows: [] })).toEqual([]);
  });

  test('names every blocked row, not only field-access blocks', () => {
    const rows = assetWatchRows([
      {
        assetId: 'IF-1',
        condition: 5,
        serviceState: 'blocked',
        affects: ['field_access'],
      },
      {
        assetId: 'IF-2',
        condition: 10,
        serviceState: 'blocked',
        affects: ['irrigation'],
      },
      {
        assetId: 'IF-3',
        condition: 60,
        serviceState: 'degraded',
        affects: ['field_access'],
      },
    ]);
    expect(blockedAccessRows(rows).map((row) => row.assetId)).toEqual([
      'IF-1',
      'IF-2',
    ]);
  });
});

describe('stockWaterRows', () => {
  test('reads trough spaces, flow, heat and frozen share from the herd nutrition', () => {
    const rows = stockWaterRows([
      {
        id: 'HERD-1',
        head: 40,
        nutrition: {
          waterReserveL: 12000,
          waterDaysRemaining: 3.5,
          frozenWaterFraction: 0.4,
          waterQuality: {
            qualityScore: 0.8,
            troughSpaces: 24,
            flowLpm: 12,
            heated: false,
          },
        },
      },
    ]);
    expect(rows[0]).toMatchObject({
      herdId: 'HERD-1',
      head: 40,
      waterReserveL: 12000,
      waterDaysRemaining: 3.5,
      frozenWaterFraction: 0.4,
      frozenShareText: '40% · half frozen',
      troughSpaces: 24,
      flowLpm: 12,
      heated: false,
      freezeState: 'unheated',
    });
  });

  test('marks a heated trough and skips a herd with no nutrition', () => {
    const rows = stockWaterRows([
      {
        id: 'HERD-2',
        nutrition: { waterQuality: { heated: true, troughSpaces: 30 } },
      },
      { id: 'HERD-3' },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.freezeState).toBe('heated');
  });
});

describe('energySiteRows', () => {
  test('reads a site and joins its structure condition by id', () => {
    const rows = energySiteRows([
      record('structure', 'ENERGY-1', {
        condition: 82,
        capacity: 40,
        capacityUnit: 'acres',
      }),
      record('energySite', 'ENERGY-1', {
        fieldId: 'F-1',
        technology: 'solar',
        acres: 40,
        capacityKw: 120,
        performanceRatio: 0.8,
        capitalCents: 5_000_000,
        annualRevenueCents: 900_000,
        decommissionLiabilityCents: 250_000,
        lastSettledKwhGenerated: 140_000,
      }),
    ]);
    expect(rows).toEqual([
      {
        id: 'ENERGY-1',
        technology: 'solar',
        fieldId: 'F-1',
        acres: 40,
        capacityKw: 120,
        performanceRatio: 0.8,
        capitalCents: 5_000_000,
        annualRevenueCents: 900_000,
        decommissionLiabilityCents: 250_000,
        conditionPct: 82,
        lastSettledKwhGenerated: 140_000,
      },
    ]);
  });

  test('keeps absent fields absent instead of inventing them', () => {
    const rows = energySiteRows([record('energySite', 'ENERGY-2', {})]);
    expect(rows).toEqual([{ id: 'ENERGY-2' }]);
    expect(rows[0]?.conditionPct).toBeUndefined();
  });

  test('reads the projected sun and day production onto the site row', () => {
    const rows = energySiteRows([
      record('energySite', 'ENERGY-4', {
        technology: 'solar',
        capacityKw: 120,
        performanceRatio: 0.8,
        solarMjToday: 21.5,
        todayKwh: 573.33,
      }),
    ]);
    expect(rows[0]?.solarMjToday).toBe(21.5);
    expect(rows[0]?.todayKwh).toBe(573.33);
  });

  test('ignores non-energy records', () => {
    expect(
      energySiteRows([
        record('structure', 'ENERGY-3', { condition: 50 }),
        record('waterRight', 'WR-1', { acres: 10 }),
      ]),
    ).toEqual([]);
  });
});

describe('irrigation settlement', () => {
  test('reads settled water, energy and cost from the field budget', () => {
    expect(
      irrigationSettlement([
        {
          fieldId: 'F-1',
          waterBudget: {
            irrigation: {
              events: 2,
              volumeMl: 1.5,
              energyKwh: 12.5,
              costCents: 13_750,
              last: {
                day: 180,
                volumeMl: 0.75,
                energyKwh: 6.25,
                costCents: 6_875,
                wastedWaterMm: 1.25,
              },
            },
          },
        },
        { fieldId: 'F-2', waterBudget: { rightsMl: 100 } },
      ]),
    ).toEqual([
      {
        fieldId: 'F-1',
        events: 2,
        volumeMl: 1.5,
        energyKwh: 12.5,
        costCents: 13_750,
        lastDay: 180,
        lastWastedMm: 1.25,
      },
    ]);
  });
});
