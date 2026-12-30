/**
 * Seed-1 probe: on the default zoned field F-001, the planted stand lives on
 * field.zones[].cropStand and field.cropStand stays undefined. The scouting
 * treatment and spray-threshold gate read only field.cropStand, so on the
 * default field they are bypassed.
 *
 * Warm-starts the clock at day 100 so the planting window is reached quickly.
 *
 * Run: bun probe-10-zoned-field-bypass.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const run = await createRun({ seed });
const base = run.state;
const session = createSession({
  ...run,
  state: {
    ...base,
    clock: { yearIndex: 0, day: 100, phase: 'morning', ticks: 396 },
  },
});
const call = (name: string, args?: unknown) => invokeTool(session, name, args);
const clock = () => session.run.state.clock;
async function clearReflection() {
  if (session.reflectionPhase) await call('end_day');
}
async function advanceToDay(target: number) {
  let guard = 0;
  while (clock().day < target && guard++ < 30) {
    await clearReflection();
    const rem = target - clock().day;
    if (rem <= 0) break;
    if (rem <= 1) await call('end_phase');
    else await call('end_phase', { wake_in_days: Math.min(30, rem), interrupt: 'none' });
  }
  await clearReflection();
}

const field = base.fields[0]!;
const fieldId = field.id;
const crop = run.catalog.crops.crops.find((c: any) => c.id === 'corn_early')!;
const need = Math.ceil(crop.planting.seed_rates[0]!.quantity * field.acres);
await call('order_input', { product: 'seed-corn_early', quantity: Math.ceil(need / 0.9) });
await advanceToDay(clock().day + 2);
await clearReflection();
const cfg = await call('configure_machine', {
  machineId: 'utility_tractor_75',
  attachmentId: 'planter_8row',
  operation: 'plant',
});
let planted: any = null;
for (let i = 0; i < 10; i++) {
  await clearReflection();
  const p: any = await call('plant_field', {
    field_id: fieldId,
    crop: 'corn_early',
    seed_units: need,
    machine_id: 'utility_tractor_75',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  planted = p;
  if (p.code === 'OK') break;
  if (p.code === 'SMOKE_RESTRICTED' || p.code === 'COLD_SEEDBED_ZERO_YIELD') {
    await advanceToDay(clock().day + 1);
    continue;
  }
  break;
}
for (let i = 0; i < 6; i++) {
  await advanceToDay(clock().day + 1);
  const f: any = session.run.state.fields.find((x: any) => x.id === fieldId);
  if (f?.zones?.some((z: any) => z.cropStand) || f?.cropStand) break;
}
const afterPlant: any = session.run.state.fields.find((x: any) => x.id === fieldId);
const scout: any = await call('scout_field_visit', { fieldId, focus: 'weed' });
const afterScout: any = session.run.state.fields.find((x: any) => x.id === fieldId);
const freeScout: any = await call('scout_field', { fieldId });
const spray: any = await call('spray_field', {
  field_id: fieldId,
  productId: 'herbicide-broadleaf',
  rateLPerAc: 1.2,
  machine_id: 'row_crop_tractor_150',
  attachmentId: 'sprayer_pull_60ft',
  operator: 'W-owner',
});

console.log(
  JSON.stringify(
    {
      seed,
      plantCode: planted?.code ?? null,
      afterPlant: {
        fieldCropStandStage: afterPlant?.cropStand?.stage ?? null,
        zoneStages: (afterPlant?.zones ?? []).map((z: any) => z.cropStand?.stage ?? null),
      },
      scoutFieldVisit: {
        code: scout.code,
        values: scout.data?.record?.observation?.values ?? null,
        fieldScoutingHistory: afterScout?.scoutingHistory ?? null,
      },
      freeScoutField: { code: freeScout.code, data: freeScout.data ?? null },
      sprayWithoutScouting: { code: spray.code, data: spray.data ?? null },
    },
    null,
    2,
  ),
);
