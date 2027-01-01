/** §A persistence: scenario zones, clone-half split, zone history, VRA persist. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  historyForZone,
  mergeFieldZoneHistoriesToField,
  mergeZonedStoreToFieldHistory,
  rotationAcceptance,
  rotationPenaltyForFieldZone,
  rotationPenaltyForZoneHistory,
  withFieldAndZoneHistory,
  withZonedHistory,
  zoneHistoryKey,
} from '../../../src/farmbench/engine/field-history.ts';
import { fieldZonesYieldFactor } from '../../../src/farmbench/engine/field-zones.ts';
import {
  attachRealismZonesToField,
  buildCloneHalfZonesForField,
  buildGridRefForField,
  buildSingleZoneForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applyVariableRateToField,
  buildVariableRatePersistence,
  fieldPrescriptionRatesByZone,
  persistVariableRateToField,
  prescriptionRatesByZone,
  type VariableRateApplication,
  type VariableRatePrescription,
  variableRatePrescription,
} from '../../../src/farmbench/engine/soil-variable-rate.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function requireNutrient(
  variableRate: Readonly<
    Record<
      string,
      {
        readonly prescription: VariableRatePrescription;
        readonly application: VariableRateApplication;
      }
    >
  >,
  nutrient: string,
): { readonly prescription: VariableRatePrescription } {
  const entry = variableRate[nutrient];
  if (entry === undefined) throw new Error(`missing ${nutrient} prescription`);
  return { prescription: entry.prescription };
}

function requireField(
  state: Pick<FarmState, 'fields'>,
  id = 'F-001',
): FarmState['fields'][number] {
  const field = state.fields.find((field) => field.id === id);
  if (field === undefined) throw new Error(`missing field ${id}`);
  return field;
}

const samples = [
  { phosphorusKgHa: 8, potassiumKgHa: 90, ph: 6.0 },
  { phosphorusKgHa: 10, potassiumKgHa: 95, ph: 6.2 },
  { phosphorusKgHa: 20, potassiumKgHa: 130, ph: 6.6 },
  { phosphorusKgHa: 30, potassiumKgHa: 150, ph: 6.8 },
];

// @lat: [[unit-engine#Engine unit tests#scenario zone attach]]
describe('scenario zone attach', () => {
  test('every opening carries two-strip zones, gridRef and zone soils', () => {
    const state = buildStartingState(catalog);
    const field = state.fields.find((field) => field.id === 'F-001');
    expect(field).toBeDefined();
    expect(field?.zones?.map((zone) => zone.id)).toEqual(['Z-01', 'Z-02']);
    expect(field?.zones?.map((zone) => zone.acres)).toEqual([20, 20]);
    expect(field?.gridRef?.cellM).toBe(1);
    expect(Object.keys(field?.zoneSoils ?? {}).sort()).toEqual([
      'Z-01',
      'Z-02',
    ]);
  });

  test('realism_v1 builds explicit zones + gridRef + zoneSoils', () => {
    const state = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = state.fields.find((field) => field.id === 'F-001');
    expect(field?.zones?.length).toBe(2);
    expect(field?.zones?.[0]?.id).toBe('Z-01');
    expect(field?.zones?.[0]?.acres).toBeCloseTo(20, 9);
    expect(field?.zones?.[1]?.id).toBe('Z-02');
    expect(field?.zones?.[1]?.acres).toBeCloseTo(20, 9);
    expect(field?.gridRef?.fieldId).toBe('F-001');
    expect(field?.gridRef?.chunkCells).toBe(64);
    expect(field?.gridRef?.widthCells).toBe(200);
    expect(field?.gridRef?.heightCells).toBe(809);
    expect(field?.zoneSoils?.['Z-01']?.ph).toEqual(field?.soil.ph);
    expect(field?.zoneSoils?.['Z-02']?.ph).toEqual(field?.soil.ph);
  });

  test('default call stays legacy-identical (no options ≡ standard)', () => {
    const defaultState = buildStartingState(catalog);
    const explicitState = buildStartingState(catalog, {});
    expect(JSON.stringify(defaultState)).toBe(JSON.stringify(explicitState));
  });
});

// @lat: [[unit-engine#Engine unit tests#clone-half two-zone split]]
describe('clone-half two-zone split', () => {
  test('clone-half covers the same acres in one field', () => {
    const zones = buildCloneHalfZonesForField({
      fieldId: 'F-001',
      acres: 40,
    });
    expect(zones.length).toBe(2);
    expect(zones[0]?.id).toBe('Z-01');
    expect(zones[1]?.id).toBe('Z-02');
    const total = (zones[0]?.acres ?? 0) + (zones[1]?.acres ?? 0);
    expect(total).toBeCloseTo(40, 9);
    expect(zones[0]?.acres).toBe(20);
    expect(zones[1]?.acres).toBe(20);
  });

  test('attached clone-half field validates and clones soils per zone', () => {
    const state = buildStartingState(catalog);
    const base = requireField(state);
    expect(base).toBeDefined();
    const zones = buildCloneHalfZonesForField({
      fieldId: 'F-001',
      acres: 40,
      ...(base.soilClass === undefined ? {} : { soilClass: base.soilClass }),
    });
    const attached = attachRealismZonesToField(base, zones);
    expect(attached.zones?.length).toBe(2);
    expect(Object.keys(attached.zoneSoils ?? {}).sort()).toEqual([
      'Z-01',
      'Z-02',
    ]);
    expect(attached.zoneSoils?.['Z-01']).toEqual(base.soil);
    expect(attached.gridRef?.fieldId).toBe('F-001');
  });

  test('single-zone and gridRef builders reject bad input', () => {
    expect(() =>
      buildSingleZoneForField({ fieldId: 'F-001', acres: 0 }),
    ).toThrow(/positive/);
    expect(() =>
      buildGridRefForField({ fieldId: 'F-001', widthM: 0, lengthM: 809 }),
    ).toThrow(/positive/);
    expect(() =>
      buildGridRefForField({
        fieldId: 'F-001',
        widthM: 200,
        lengthM: 809,
        cellM: 7 as never,
      }),
    ).toThrow(/cellM/);
  });
});

// @lat: [[unit-engine#Engine unit tests#zone-keyed history]]
describe('zone-keyed history', () => {
  test('per-zone series isolate; legacy field history is the merge', () => {
    expect(zoneHistoryKey('F-001', 'Z-01')).toBe('F-001:Z-01');
    let store = withZonedHistory(undefined, 'F-001', 'Z-01', 'corn', 0, 180);
    store = withZonedHistory(store, 'F-001', 'Z-01', 'soybean', 1, 55);
    store = withZonedHistory(store, 'F-001', 'Z-02', 'corn', 1, 150);
    expect(historyForZone(store, 'F-001', 'Z-01').length).toBe(2);
    expect(historyForZone(store, 'F-001', 'Z-02').length).toBe(1);
    expect(historyForZone(store, 'F-001', 'Z-09')).toEqual([]);
    expect(historyForZone(undefined, 'F-001', 'Z-01')).toEqual([]);
    const merged = mergeZonedStoreToFieldHistory(store, 'F-001', [
      'Z-01',
      'Z-02',
    ]);
    expect(merged.map((record) => record.yearIndex)).toEqual([0, 1]);
    // Bounded: 5 appends keep the last 4 for the zone series.
    for (let yearIndex = 2; yearIndex < 6; yearIndex += 1) {
      store = withZonedHistory(store, 'F-001', 'Z-01', 'corn', yearIndex);
    }
    expect(historyForZone(store, 'F-001', 'Z-01').length).toBe(4);
    expect(historyForZone(store, 'F-001', 'Z-01')[0]?.yearIndex).toBe(2);
  });

  test('field zone histories round-trip with legacy merge', () => {
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = requireField(base);
    let next = withFieldAndZoneHistory(field, 'corn', 0, 180, 'Z-01');
    expect(next.zoneHistories?.['Z-01']?.length).toBe(1);
    expect(next.fieldHistory?.length).toBe(1);
    next = withFieldAndZoneHistory(next, 'soybean', 1, 55, 'Z-01');
    expect(
      next.fieldHistory?.map((fieldHistory) => fieldHistory.yearIndex),
    ).toEqual([0, 1]);
    // Unknown zone degrades to the legacy field path.
    const legacy = withFieldAndZoneHistory(field, 'corn', 0, 180, 'Z-99');
    expect(legacy.zoneHistories).toBeUndefined();
    expect(legacy.fieldHistory?.length).toBe(1);
    expect(mergeFieldZoneHistoriesToField(next.zoneHistories) ?? []).toEqual([
      ...(next.fieldHistory ?? []),
    ]);
  });

  test('zone rotation penalty delegates to rotationAcceptance math', () => {
    const history = [
      { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
      { cropId: 'corn', yearIndex: 1, yieldPerAcre: 175 },
    ];
    const viaZone = rotationPenaltyForZoneHistory(history, 'corn', 2);
    const viaField = rotationAcceptance({
      history,
      cropId: 'corn',
      currentYearIndex: 2,
    });
    expect(viaZone.penaltyFactor).toBe(viaField.penaltyFactor);
    expect(viaZone.consecutiveYears).toBe(viaField.consecutiveYears);
    expect(viaZone.reasons).toEqual(viaField.reasons);
    // Per-zone isolation: Z-02 on new ground scores no penalty.
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = requireField(base);
    const planted = withFieldAndZoneHistory(field, 'corn', 1, 175, 'Z-01');
    const z1 = rotationPenaltyForFieldZone(planted, 'Z-01', 'corn', 2);
    const z2 = rotationPenaltyForFieldZone(planted, 'Z-02', 'corn', 2);
    expect(z1.penaltyFactor).toBeLessThan(1);
    expect(z2.penaltyFactor).toBe(1);
    expect(fieldZonesYieldFactor(field.zones)).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#VRA persist + per-zone rates]]
describe('VRA persist + per-zone rates', () => {
  test('realism persist writes zones keyed to prescriptions', () => {
    const base = requireField(buildStartingState(catalog));
    const { field, variableRate } = persistVariableRateToField(
      base,
      { samples, maxZones: 2 },
      'realism',
    );
    expect(field.zones?.length).toBe(2);
    expect(field.zones?.map((zone) => zone.id)).toEqual(['Z-01', 'Z-02']);
    expect(field.prescriptions?.length).toBe(4);
    const zoneIds = new Set((field.zones ?? []).map((zone) => zone.id));
    for (const line of field.prescriptions ?? []) {
      expect(zoneIds.has(line.zoneId)).toBe(true);
    }
    const pRates = prescriptionRatesByZone(
      requireNutrient(variableRate, 'phosphorus').prescription,
    );
    expect(Object.keys(pRates).sort()).toEqual(['Z-01', 'Z-02']);
    const live = fieldPrescriptionRatesByZone(field, 'fertilizer-p2o5');
    expect(live).not.toBeNull();
    expect(Object.keys(live ?? {}).sort()).toEqual(['Z-01', 'Z-02']);
    // Per-zone rates differ on heterogeneous samples.
    expect(pRates['Z-01']).not.toBe(pRates['Z-02']);
  });

  test('standard persist keeps existing realism zones and writes legacy management zones', () => {
    const base = requireField(buildStartingState(catalog));
    const { field } = persistVariableRateToField(
      base,
      { samples, maxZones: 2 },
      'standard',
    );
    expect(field.zones?.map((zone) => zone.id)).toEqual(['Z-01', 'Z-02']);
    expect(field.managementZones?.length).toBe(2);
    expect(field.prescriptions?.length).toBe(4);
    expect(fieldPrescriptionRatesByZone(field, 'no-such-product')).toBeNull();
  });

  test('1-zone VRA equals the blanket rate (≡ legacy)', () => {
    const built = buildVariableRatePersistence(40, {
      samples: [{ phosphorusKgHa: 15, potassiumKgHa: 100, ph: 6.4 }],
      maxZones: 3,
    });
    expect(built.zones.length).toBe(1);
    expect(built.prescriptions.length).toBe(2);
    const phosphorusPrescription = requireNutrient(
      built.variableRate,
      'phosphorus',
    ).prescription;
    expect(phosphorusPrescription.zones.length).toBe(1);
    expect(phosphorusPrescription.zones[0]?.rateKgHa).toBe(
      phosphorusPrescription.uniformRateKgHa,
    );
    const base = requireField(buildStartingState(catalog));
    const applied = applyVariableRateToField(base, built, 'realism');
    expect(applied.zones?.length).toBe(1);
    const soil = createSoil('loam');
    expect(soil.nitrogenKgHa).toBeGreaterThanOrEqual(0);
  });

  test('prescription per-zone rates match hand-computed recommendations', () => {
    // P 8 → 45, P 30 → 0 (thresholds); uniform is the acre-weighted mean.
    const rx = variableRatePrescription({
      zones: [
        {
          id: 'Z-01',
          acres: 20,
          sampleCount: 1,
          phosphorusKgHa: 8,
          potassiumKgHa: 90,
          ph: 6.0,
          organicMatterPct: 3,
        },
        {
          id: 'Z-02',
          acres: 20,
          sampleCount: 1,
          phosphorusKgHa: 30,
          potassiumKgHa: 150,
          ph: 6.8,
          organicMatterPct: 3,
        },
      ],
      nutrient: 'phosphorus',
    });
    expect(rx.zones[0]?.rateKgHa).toBe(45);
    expect(rx.zones[1]?.rateKgHa).toBe(5);
    expect(rx.uniformRateKgHa).toBeCloseTo(25, 9);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyVariableRateToField).not.toBeAny();
expectTypeOf(attachRealismZonesToField).not.toBeAny();
expectTypeOf(buildCloneHalfZonesForField).not.toBeAny();
expectTypeOf(buildGridRefForField).not.toBeAny();
expectTypeOf(buildSingleZoneForField).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buildVariableRatePersistence).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(fieldPrescriptionRatesByZone).not.toBeAny();
expectTypeOf(fieldZonesYieldFactor).not.toBeAny();
expectTypeOf(historyForZone).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(mergeFieldZoneHistoriesToField).not.toBeAny();
expectTypeOf(mergeZonedStoreToFieldHistory).not.toBeAny();
expectTypeOf(persistVariableRateToField).not.toBeAny();
expectTypeOf(prescriptionRatesByZone).not.toBeAny();
expectTypeOf(rotationAcceptance).not.toBeAny();
expectTypeOf(rotationPenaltyForFieldZone).not.toBeAny();
expectTypeOf(rotationPenaltyForZoneHistory).not.toBeAny();
expectTypeOf(variableRatePrescription).not.toBeAny();
expectTypeOf(withFieldAndZoneHistory).not.toBeAny();
expectTypeOf(withZonedHistory).not.toBeAny();
expectTypeOf(zoneHistoryKey).not.toBeAny();
