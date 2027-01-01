/**
 * Fixed-seed post-fix probe for the Night mutation gate (seed "1").
 * Re-runs the audit stages against the implemented fixes:
 * - normal-loop cascade reports skippedPhases,
 * - forced night session reports interactive:false and only callable tools,
 * - reads and dry-run previews survive, mutations and aliases are gated,
 * - night hints name end_phase and end_phase escapes to morning.
 */
import {
  createRun,
  stateHash,
} from '../../../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';
import {
  availableTools,
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  findTool,
  toolAcceptsDryRun,
} from '../../../../../src/farmbench/tools/registry.ts';
import { isReadOnlyTool } from '../../../../../src/farmbench/tools/registry-types.ts';

const SEED = '1';

function forceNightAfterEvening(session: ReturnType<typeof createSession>) {
  const clock = session.run.state.clock;
  (session.run as { state: typeof session.run.state }).state = {
    ...session.run.state,
    clock: {
      ...clock,
      phase: 'night' as const,
      ticks: clock.ticks - (clock.ticks % 4) + 3,
    },
  };
  assertStateInvariants(session.run.state);
}

console.log('seed', SEED);
console.log('\n== 1. normal-play cascade ==');
{
  const session = createSession(await createRun({ seed: SEED }));
  console.log('opening:', session.run.state.clock.phase);
  for (let i = 0; i < 3; i++) {
    const res = await invokeTool(session, 'end_phase');
    const d = res.data as Record<string, unknown>;
    console.log(
      `end_phase#${i + 1} code=${res.code} data.phase=${String(d['phase'])} data.day=${String(d['day'])} skippedPhases=${JSON.stringify(d['skippedPhases'] ?? [])} clock=${session.run.state.clock.phase}@${session.run.state.clock.ticks}`,
    );
  }
}

console.log('\n== 2. forced night after evening ==');
const session = createSession(await createRun({ seed: SEED }));
await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
forceNightAfterEvening(session);
console.log(
  'forced clock:',
  session.run.state.clock.phase,
  session.run.state.clock.ticks,
);
const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as Record<string, unknown>;
console.log('observation rounds:', JSON.stringify(obsData['rounds'] ?? null));

const names = availableTools(session);
const advertised = names.map((n) => findTool(n)).filter((t) => t !== undefined);
const nonRead = advertised.filter((t) => !isReadOnlyTool(t));
const nonCallable = nonRead.filter(
  (t) =>
    t!.name !== 'end_phase' &&
    t!.name !== 'end_day' &&
    !toolAcceptsDryRun(t!.name),
);
console.log(
  `availableTools=${names.length} non-read-only=${nonRead.length} non-callable=${nonCallable.length}`,
);
console.log(
  'non-callable sample:',
  nonCallable
    .slice(0, 5)
    .map((t) => t!.name)
    .join(', '),
);

console.log('\n== 3. read survival ==');
for (const name of [
  'get_observation',
  'get_owner_status',
  'get_field_status',
  'get_financial_report',
  'get_market_prices',
  'get_crop_guide',
  'get_advice',
  'get_sensors',
]) {
  const before = stateHash(session.run.state);
  const res = await invokeTool(session, name);
  console.log(
    `${name}: code=${res.code} stateChanged=${before !== stateHash(session.run.state)}`,
  );
}

console.log('\n== 4. dry-run survival ==');
{
  const before = stateHash(session.run.state);
  const preview = await invokeTool(session, 'record_spill', {
    material: 'diesel',
    quantity: 5,
    unit: 'L',
    dry_run: true,
  });
  console.log(
    `record_spill dry_run=true: code=${preview.code} dryRun=${String((preview.data as Record<string, unknown>)['dryRun'])} stateChanged=${before !== stateHash(session.run.state)}`,
  );
}

console.log('\n== 5. mutation block + hints ==');
for (const [name, args] of [
  ['record_spill', { material: 'diesel', quantity: 5, unit: 'L' }],
  ['buy_machine', {}],
  ['end_day', {}],
] as Array<[string, Record<string, unknown>]>) {
  const before = stateHash(session.run.state);
  const res = await invokeTool(session, name, args);
  console.log(
    `${name}: code=${res.code} stateChanged=${before !== stateHash(session.run.state)} data=${JSON.stringify(res.data).slice(0, 160)}`,
  );
}

console.log('\n== 6. aliases + batch ==');
for (const name of ['get_rain_exposure', 'pause_spray']) {
  const res = await invokeTool(session, name, { workOrderId: 'WO-001' });
  console.log(`${name}: code=${res.code}`);
}
{
  const before = stateHash(session.run.state);
  const results = await invokeBatch(session, [
    { name: 'get_observation' },
    {
      name: 'plant_field',
      args: { fieldId: 'F-001', cropId: 'wheat', seedUnits: 100 },
    },
  ]);
  console.log(
    'batch [get_observation, plant_field]:',
    results.map((r) => `${r.code}/${r.status}`).join(' | '),
    'stateChanged=',
    before !== stateHash(session.run.state),
  );
}

console.log('\n== 7. end_phase escape ==');
{
  const res = await invokeTool(session, 'end_phase');
  console.log(
    `end_phase: code=${res.code} data.phase=${String((res.data as Record<string, unknown>)['phase'])} clock=${session.run.state.clock.phase}@${session.run.state.clock.ticks}`,
  );
}
