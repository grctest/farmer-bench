/**
 * Fixed-seed dispatcher probe (seed 1) for stage 1 (orientation) and stage 2
 * (mode changes) of prompt 57.
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';

const statusBefore = await invokeTool(session, 'manage_greenhouse', {
  action: 'status',
});
out.statusBefore = {
  code: statusBefore.code,
  fields: (statusBefore.data as any)?.fields ?? null,
  alerts: (statusBefore.data as any)?.alerts ?? null,
};

const build = await invokeTool(session, 'build_protected_structure', {
  fieldId,
  structureKind: 'greenhouse',
});
out.build = { code: build.code, data: build.data };
out.cashAfterBuild = session.run.state.finance.cashCents;

const enable = await invokeTool(session, 'manage_greenhouse', {
  action: 'enable',
  fieldId,
});
out.enable = { code: enable.code, data: enable.data };

const statusAfter = await invokeTool(session, 'manage_greenhouse', {
  action: 'status',
});
out.statusAfterEnable = {
  code: statusAfter.code,
  fields: (statusAfter.data as any)?.fields ?? null,
  alerts: (statusAfter.data as any)?.alerts ?? null,
};

// Orientation through the observation surface (fields[].greenhouse).
const observation = await invokeTool(session, 'get_observation', {});
const obsData: any = observation.data ?? {};
const obsField =
  obsData.fields?.find?.((f: any) => f.id === fieldId) ?? obsData.fields?.[0];
out.observationFieldGreenhouse = obsField?.greenhouse ?? null;
const obsAlerts = (obsData.alerts ?? []).filter((a: any) =>
  /greenhouse|protected|humidity|sticky/i.test(
    `${a.id ?? ''} ${a.message ?? ''}`,
  ),
);
out.observationGreenhouseAlerts = obsAlerts.map((a: any) => ({
  id: a.id,
  message: a.message,
  enablingTool: a.enablingTool,
}));

// Structure status shows the flat profile energy, not the mode-scaled rate.
const structureStatus = await invokeTool(
  session,
  'get_protected_structure_status',
  {},
);
out.structureStatus = {
  code: structureStatus.code,
  structures: (structureStatus.data as any)?.structures ?? null,
  profileEnergyCentsPerNight:
    (structureStatus.data as any)?.profiles?.greenhouse
      ?.energyCentsPerNight ?? null,
};

out.orientationKeys = {
  statusFieldKeys:
    statusAfter.data?.fields?.[0] && typeof statusAfter.data.fields[0] === 'object'
      ? Object.keys(statusAfter.data.fields[0])
      : [],
  observationGreenhouseKeys:
    obsField?.greenhouse && typeof obsField.greenhouse === 'object'
      ? Object.keys(obsField.greenhouse)
      : [],
};

console.log(JSON.stringify(out, null, 2));
