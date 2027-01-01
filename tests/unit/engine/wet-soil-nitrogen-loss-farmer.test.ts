/** Regressions for the wet-soil nitrogen loss readiness audit (N04-01..15). */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyNutrients,
  createSoil,
  DENITRIFICATION_ONSET_WFPS,
  nitrateLeachingKgHa,
  updateSoilWithFlux,
} from '../../../src/farmbench/engine/soil.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { fallNitrogenOrderCheck } from '../../../src/farmbench/tools/work-order-planning.ts';

describe('wet-soil nitrogen loss', () => {
  test('drainage response saturates above the old 15% cap', () => {
    const small = nitrateLeachingKgHa({
      nitrateNitrogenKgHa: 100,
      drainageMm: 1,
      drainageBasisMm: 50,
    });
    const large = nitrateLeachingKgHa({
      nitrateNitrogenKgHa: 100,
      drainageMm: 500,
      drainageBasisMm: 50,
    });
    expect(small).toBeGreaterThan(0);
    expect(large).toBeGreaterThan(15);
    expect(large).toBeLessThan(100);
  });

  test('denitrification gate is reachable at field capacity', () => {
    const soil = { ...createSoil('loam'), waterMm: 195 };
    const result = updateSoilWithFlux(soil, {
      precipMm: 24,
      et0Mm: 0.5,
      airTempC: 20,
      hours: 6,
      pondedWaterMm: 2,
    });
    expect(result.waterFlux.preDrainWaterFilledPoreSpace).toBeGreaterThan(
      DENITRIFICATION_ONSET_WFPS,
    );
    expect(result.nitrogenProcessFlux.denitrificationKgHa).toBeGreaterThan(0);
    expect(result.nitrogenProcessFlux.leachingKgHa).toBeGreaterThan(0);
  });

  test('applyNutrients conserves the N budget', () => {
    const soil = createSoil('loam');
    const after = applyNutrients(soil, { nitrogenKgHa: 25 });
    expect(after.nitrogenKgHa - soil.nitrogenKgHa).toBeCloseTo(25, 6);
    expect(after.nitrateNitrogenKgHa - soil.nitrateNitrogenKgHa).toBeCloseTo(
      25,
      6,
    );
  });

  test('spring applications run wet-spring retention from observed rain', () => {
    const spring = fallNitrogenOrderCheck({
      productId: 'fertilizer-n',
      rateLbPerAcre: 100,
      applicationDay: 120,
      soilTempC: 15,
      observedSpringPrecipMm: 250,
    });
    expect(spring).not.toBeNull();
    expect(spring?.retentionFactor).toBeLessThan(1);
    expect(
      spring?.warnings.some((warning) => warning.startsWith('wet_spring_loss')),
    ).toBe(true);
    const dry = fallNitrogenOrderCheck({
      productId: 'fertilizer-n',
      rateLbPerAcre: 100,
      applicationDay: 120,
      soilTempC: 15,
      observedSpringPrecipMm: 0,
    });
    expect(spring!.retentionFactor).toBeLessThan(dry!.retentionFactor);
  });

  test('field status and nitrogen balance expose mineral N and settled flux', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession({ ...run });
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    expect(status.code).toBe('OK');
    const field = (
      status.data as { fields: { soil: Record<string, unknown> }[] }
    ).fields[0];
    expect(field).toBeDefined();
    expect(typeof field?.soil.nitrateNitrogenKgHa).toBe('number');
    expect(typeof field?.soil.ammoniumNitrogenKgHa).toBe('number');
    expect(typeof field?.soil.saturationBand).toBe('string');
    const balance = await invokeTool(session, 'get_nitrogen_balance', {
      fieldId: 'F-001',
    });
    expect(balance.code).toBe('OK');
    const data = balance.data as Record<string, unknown>;
    expect(data.anaerobicOnsetWfps).toBe(DENITRIFICATION_ONSET_WFPS);
    expect(data.nitrogenAccount).toBeDefined();
  });
});
