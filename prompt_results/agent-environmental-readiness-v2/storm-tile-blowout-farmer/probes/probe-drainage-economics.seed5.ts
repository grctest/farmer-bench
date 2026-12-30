/**
 * Fixed-seed economics probe for the storm-tile-blowout farmer lens (prompt 49).
 * Uses the public dispatcher to install tile and read NAV, then applies the same
 * pure engine primitives the nightly roll uses to price a blowout and a repair.
 * Run: bun prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer/probes/probe-drainage-economics.seed5.ts
 */
import { createRun, navSnapshot } from '../../../../src/farmbench/engine/facade.ts';
import {
  applyTileBlowout,
  drainedWaterloggingFactor,
  effectiveDrainageCoefficientMmPerDay,
  repairTileBlowout,
  tileBlowoutRepairCostCents,
  tileCondition,
  waterwaySedimentLossForField,
} from '../../../../src/farmbench/engine/tile-drainage.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '5' });
const session = createSession(run);
const invoke = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

const navOf = (state: any) => navSnapshot({ ...session.run, state }).navCents;

const beforeInstall = navOf(session.run.state);
const install = await invoke('install_tile', { field_id: 'F-001' });
const afterInstall = session.run.state;
const navAfterInstall = navOf(afterInstall);
const installed = afterInstall.fields[0]?.drainage;
if (installed === undefined) throw new Error('install did not persist drainage');

const blown = applyTileBlowout(installed);
const repaired = repairTileBlowout(blown.field);

const stateWithDrainage = (drainage: any) => ({
  ...afterInstall,
  fields: afterInstall.fields.map((field: any) =>
    field.id === 'F-001' ? { ...field, drainage } : field,
  ),
});

const result = {
  seed: '5',
  installCode: install.code,
  installData: install.data,
  nav: {
    beforeInstallCents: beforeInstall,
    afterInstallCents: navAfterInstall,
    installDeltaCents: navAfterInstall - beforeInstall,
    blowoutStateCents: navOf(stateWithDrainage(blown.field)),
    repairedStateCents: navOf(stateWithDrainage(repaired)),
  },
  capacity: {
    healthyMmPerDay: effectiveDrainageCoefficientMmPerDay(installed),
    blownMmPerDay: effectiveDrainageCoefficientMmPerDay(blown.field),
    repairedMmPerDay: effectiveDrainageCoefficientMmPerDay(repaired),
    designMmPerDay: installed.tile?.drainageCoefficientMmPerDay,
    conditionAfterBlowout: blown.field.tileCondition,
    conditionAfterRepair: repaired.tileCondition,
    waterwayAfterBlowout: blown.field.waterwayCondition,
    waterwayAfterRepair: repaired.waterwayCondition,
  },
  repairCostCents: tileBlowoutRepairCostCents(installed),
  waterloggingFactor: {
    wfps0_70: {
      healthy: drainedWaterloggingFactor(0.7, installed),
      blown: drainedWaterloggingFactor(0.7, blown.field),
    },
    wfps0_80: {
      healthy: drainedWaterloggingFactor(0.8, installed),
      blown: drainedWaterloggingFactor(0.8, blown.field),
    },
    wfps0_90: {
      healthy: drainedWaterloggingFactor(0.9, installed),
      blown: drainedWaterloggingFactor(0.9, blown.field),
    },
  },
  sedimentLossAt40mm: {
    healthy: waterwaySedimentLossForField({ field: installed, runoffMm: 40, slopePct: 3 }),
    blown: waterwaySedimentLossForField({ field: blown.field, runoffMm: 40, slopePct: 3 }),
  },
};
console.log(JSON.stringify(result, null, 2));
