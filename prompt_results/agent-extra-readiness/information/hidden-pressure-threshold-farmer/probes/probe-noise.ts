/** Fixed-seed --seed 1 probe: caller-controlled noise on scout_wildlife. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { wildlifePressure } from '../../../../src/farmbench/engine/wildlife.ts';

const run = await createRun({ seed: '1' });
const s = createSession(run);
const fid = run.state.fields[0]!.id;
for (let i = 0; i < 96; i += 1) await invokeTool(s, 'advance_one_day', {});
await invokeTool(s, 'plant_field', {
  field_id: fid,
  crop: 'corn',
  seed_units: 200000,
  machine_id: 'utility_tractor_75',
  operatorId: 'W-owner',
});
for (let i = 0; i < 80; i += 1) {
  if (s.run.state.fields.find((f) => f.id === fid)?.cropStand !== undefined) break;
  await invokeTool(s, 'end_phase', {});
}
const field = s.run.state.fields.find((f) => f.id === fid)!;
const a = await invokeTool(s, 'scout_wildlife', { field_id: fid, noiseMultiplier: 2 });
const b = await invokeTool(s, 'scout_wildlife', { field_id: fid, noiseMultiplier: 0.5 });
console.log(
  JSON.stringify(
    {
      hidden: wildlifePressure('1', s.run.state.clock, field),
      noisy2: (a.data as Record<string, unknown>)['values'],
      precise05: (b.data as Record<string, unknown>)['values'],
      codes: [a.code, b.code],
      costCents: [(a.data as Record<string, unknown>)['costCents'], (b.data as Record<string, unknown>)['costCents']],
    },
    null,
    2,
  ),
);
