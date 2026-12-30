/**
 * Fixed-seed dispatcher probe (seed 1), stage 1 (orientation): does the public
 * tool surface expose outlet mode, blocked flag, drainage coefficient and
 * trafficability?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
let run = await createRun({ seed });
let session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';
out.fieldId = fieldId;

out.drainageBeforeInstall = (await invokeTool(session, 'get_drainage_status', { fieldId })).data;

const install = await invokeTool(session, 'install_tile', { fieldId });
out.install = { code: install.code, costCents: (install.data as any)?.costCents };

const setControlled = await invokeTool(session, 'manage_water_ops', {
  action: 'outlet',
  fieldId,
  mode: 'controlled',
});
out.setControlled = { code: setControlled.code, data: setControlled.data };

out.drainageStatusControlled = (await invokeTool(session, 'get_drainage_status', { fieldId })).data;
out.drainageRiskControlled = (await invokeTool(session, 'get_drainage_risk', { fieldId })).data;

const fieldStatus = await invokeTool(session, 'get_field_status', { fieldId });
const row = ((fieldStatus.data as any)?.fields ?? [])[0] ?? {};
out.fieldStatusRow = {
  trafficable: row.trafficable,
  trafficabilityReason: row.trafficabilityReason,
  waterFilledPoreSpace: row.waterFilledPoreSpace,
  soilWaterMm: row.soilWaterMm,
  effectiveDrainageMmPerDay: row.effectiveDrainageMmPerDay,
  drainage: row.drainage ?? null,
  drainageRetention: row.drainageRetention ?? null,
};

out.waterOpsStatusControlled = ((await invokeTool(session, 'manage_water_ops', { action: 'status' })).data as any)?.outlets;

const observation = await invokeTool(session, 'get_observation', {});
const obsField = ((observation.data as any)?.fields ?? []).find((f: any) => f.id === fieldId) ?? {};
out.observationDrainage = {
  drainageRetention: obsField.drainageRetention ?? null,
  effectiveDrainageMmPerDay: obsField.effectiveDrainageMmPerDay ?? null,
  tileCapacityMmPerDay: obsField.tileCapacityMmPerDay ?? null,
  trafficable: obsField.trafficable ?? null,
  trafficabilityReason: obsField.trafficabilityReason ?? null,
};

// Block the outlet and re-read: does every surface report the blocked flag?
const block = await invokeTool(session, 'manage_water_ops', { action: 'block', fieldId });
out.block = { code: block.code, data: block.data };
out.drainageStatusBlocked = (await invokeTool(session, 'get_drainage_status', { fieldId })).data;
out.waterOpsStatusBlocked = ((await invokeTool(session, 'manage_water_ops', { action: 'status' })).data as any)?.outlets;
const fsBlocked = await invokeTool(session, 'get_field_status', { fieldId });
out.fieldStatusBlockedDrainage = (((fsBlocked.data as any)?.fields ?? [])[0] ?? {}).drainage ?? null;

// A blocked outlet on a field that never had its outlet mode set is invisible
// to manage_water_ops status (it filters on outletControl !== undefined).
out.orientationCoverage = {
  outletModeInDrainageStatus: out.drainageStatusControlled != null,
  blockedFlagInDrainageStatus: (out.drainageStatusBlocked as any)?.fields?.[0]?.outletBlocked ?? null,
  blockedFlagInWaterOpsStatus: (out.waterOpsStatusBlocked as any)?.[0]?.outletBlocked ?? null,
  coefficientInDrainageStatus: (out.drainageStatusControlled as any)?.fields?.[0]?.effectiveDrainageMmPerDay ?? null,
  retentionInDrainageStatus: (out.drainageStatusControlled as any)?.fields?.[0]?.retentionPct ?? null,
  trafficabilityInFieldStatus: out.fieldStatusRow != null,
  trafficabilityInDrainageStatus: (out.drainageStatusControlled as any)?.fields?.[0]?.trafficable ?? 'absent',
};

console.log(JSON.stringify(out, null, 2));