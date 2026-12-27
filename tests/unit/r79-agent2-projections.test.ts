/** Round-79 agent-2 sweep: critical load list on the power seam. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { AutomationAssetState } from '../../src/farmbench/engine/automation-assets.ts';
import { powerSeamReadout } from '../../src/_astro/src/game/power-plan.ts';

const base = await createRun({ seed: 'r79-power-critical-loads' });

const camera: AutomationAssetState = {
  id: 'AUTO-CAM-1',
  kind: 'security_camera',
  installedYearIndex: 0,
  installedDay: 1,
  conditionPct: 100,
};

function cameraState() {
  return {
    ...base.state,
    extendedSystems: {
      ...base.state.extendedSystems,
      automationAssets: { assets: [camera] },
      power: {
        gridUp: true,
        generatorKw: 20,
        generatorFuelL: 200,
        autoTransfer: true,
        outageDaysRemaining: 0,
      },
    },
  };
}

describe('power seam critical loads', () => {
  test('observation publishes automation loads that draw power', () => {
    const observation = buildObservation(cameraState() as never, {});
    const criticalLoads = (
      observation as unknown as {
        infrastructure?: {
          power?: {
            criticalLoads?: readonly {
              assetId: string;
              kind: string;
              label: string;
              powerKw: number;
              powered?: boolean;
              ruleBound: boolean;
            }[];
          };
        };
      }
    ).infrastructure?.power?.criticalLoads;
    expect(criticalLoads).toBeDefined();
    const cameraLoad = criticalLoads?.find(
      (load) => load.assetId === 'AUTO-CAM-1',
    );
    expect(cameraLoad).toEqual({
      assetId: 'AUTO-CAM-1',
      kind: 'security_camera',
      label: 'Yard security camera',
      powerKw: 0.5,
      powered: true,
      ruleBound: false,
    });
  });

  test('powerSeamReadout parses critical loads and drops malformed rows', () => {
    const readout = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      installedAutomationLoadKw: 6,
      pausedAutomation: [],
      criticalLoads: [
        {
          assetId: 'AUTO-MILK-1',
          kind: 'robotic_milker',
          label: 'Robotic milker',
          powerKw: 6,
          powered: false,
          ruleBound: true,
        },
        { assetId: '', kind: 'security_camera', powerKw: 0.5, ruleBound: false },
        { assetId: 'AUTO-NO-KW', kind: 'security_camera', ruleBound: false },
      ],
    });
    expect(readout?.criticalLoads).toEqual([
      {
        assetId: 'AUTO-MILK-1',
        kind: 'robotic_milker',
        label: 'Robotic milker',
        powerKw: 6,
        powered: false,
        ruleBound: true,
      },
    ]);
  });

  test('powerSeamReadout omits criticalLoads when the seam publishes none', () => {
    const readout = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      installedAutomationLoadKw: 0,
      pausedAutomation: [],
    });
    expect(readout?.criticalLoads).toBeUndefined();
  });
});
