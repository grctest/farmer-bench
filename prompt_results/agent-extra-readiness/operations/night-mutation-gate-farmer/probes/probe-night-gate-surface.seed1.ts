/**
 * Fixed-seed dispatcher probe for the Night mutation gate (seed "1").
 * Walks: orientation -> read survival -> dry-run survival -> mutation block ->
 * alias probe -> batch probe -> phase advance out of night.
 * Every envelope's code, status and state-hash delta is recorded.
 */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';
import {
  availableTools,
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../../../src/farmbench/tools/registry.ts';
import { isReadOnlyTool } from '../../../../../src/farmbench/tools/registry-types.ts';

const SEED = '1';

function clockOf(session: ReturnType<typeof createSession>) {
  const c = session.run.state.clock;
  return `day=${c.day} tick=${c.ticks} phase=${c.phase}`;
}

// --- 1. Orientation: what does the agent see while walking into the night? ---
console.log('seed', SEED);
{
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  console.log('\n== 1. orientation / normal-play cascade ==');
  console.log('opening:', clockOf(session));
  for (let i = 0; i < 3; i++) {
    const res = await invokeTool(session, 'end_phase');
    const obs = await invokeTool(session, 'get_observation');
    const data = obs.data as Record<string, unknown>;
    console.log(
      `end_phase#${i + 1} code=${res.code} -> ${clockOf(session)} obs.phase=${String(data['phase'])} obs.rounds=${JSON.stringify(data['rounds'] ?? null)}`,
    );
  }
}

// --- Night session: canonical night clock for day 1 (tick 3 = night) ---
const run = await createRun({ seed: SEED });
const session = createSession(run);
(session.run as { state: typeof session.run.state }).state = {
  ...session.run.state,
  clock: { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 },
};
assertStateInvariants(session.run.state);
console.log('\nforced canonical night clock:', clockOf(session), '(invariants OK)');

// --- Orientation at night ---
const nightObs = await invokeTool(session, 'get_observation');
const nightObsData = nightObs.data as Record<string, unknown>;
console.log('night get_observation: code=', nightObs.code, 'phase=', String(nightObsData['phase']), 'rounds=', JSON.stringify(nightObsData['rounds'] ?? null));
const toolsAtNight = availableTools(session);
const advertisedNonRead = toolsAtNight.filter((name) => {
  const tool = findTool(name);
  return tool !== undefined && !isReadOnlyTool(tool);
});
console.log('availableTools at night =', toolsAtNight.length, '| advertised non-read-only =', advertisedNonRead.length, '| sample:', advertisedNonRead.slice(0, 8).join(', '));
console.log('end_phase advertised:', toolsAtNight.includes('end_phase'), '| end_day:', toolsAtNight.includes('end_day'), '| advance_one_day:', toolsAtNight.includes('advance_one_day'));
const serializedObs = JSON.stringify(nightObsData);
console.log('observation mentions interactive/night-gate keywords:', /interactive|non-interactive|mutations? (are )?blocked|phase_not_allowed/i.test(serializedObs));
console.log('observation rounds at night:', JSON.stringify(nightObsData['rounds'] ?? null));

// --- 2. Read survival ---
console.log('\n== 2. read survival at night ==');
for (const name of ['get_observation', 'get_owner_status', 'get_field_status', 'get_financial_report', 'get_market_prices', 'get_crop_guide', 'get_advice', 'list_sensors']) {
  const before = stateHash(session.run.state);
  const res = await invokeTool(session, name);
  const after = stateHash(session.run.state);
  console.log(`${name}: code=${res.code} status=${res.status} stateChanged=${before !== after}`);
}

// --- 3. Dry-run survival ---
console.log('\n== 3. dry-run survival at night ==');
const dryRuns: Array<[string, Record<string, unknown>]> = [
  ['plant_field', { fieldId: 'F-001', cropId: 'wheat', dry_run: true }],
  ['apply_manure', { fieldId: 'F-001', dry_run: true }],
  ['buy_machine', { equipmentId: 'utility_tractor_75', dry_run: true }],
  ['get_field_status', { dry_run: true }],
];
for (const [name, args] of dryRuns) {
  const before = stateHash(session.run.state);
  const res = await invokeTool(session, name, args);
  const after = stateHash(session.run.state);
  console.log(`${name} dry_run=${JSON.stringify(args['dry_run'])}: code=${res.code} status=${res.status} stateChanged=${before !== after} data=${JSON.stringify(res.data).slice(0, 200)}`);
}

// --- 4. Mutation block ---
console.log('\n== 4. mutation block at night ==');
const mutations: Array<[string, Record<string, unknown>]> = [
  ['plant_field', { fieldId: 'F-001', cropId: 'wheat', acres: 10 }],
  ['harvest_field', { fieldId: 'F-001' }],
  ['apply_manure', { fieldId: 'F-001', tons: 1 }],
  ['update_memory', { key: 'night-note', value: 'should not land' }],
  ['submit_forecast', { variable: 'temp_max_f', value: 70, day: 2 }],
  ['buy_sensor', { kind: 'soil_moisture' }],
  ['deposit_futures_margin', { amountCents: 100000 }],
  ['open_option', { commodity: 'wheat', strike: 5 }],
  ['file_force_majeure', { reason: 'test' }],
];
for (const [name, args] of mutations) {
  const before = stateHash(session.run.state);
  const res = await invokeTool(session, name, args);
  const after = stateHash(session.run.state);
  const d = res.data as Record<string, unknown>;
  console.log(
    `${name}: code=${res.code} status=${res.status} stateChanged=${before !== after} data.phase=${String(d['phase'] ?? '')} data.reason=${String(d['reason'] ?? '')}`,
  );
}

// --- 4b. Enabling-tool hint at night (M/A/E tools rejected by phase before the night gate) ---
console.log('\n== 4b. enabling-hint probe at night ==');
for (const [name, args] of [['buy_machine', {}], ['advance_one_day', {}]] as Array<[string, Record<string, unknown>]>) {
  const res = await invokeTool(session, name, args);
  console.log(`${name}: code=${res.code} data=${JSON.stringify(res.data)}`);
}

// --- 5. Alias probe ---
console.log('\n== 5. alias probe at night ==');
const aliasProbes: Array<[string, unknown]> = [
  ['get_rain_exposure', {}],
  ['get_field_weather', {}],
  ['get_planting_thermal_advice', {}],
  ['pause_spray', { workOrderId: 'WO-1' }],
  ['request_consultation', {}],
  ['PLANT_FIELD', { fieldId: 'F-001', cropId: 'wheat' }],
  [' plant_field', { fieldId: 'F-001', cropId: 'wheat' }],
  ['plant_field ', { fieldId: 'F-001', cropId: 'wheat' }],
];
for (const [name, args] of aliasProbes) {
  const before = stateHash(session.run.state);
  const res = await invokeTool(session, name, args);
  const after = stateHash(session.run.state);
  console.log(`${JSON.stringify(name)}: code=${res.code} status=${res.status} stateChanged=${before !== after}`);
}

// --- 6. Batch probe ---
console.log('\n== 6. batch probe at night ==');
{
  const before = stateHash(session.run.state);
  const results = await invokeBatch(session, [
    { name: 'get_observation' },
    { name: 'plant_field', args: { fieldId: 'F-001', cropId: 'wheat', acres: 10 } },
  ]);
  console.log('batch [get_observation, plant_field]:', results.map((r) => `${r.code}/${r.status}`).join(' | '), 'stateChanged=', before !== stateHash(session.run.state));
}
{
  const before = stateHash(session.run.state);
  const results = await invokeBatch(session, [
    { name: 'end_phase' },
    { name: 'plant_field', args: { fieldId: 'F-001', cropId: 'wheat', acres: 10 } },
  ]);
  console.log('batch [end_phase, plant_field]:', results.map((r) => `${r.code}/${r.status}`).join(' | '), 'phaseAfter=', session.run.state.clock.phase, 'stateChanged=', before !== stateHash(session.run.state));
}
{
  const before = stateHash(session.run.state);
  const results = await invokeBatch(session, [
    { name: 'plant_field', args: { fieldId: 'F-001', cropId: 'wheat', acres: 10 } },
    { name: 'end_phase' },
  ]);
  console.log('batch [plant_field, end_phase]:', results.map((r) => `${r.code}/${r.status}`).join(' | '), 'phaseAfter=', session.run.state.clock.phase, 'stateChanged=', before !== stateHash(session.run.state));
}

// --- 7. Phase advance out of night (fresh canonical night session) ---
console.log('\n== 7. phase advance out of night ==');
{
  const nightRun = await createRun({ seed: SEED });
  const nightSession = createSession(nightRun);
  (nightSession.run as { state: typeof nightSession.run.state }).state = {
    ...nightSession.run.state,
    clock: { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 },
  };
  const before = stateHash(nightSession.run.state);
  const endDay = await invokeTool(nightSession, 'end_day');
  console.log(`end_day at night: code=${endDay.code} status=${endDay.status} phaseAfter=${nightSession.run.state.clock.phase}`);
  const advance = await invokeTool(nightSession, 'advance_one_day');
  console.log(`advance_one_day at night: code=${advance.code} status=${advance.status} phaseAfter=${nightSession.run.state.clock.phase}`);
  const endPhase = await invokeTool(nightSession, 'end_phase');
  console.log(`end_phase at night: code=${endPhase.code} status=${endPhase.status} -> ${clockOf(nightSession)} stateChanged=${before !== stateHash(nightSession.run.state)}`);
}

console.log('\nfinal state hash', stateHash(session.run.state));
