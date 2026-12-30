/**
 * Fixed-seed dispatcher probe (seed 1), stage 4 (reopening): does
 * trafficability follow the retained water so field work is genuinely delayed?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/probes/probe-reopening.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { isTrafficable } from '../../../../src/farmbench/engine/soil.ts';
import { tileReopensField } from '../../../../src/farmbench/engine/tile-drainage.ts';
import { workWindowGate } from '../../../../src/farmbench/engine/work-windows.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
type Mode = 'free' | 'controlled' | 'blocked';

async function walk(mode: Mode, waterMm: number) {
  const run = await createRun({ seed });
  let session = createSession(run);
  const fieldId = session.run.state.fields[0]?.id ?? '';
  await invokeTool(session, 'install_tile', { fieldId });
  if (mode === 'controlled') {
    await invokeTool(session, 'manage_water_ops', {
      action: 'outlet',
      fieldId,
      mode: 'controlled',
    });
  }
  if (mode === 'blocked') {
    await invokeTool(session, 'manage_water_ops', { action: 'block', fieldId });
  }
  const state = {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      yearIndex: 0,
      day: 100,
      phase: 'morning' as const,
      ticks: 99 * 4,
    },
    fields: session.run.state.fields.map((field) =>
      field.id === fieldId
        ? { ...field, soil: { ...field.soil, waterMm } }
        : field,
    ),
  };
  session = createSession({ ...session.run, state });
  await invokeTool(session, 'end_phase');
  const field = session.run.state.fields[0];
  const soil = field.soil;
  const status = await invokeTool(session, 'get_field_status', { fieldId });
  const row = ((status.data as any)?.fields ?? [])[0] ?? {};
  // Pure gate comparison on the settled state (work window cache neutralised).
  const quietState = {
    ...session.run.state,
    extendedSystems: {
      ...session.run.state.extendedSystems,
      workWindow: undefined,
    },
  };
  const rawGate = workWindowGate(quietState, 'outdoor', isTrafficable(soil));
  const reopenGate = workWindowGate(
    quietState,
    'outdoor',
    (field as any).trafficable === true,
  );
  // The plant gate also re-checks the raw soil reason.
  const plant = await invokeTool(session, 'plant_field', {
    fieldId,
    cropId: 'corn',
    seed_units: 1,
    seedUnits: 1,
  });
  return {
    mode,
    waterMm: Number(soil.waterMm.toFixed(3)),
    trafficable: (field as any).trafficable,
    readoutTrafficable: row.trafficable,
    trafficabilityReason: row.trafficabilityReason,
    rawSoilTrafficable: isTrafficable(soil),
    tileReopensField: tileReopensField(
      soil.waterMm,
      soil.wiltingPointMm,
      soil.fieldCapacityMm,
      soil.temperatureC,
      field.drainage,
    ),
    workWindowWithRawSoil: rawGate.code,
    workWindowWithFieldFlag: reopenGate.code,
    plantCode: plant.code,
    plantData: plant.data,
  };
}

out.saturated199 = [
  await walk('free', 199),
  await walk('controlled', 199),
  await walk('blocked', 199),
];

console.log(JSON.stringify(out, null, 2));