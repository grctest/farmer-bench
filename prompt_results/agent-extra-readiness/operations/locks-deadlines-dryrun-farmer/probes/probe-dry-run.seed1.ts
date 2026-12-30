/** Seed-1 dispatcher probe: dry-run admission parity, isolation and preview fidelity. */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  findTool,
  listTools,
  toolAcceptsDryRun,
} from '../../../../../src/farmbench/tools/registry.ts';

const baseline = await createRun({ seed: '1' });

// 1. Admission parity between provider schema, public flag and domain gate.
const schemas = exportToolSchemas();
const schemaByName = new Map(schemas.map((schema) => [schema.name, schema]));
let admittedByDomain = 0;
let advertisedCount = 0;
const mismatches: Array<Record<string, unknown>> = [];
for (const tool of listTools()) {
  const schema = schemaByName.get(tool.name);
  const properties =
    schema === undefined
      ? undefined
      : (schema.inputSchema['properties'] as Record<string, unknown> | undefined);
  const advertises = properties !== undefined && Object.hasOwn(properties, 'dry_run');
  const domainAdmits = toolAcceptsDryRun(tool.name);
  if (domainAdmits) admittedByDomain += 1;
  if (advertises) advertisedCount += 1;
  if (domainAdmits !== advertises || tool.acceptsDryRun !== domainAdmits) {
    mismatches.push({
      name: tool.name,
      domain: tool.domain,
      toolAcceptsDryRun: tool.acceptsDryRun,
      domainAdmits,
      schemaAdvertises: advertises,
    });
  }
}

// 2. A successful mutation preview through the dispatcher (hire_worker).
const dryRun = await createRun({ seed: '1' });
const drySession = createSession(dryRun);
const dryBefore = stateHash(drySession.run.state);
const dryResult = await invokeTool(drySession, 'hire_worker', {
  role: 'field',
  name: 'Dry Run Probe',
  dry_run: true,
});
const dryAfter = stateHash(drySession.run.state);

const realRun = await createRun({ seed: '1' });
const realSession = createSession(realRun);
const realBefore = stateHash(realSession.run.state);
const realResult = await invokeTool(realSession, 'hire_worker', {
  role: 'field',
  name: 'Real Hire Probe',
});
const realAfter = stateHash(realSession.run.state);

// 3. Refusals: observe domain and a tool that declares acceptsDryRun in source.
const refuseRun = await createRun({ seed: '1' });
const refuseSession = createSession(refuseRun);
const refusedObs = await invokeTool(refuseSession, 'get_observation', { dry_run: true });
const refusedCoop = await invokeTool(refuseSession, 'deliver_to_coop', { dry_run: true });

// 4. Handler-level dry_run branch competing with the withDryRun wrapper.
const layRun = await createRun({ seed: '1' });
const laySession = createSession(layRun);
const layBefore = stateHash(laySession.run.state);
const machineId = laySession.run.state.machinery.machines[0]?.machineId;
const layDry = await invokeTool(laySession, 'lay_up_machine', {
  machineId,
  dry_run: true,
});
const layAfterDry = stateHash(laySession.run.state);

const layRealRun = await createRun({ seed: '1' });
const layRealSession = createSession(layRealRun);
const layRealBefore = stateHash(layRealSession.run.state);
const layRealCashBefore = layRealSession.run.state.finance.cashCents;
const layReal = await invokeTool(layRealSession, 'lay_up_machine', {
  machineId: layRealSession.run.state.machinery.machines[0]?.machineId,
});
const layRealAfter = stateHash(layRealSession.run.state);

// 5. Dispatcher-owned clock advance preview.
const advRun = await createRun({ seed: '1' });
const advSession = createSession(advRun);
const advDry = await invokeTool(advSession, 'advance_one_day', { dry_run: true });
const advRealRun = await createRun({ seed: '1' });
const advRealSession = createSession(advRealRun);
const advReal = await invokeTool(advRealSession, 'advance_one_day');

const report = {
  seed: baseline.seed,
  admission: {
    toolCount: listTools().length,
    domainAdmittedCount: admittedByDomain,
    schemaAdvertisedCount: advertisedCount,
    mismatches,
  },
  successfulPreview: {
    stateHashBefore: dryBefore,
    stateHashAfterDry: dryAfter,
    liveStateUnchanged: dryBefore === dryAfter,
    dryResult: { ok: dryResult.ok, code: dryResult.code, data: dryResult.data },
    realStateChanged: realBefore !== realAfter,
    realResult: { ok: realResult.ok, code: realResult.code, data: realResult.data },
  },
  refusals: {
    getObservation: { ok: refusedObs.ok, code: refusedObs.code, issues: (refusedObs.data as Record<string, unknown>)['issues'] },
    deliverToCoop: { ok: refusedCoop.ok, code: refusedCoop.code, issues: (refusedCoop.data as Record<string, unknown>)['issues'] },
    deliverToCoopRegistryAcceptsDryRun: findTool('deliver_to_coop')?.acceptsDryRun,
  },
  handlerCompetingDryRun: {
    layUpMachine: {
      dry: { ok: layDry.ok, code: layDry.code, data: layDry.data },
      liveStateUnchanged: layBefore === layAfterDry,
      real: { ok: layReal.ok, code: layReal.code, cashBefore: layRealCashBefore, cashAfter: layRealSession.run.state.finance.cashCents },
      realStateChanged: layRealBefore !== layRealAfter,
    },
    advanceOneDay: {
      dry: { ok: advDry.ok, code: advDry.code, data: advDry.data },
      real: { ok: advReal.ok, code: advReal.code, clockAfter: advRealSession.run.state.clock },
    },
  },
  restUntilFitPresent: findTool('rest_until_fit') !== undefined,
};

console.log(JSON.stringify(report, null, 2));
