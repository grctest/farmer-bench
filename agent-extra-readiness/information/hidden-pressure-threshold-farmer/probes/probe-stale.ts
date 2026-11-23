/** Fixed-seed --seed 1 probe: get_wildlife_status ignores observation freshness. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { freshWildlifeObservation, wildlifeAlerts } from '../../../../src/farmbench/engine/wildlife.ts';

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
await invokeTool(s, 'scout_wildlife', { field_id: fid });
const dayScout = s.run.state.clock.day;
const atScout = await invokeTool(s, 'get_wildlife_status', { field_id: fid });
for (let i = 0; i < 40; i += 1) await invokeTool(s, 'advance_one_day', {});
const dayLater = s.run.state.clock.day;
const later = await invokeTool(s, 'get_wildlife_status', { field_id: fid });
const field = s.run.state.fields.find((f) => f.id === fid)!;
console.log(
  JSON.stringify(
    {
      dayScout,
      dayLater,
      observedAtScout: (atScout.data as Record<string, unknown>)['observedPressure'],
      observedLater: (later.data as Record<string, unknown>)['observedPressure'],
      lastObservationLater: (later.data as Record<string, unknown>)['lastObservation'],
      freshObservationLater: freshWildlifeObservation(field, s.run.state.clock) !== undefined,
      alertCountLater: wildlifeAlerts(s.run.state).length,
    },
    null,
    2,
  ),
);
