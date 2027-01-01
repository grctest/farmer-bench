/**
 * Power seam projection: the infrastructure desk must carry the generator's
 * rated capacity and the transfer-switch state the engine already stores, so
 * the power card never infers either from machine records.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#power-seam-view]]
const catalog = await loadCatalogBundle();

function withPower(base: FarmState): FarmState {
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      power: {
        gridUp: false,
        generatorKw: 24,
        generatorFuelL: 80,
        autoTransfer: true,
        outageDaysRemaining: 3,
        cause: 'storm',
      },
    },
  };
}

describe('power seam view', () => {
  test('publishes generator capacity and transfer-switch state', () => {
    const power = buildObservation(withPower(buildStartingState(catalog)))
      .infrastructure?.power;
    expect(power).toBeDefined();
    expect(power?.gridUp).toBe(false);
    expect(power?.cause).toBe('storm');
    expect(power?.outageDaysRemaining).toBe(3);
    // The outage cap and the re-report rule ride with the seam so the panel
    // can state them without hardcoding the engine bound.
    expect(power?.maxOutageDays).toBe(30);
    expect(power?.reportAgainExtends).toBe(false);
    expect(power?.generatorFuelL).toBe(80);
  });

  test('publishes the export tariff and zero meter before a power seam exists', () => {
    const power = buildObservation(buildStartingState(catalog)).infrastructure
      ?.power;
    expect(power).toBeDefined();
    expect(power?.gridUp).toBe(true);
    expect(power?.seamPresent).toBe(false);
    expect(power?.exportMeterKwh).toBe(0);
    expect(power?.exportTariffCentsPerKwh).toBe(8);
    expect(power?.exportCreditCents).toBe(0);
    expect(power?.exportGridDown).toBe(false);
  });
});
