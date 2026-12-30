/**
 * Registry-wide Night gate sweep (seed "1").
 * Forces a canonical night clock and invokes every provider-visible tool whose
 * declared phase includes night with empty args. Reports:
 *  - non-read-only tools that did NOT return PHASE_NOT_ALLOWED (gate leaks)
 *  - read-only tools that DID return PHASE_NOT_ALLOWED (read survival gaps)
 *  - any call whose state hash changed while the gate rejected it
 */
import { createRun, stateHash } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { providerVisibleTools } from '../../../../../src/farmbench/tools/registry.ts';
import { isReadOnlyTool, isToolAvailableInPhase } from '../../../../../src/farmbench/tools/registry-types.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
(session.run as { state: typeof session.run.state }).state = {
  ...session.run.state,
  clock: { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 },
};

const tools = providerVisibleTools().filter(
  (tool) =>
    isToolAvailableInPhase(tool, 'night') &&
    tool.name !== 'end_phase' &&
    tool.name !== 'end_day',
);
const leaks: string[] = [];
const blockedReads: string[] = [];
const mutatedWhileBlocked: string[] = [];
const readErrors: Record<string, number> = {};

for (const tool of tools) {
  const before = stateHash(session.run.state);
  const res = await invokeTool(session, tool.name, {});
  const after = stateHash(session.run.state);
  const readOnly = isReadOnlyTool(tool);
  const exempt = tool.name === 'end_phase' || tool.name === 'end_day';
  if (!readOnly && !exempt && res.code !== 'PHASE_NOT_ALLOWED') {
    leaks.push(`${tool.name}: code=${res.code} status=${res.status}`);
  }
  if (readOnly && res.code === 'PHASE_NOT_ALLOWED') {
    blockedReads.push(tool.name);
  }
  if (readOnly && before !== after) {
    mutatedWhileBlocked.push(tool.name);
  }
  if (readOnly) {
    readErrors[res.code] = (readErrors[res.code] ?? 0) + 1;
  }
}

console.log('provider-visible tools with night in declared phase:', tools.length);
console.log('non-read-only (gate must reject):', tools.filter((t) => !isReadOnlyTool(t)).length);
console.log('read-only (gate must admit):', tools.filter((t) => isReadOnlyTool(t)).length);
console.log('\nGATE LEAKS (non-read-only admitted):', leaks.length);
for (const line of leaks) console.log('  ', line);
console.log('\nREAD SURVIVAL GAPS (read-only rejected with PHASE_NOT_ALLOWED):', blockedReads.length);
for (const name of blockedReads) console.log('  ', name);
console.log('\nREAD-ONLY CALLS THAT MUTATED STATE:', mutatedWhileBlocked.length);
for (const name of mutatedWhileBlocked) console.log('  ', name);
console.log('\nread-only result-code histogram:', JSON.stringify(readErrors));
