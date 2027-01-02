/**
 * Regression coverage for the field-zones entity-readiness findings
 * (F-01, F-02, F-03, F-04, F-09).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advanceZoneSoilWater } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createFieldZones } from '../../../src/farmbench/engine/field-zones.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { environmentalQualityBreakdown } from '../../../src/farmbench/engine/scoring.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { buildZoneAlerts } from '../../../src/farmbench/engine/zone-observability.ts';
import { checkZoneSprayBlocks } from '../../../src/farmbench/tools/work-order-label-checks.ts';

const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-ZONE';

function baseState(): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const soil = createSoil('loam');
  return {
    ...base,
    fields: [
      {
        id: FIELD_ID,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 40,
        widthM: 640,
        lengthM: 320,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil,
        zones: [
          { id: 'Z-01', acres: 20, yieldPotentialPct: 100 },
          { id: 'Z-02', acres: 20, yieldPotentialPct: 100 },
        ],
        zoneSoils: { 'Z-01': { ...soil }, 'Z-02': { ...soil } },
      },
    ],
    workOrders: [],
  };
}

function fieldOf(state: FarmState): FarmState['fields'][number] {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('field missing');
  return field;
}

type ZoneDECommitOrder = Parameters<typeof applyZoneDECommit>[1];

function sprayOrder(zoneId: string, rateLPerAcre: number): ZoneDECommitOrder {
  return {
    id: `WO-SPRAY-${zoneId}`,
    operation: 'spray',
    fieldId: FIELD_ID,
    acres: 20,
    zones: [{ id: zoneId, acres: 20 }],
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre,
    },
    status: 'complete',
  } as unknown as ZoneDECommitOrder;
}

describe('field-zones readiness', () => {
  test('F-02 a zone spray commit persists the per-zone annual spray rate', () => {
    const state = baseState();
    const clock = { ...state.clock, phase: 'morning' as const };
    const next = applyZoneDECommit(
      state,
      sprayOrder('Z-01', 1),
      'Z-01',
      clock,
      catalog.crops,
    );
    const zoneSpray = fieldOf(next).zoneSpray;
    expect(zoneSpray).toBeDefined();
    const plot = zoneSpray?.['Z-01'];
    expect(plot).toBeDefined();
    expect(plot?.sprayRateYearIndex).toBe(clock.yearIndex);
    expect(
      plot?.sprayRateByProduct?.['herbicide-broadleaf'] ?? 0,
    ).toBeGreaterThan(0);
    // The untouched zone accrues no annual rate for this pass.
    expect(
      zoneSpray?.['Z-02']?.sprayRateByProduct?.['herbicide-broadleaf'],
    ).toBeUndefined();
  });

  test('F-02 an over-ceiling zone annual rate blocks only that zone', () => {
    const state = baseState();
    const field = fieldOf(state);
    const sprayState: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              zoneSpray: {
                'Z-01': {
                  id: 'Z-01',
                  acres: 20,
                  soil: field.soil,
                  sprayRateYearIndex: state.clock.yearIndex,
                  sprayRateByProduct: { 'herbicide-broadleaf': 4.5 },
                },
              },
            }
          : candidate,
      ),
    };
    const blocked = checkZoneSprayBlocks({
      state: sprayState,
      field: fieldOf(sprayState),
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      targetZoneIds: ['Z-01', 'Z-02'],
      seed: 'fz-f02',
      operatorId: 'operator-1',
      legal: { strict: true },
    }).blocks;
    expect(blocked.some((block) => block.zoneId === 'Z-01')).toBe(true);
    expect(blocked.some((block) => block.zoneId === 'Z-02')).toBe(false);
  });

  test('F-03 re-planning zones keeps the surviving zone prior crop history', () => {
    const state = baseState();
    const withHistory: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              zoneHistories: {
                'Z-01': [{ cropId: 'corn', yearIndex: 0 }],
                'Z-02': [{ cropId: 'soybean', yearIndex: 0 }],
              },
            }
          : candidate,
      ),
    };
    const next = createFieldZones(withHistory, FIELD_ID, {
      plan: [
        { id: 'Z-01', acres: 20 },
        { id: 'Z-02', acres: 20 },
      ],
    });
    const zones = fieldOf(next).zones ?? [];
    expect(zones.find((zone) => zone.id === 'Z-01')?.priorCropHistory).toEqual([
      { cropId: 'corn', yearIndex: 0 },
    ]);
  });

  test('F-01 the soil-quality NAV bucket prices the acreage-weighted zone soil', () => {
    const state = baseState();
    const baseline = environmentalQualityBreakdown(state).soilQualityCents;
    const improved: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              zoneSoils: {
                'Z-01': {
                  ...candidate.soil,
                  phosphorusKgHa: 120,
                  potassiumKgHa: 400,
                  nitrogenKgHa: 250,
                },
                'Z-02': candidate.soil,
              },
            }
          : candidate,
      ),
    };
    expect(
      environmentalQualityBreakdown(improved).soilQualityCents,
    ).toBeGreaterThan(baseline);
  });

  test('F-04 a dry quarter-day flux draws down every zone soil water', () => {
    const state = baseState();
    const field = fieldOf(state);
    const before = { ...(field.zoneSoils ?? {}) };
    const after = advanceZoneSoilWater(field, {
      precipMm: 0,
      et0BaseMm: 4,
      airTempC: 20,
      hours: 6,
      drainageRetentionFactor: 0,
      tileDrainageMm: 0,
      pondedWaterMm: 0,
      infiltrationFactor: 1,
    });
    expect(after).toBeDefined();
    for (const zoneId of ['Z-01', 'Z-02']) {
      expect(after?.[zoneId]?.waterMm ?? 0).toBeLessThan(
        before[zoneId]?.waterMm ?? 0,
      );
    }
  });

  test('F-09 an over-ceiling zone annual rate yields a zone briefing alert', () => {
    const state = baseState();
    const field = fieldOf(state);
    const sprayState: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD_ID
          ? {
              ...candidate,
              zoneSpray: {
                'Z-01': {
                  id: 'Z-01',
                  acres: 20,
                  soil: field.soil,
                  sprayRateYearIndex: state.clock.yearIndex,
                  sprayRateByProduct: { 'herbicide-broadleaf': 5.5 },
                },
              },
            }
          : candidate,
      ),
    };
    const alerts = buildZoneAlerts(sprayState);
    expect(
      alerts.filter((alert) => alert.type === 'ZONE_SPRAY_RATE_ALERT'),
    ).toHaveLength(1);
    expect(buildZoneAlerts(baseState())).toHaveLength(0);
  });
});
