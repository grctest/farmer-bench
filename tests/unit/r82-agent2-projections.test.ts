/** Round-82 agent-2 sweep: accrued outage cost on the power seam. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { powerSeamReadout } from '../../src/_astro/src/game/power-plan.ts';

const base = await createRun({ seed: 'r82-outage-cost' });

function outageState() {
  return {
    ...base.state,
    extendedSystems: {
      ...base.state.extendedSystems,
      power: {
        gridUp: false,
        generatorKw: 20,
        generatorFuelL: 80,
        autoTransfer: true,
        outageDaysRemaining: 3,
        cause: 'storm',
        outageNights: 2,
        outageFuelUsedL: 4.5,
        outageFuelCostCents: 1200,
      },
    },
  };
}

describe('power seam accrued outage cost', () => {
  test('observation publishes nights, fuel burned and cost accrued', () => {
    const observation = buildObservation(outageState() as never, {});
    const power = (
      observation as unknown as {
        infrastructure?: {
          power?: {
            outageNights?: number;
            outageFuelUsedL?: number;
            outageFuelCostCents?: number;
          };
        };
      }
    ).infrastructure?.power;
    expect(power?.outageNights).toBe(2);
    expect(power?.outageFuelUsedL).toBe(4.5);
    expect(power?.outageFuelCostCents).toBe(1200);
  });

  test('powerSeamReadout carries the accrued outage cost fields', () => {
    const readout = powerSeamReadout({
      gridUp: false,
      outageDaysRemaining: 3,
      installedAutomationLoadKw: 0,
      pausedAutomation: [],
      outageNights: 2,
      outageFuelUsedL: 4.5,
      outageFuelCostCents: 1200,
    });
    expect(readout?.outageNights).toBe(2);
    expect(readout?.outageFuelUsedL).toBe(4.5);
    expect(readout?.outageFuelCostCents).toBe(1200);
  });

  test('powerSeamReadout omits the accrued fields when unpublished', () => {
    const readout = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      installedAutomationLoadKw: 0,
      pausedAutomation: [],
    });
    expect(readout?.outageNights).toBeUndefined();
    expect(readout?.outageFuelUsedL).toBeUndefined();
    expect(readout?.outageFuelCostCents).toBeUndefined();
  });
});
