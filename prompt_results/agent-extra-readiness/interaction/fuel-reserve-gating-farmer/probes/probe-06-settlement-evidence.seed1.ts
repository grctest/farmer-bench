/**
 * Fixed-seed (seed=1) probe: a fuel-driven decision/settlement cycle and
 * inspection of the committed seed-1 reference artifact for year-scale fuel.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/probes/probe-06-settlement-evidence.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const TRACTOR = 'row_crop_tractor_150';
const ATTACH = 'field_cultivator_15ft';

const st = structuredClone(base.state);
st.machinery = {
  machines: st.machinery.machines.map((m) =>
    m.machineId === TRACTOR
      ? { ...m, fuelTankL: 25, condition: 100 }
      : m,
  ),
};
const session = createSession({ ...base, state: st });

const start = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 40,
});
const id = (start.data as Record<string, unknown>)['id'] as string;
const activate1 = await invokeTool(session, 'activate_work_order', {
  id,
  machineId: TRACTOR,
  attachmentId: ATTACH,
  operatorId: 'W-owner',
});
const cashBefore = session.run.state.finance.cashCents;
await invokeTool(session, 'end_phase', {});
const obsAfterDry = await invokeTool(session, 'get_observation', {});
const v6Dry = ((obsAfterDry.data as Record<string, unknown>)['v6'] ?? {}) as Record<string, unknown>;
const fuelDry = (v6Dry['fuel'] ?? {}) as Record<string, unknown>;
const noticesDry = ((obsAfterDry.data as Record<string, unknown>)['notices'] ?? []) as Record<string, unknown>[];
const machineryAfterDry = await invokeTool(session, 'get_machinery_status', {});

const refuel = await invokeTool(session, 'refuel', {
  machineId: TRACTOR,
  litres: 100,
  source: 'yard',
});
const activate2 = await invokeTool(session, 'activate_work_order', {
  id,
  machineId: TRACTOR,
  attachmentId: ATTACH,
  operatorId: 'W-owner',
});
const cashAfter = session.run.state.finance.cashCents;

// Year-scale reference artifact inspection
const refPath = 'docs/reference/scripted-year-baseline.json';
const reference = JSON.parse(readFileSync(refPath, 'utf8')) as Record<string, unknown>;
const attempts = (reference['attempts'] ?? []) as Record<string, unknown>[];
const fuelMentions = JSON.stringify(reference).match(/fuel/gi)?.length ?? 0;

console.log(
  JSON.stringify(
    {
      seed,
      cycle: {
        activateFirstCode: activate1.code,
        endPhase: 'OK',
        lowReserveCountAfterDry: fuelDry['lowReserveCount'],
        machineryFuelAfterDry: fuelDry['machines'],
        fuelNoticesAfterDry: noticesDry
          .filter((a) => /FUEL/.test(String(a['code'] ?? '')))
          .map((a) => ({ code: a['code'], enablingTool: a['enablingTool'] })),
        machineryStatusFuelRowAfterDry: (
          ((machineryAfterDry.data as Record<string, unknown>)['machines'] ??
            []) as Record<string, unknown>[]
        )
          .filter((m) => m['machineId'] === TRACTOR)
          .map((m) => ({
            fuelTankL: m['fuelTankL'],
            usableFuelL: m['usableFuelL'],
            lowFuelReserve: m['lowFuelReserve'],
          })),
        refuelCode: refuel.code,
        refuelData: refuel.data,
        activateAfterRefuelCode: activate2.code,
        cashDeltaAcrossBurnAndRefuel: cashAfter - cashBefore,
      },
      referenceArtifact: {
        path: refPath,
        kinds: reference['kind'],
        attemptCount: attempts.length,
        attemptKeys: attempts[0] === undefined ? [] : Object.keys(attempts[0]),
        fuelMentions,
      },
    },
    null,
    2,
  ),
);
