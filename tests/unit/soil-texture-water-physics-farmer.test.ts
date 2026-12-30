/** Soil-texture water physics: texture-driven infiltration, holding, drainage, evidence and lens. */
import { describe, expect, test } from 'bun:test';
import { evidenceStatusFor } from '../../src/farmbench/catalog/evidence-status.ts';
import { loadParcelCatalog } from '../../src/farmbench/catalog/parcels.ts';
import { etWaterQualityFactor } from '../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  createSoil,
  fieldCapacityMmForTexture,
  soilTrafficabilityReason,
  updateSoilWithFlux,
  wiltingPointMmForTexture,
  withOrganicMatter,
} from '../../src/farmbench/engine/soil.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { COUNTERFACTUAL_LENSES } from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

const base = await createRun({ seed: 'soil-texture-physics' });
const session = createSession(base);

// @lat: [[unit#Unit test suite#soil-texture-water-physics-farmer]]
describe('soil texture water physics', () => {
  test('F1: a 50 mm day runs off clay but not sand at production hours', () => {
    const clay = updateSoilWithFlux(createSoil('clay'), {
      precipMm: 50 / 4,
      et0Mm: 0,
      airTempC: 15,
      hours: 6,
    });
    const sand = updateSoilWithFlux(createSoil('sand'), {
      precipMm: 50 / 4,
      et0Mm: 0,
      airTempC: 15,
      hours: 6,
    });
    expect(clay.waterFlux.runoffMm).toBeGreaterThan(0);
    expect(sand.waterFlux.runoffMm).toBe(0);
    expect(clay.waterFlux.infiltrationMm + clay.waterFlux.runoffMm).toBeCloseTo(
      50 / 4,
      8,
    );
  });

  test('F2: get_soil_report accepts fieldId and field_id at the tool boundary', async () => {
    const camel = await invokeTool(session, 'get_soil_report', {
      fieldId: 'F-001',
    });
    const snake = await invokeTool(session, 'get_soil_report', {
      field_id: 'F-001',
    });
    expect(camel.ok).toBe(true);
    expect(snake.ok).toBe(true);
  });

  test('F3: every texture and derived water property carries evidence', () => {
    const textures = [
      'sand',
      'sandy_loam',
      'loam',
      'silt_loam',
      'clay_loam',
      'clay',
    ] as const;
    for (const texture of textures) {
      const slug = texture.replaceAll('_', '-');
      for (const suffix of [
        'field-capacity-mm',
        'wilting-point-mm',
        'hydraulic-conductivity-mm-hr',
        'infiltration-capacity-mm',
      ]) {
        expect(evidenceStatusFor(`soil-${slug}-${suffix}`)).toBe('provisional');
      }
    }
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'soil-texture-physics',
    });
    const field = observation.fields[0];
    expect(field?.evidenceStatus).toBe('provisional');
    expect(field?.soilEvidence?.fieldCapacityMm).toBe('provisional');
    expect(field?.soilEvidence?.wiltingPointMm).toBe('provisional');
    expect(field?.soilEvidence?.hydraulicConductivityMmPerHour).toBe(
      'provisional',
    );
    expect(field?.soilEvidence?.infiltrationCapacityMmPerHour).toBe(
      'provisional',
    );
  });

  test('F4: the texture counterfactual lens varies the soil texture', () => {
    const spec = COUNTERFACTUAL_LENSES.find(
      (candidate) => candidate.id === 'soil-texture-water-physics-farmer',
    );
    expect(spec).toBeDefined();
    if (spec === undefined) throw new Error('missing texture lens');
    const careful = spec.transform(base.state, 'careful');
    const control = spec.transform(base.state, 'control');
    expect(careful.fields[0]?.soil.texture).toBe('loam');
    expect(control.fields[0]?.soil.texture).toBe('clay');
    expect(careful.fields[0]?.soil.fieldCapacityMm).not.toBe(
      control.fields[0]?.soil.fieldCapacityMm,
    );
    expect(careful.fields[0]?.soil.wiltingPointMm).not.toBe(
      control.fields[0]?.soil.wiltingPointMm,
    );
  });

  test('F5a: all six textures have distinct field capacity and wilting point', () => {
    const textures = [
      'sand',
      'sandy_loam',
      'loam',
      'silt_loam',
      'clay_loam',
      'clay',
    ] as const;
    const pairs = new Set(
      textures.map(
        (texture) =>
          `${fieldCapacityMmForTexture(texture)}/${wiltingPointMmForTexture(texture)}`,
      ),
    );
    expect(pairs.size).toBe(6);
  });

  test('F5b: parcel catalog varies texture independently of soil class', async () => {
    const catalog = await loadParcelCatalog();
    const textures = new Set(
      catalog.parcels.map((parcel) => parcel.soil_texture ?? 'proxy'),
    );
    expect(textures.size).toBeGreaterThan(1);
    const hill = catalog.parcels.find(
      (parcel) => parcel.id === 'hill_quarter_160',
    );
    const irrigated = catalog.parcels.find(
      (parcel) => parcel.id === 'irrigated_120',
    );
    expect(hill?.soil_texture).not.toBe('clay_loam');
    expect(irrigated?.soil_texture).not.toBe('silt_loam');
  });

  test('F6: drainage and ponding differ by texture after equal rain', () => {
    const rain = { precipMm: 15, et0Mm: 0, airTempC: 18, hours: 6 };
    const sand = updateSoilWithFlux(
      { ...createSoil('sand'), waterMm: createSoil('sand').fieldCapacityMm },
      rain,
    );
    const clay = updateSoilWithFlux(
      { ...createSoil('clay'), waterMm: createSoil('clay').fieldCapacityMm },
      rain,
    );
    expect(sand.waterFlux.drainageMm).toBeGreaterThan(
      clay.waterFlux.drainageMm,
    );
    expect(clay.waterFlux.pondedMm).toBeGreaterThan(sand.waterFlux.pondedMm);

    const stepsToTrafficable = (texture: 'sand' | 'clay') => {
      let soil = {
        ...createSoil(texture),
        waterMm: createSoil(texture).fieldCapacityMm,
      };
      let steps = 0;
      while (soilTrafficabilityReason(soil) !== 'trafficable' && steps < 60) {
        soil = updateSoilWithFlux(soil, {
          precipMm: 0,
          et0Mm: 2,
          airTempC: 18,
          hours: 6,
        }).soil;
        steps += 1;
      }
      return steps;
    };
    expect(stepsToTrafficable('clay')).toBeGreaterThan(
      stepsToTrafficable('sand'),
    );
  });

  test('F7: organic matter raises and lowers field capacity', () => {
    const loam = createSoil('loam');
    const enriched = withOrganicMatter(loam, 2);
    const depleted = withOrganicMatter(loam, -2);
    expect(enriched.fieldCapacityMm).toBeGreaterThan(loam.fieldCapacityMm);
    expect(depleted.fieldCapacityMm).toBeLessThan(loam.fieldCapacityMm);
    expect(enriched.waterMm).toBeLessThanOrEqual(enriched.fieldCapacityMm);
  });

  test('F8: the calibrated Ky curve governs mid-range drought', () => {
    const input = {
      cropId: 'corn',
      stage: 'vegetative',
      legacyWaterQuality: 0.5,
      etActualMm: 5,
      etPotentialMm: 10,
    };
    const kyCurve = etWaterQualityFactor({ ...input, legacyBinds: false });
    const legacyBound = etWaterQualityFactor(input);
    expect(kyCurve).toBeCloseTo(0.8, 6);
    expect(legacyBound).toBeCloseTo(0.5, 6);
  });

  test('F9: get_field_status exposes derived water properties and evidence', async () => {
    const result = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    expect(result.ok).toBe(true);
    const row = (result.data as { fields?: readonly Record<string, unknown>[] })
      .fields?.[0] as
      | {
          soilWater?: {
            fieldCapacityMm?: number;
            wiltingPointMm?: number;
            hydraulicConductivityMmPerHour?: number;
            infiltrationCapacityMmPerHour?: number;
            evidence?: Record<string, string>;
          };
        }
      | undefined;
    expect(row?.soilWater?.fieldCapacityMm).toBeGreaterThan(0);
    expect(row?.soilWater?.wiltingPointMm).toBeGreaterThan(0);
    expect(row?.soilWater?.hydraulicConductivityMmPerHour).toBeGreaterThan(0);
    expect(row?.soilWater?.infiltrationCapacityMmPerHour).toBeGreaterThan(0);
    expect(row?.soilWater?.evidence?.fieldCapacityMm).toBe('provisional');
  });
});
