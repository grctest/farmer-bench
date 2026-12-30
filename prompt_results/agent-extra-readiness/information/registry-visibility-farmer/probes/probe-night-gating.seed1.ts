/**
 * Fixed-seed probe (seed 1): does a tool listed in discovery ever return a
 * phase-lock rejection? A forced night state (reached by the engine tick, not
 * by an interactive session) is compared across availableToolsForState,
 * availableTools, native schemas and invokeTool.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-night-gating.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { availableToolsForState } from '../../../../../src/farmbench/tools/registry.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  buildDayPrompt,
  providerToolsForSession,
} from '../../../../../src/farmbench/providers/prompt.ts';

const out: Record<string, unknown> = { seed: '1' };
const run = await createRun({ seed: '1' });
const session = createSession(run);
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    clock: { ...session.run.state.clock, phase: 'night' },
  },
};

const stateNames = availableToolsForState(session.run.state, 'night').map(
  (t) => t.name,
);
const sessionNames = availableTools(session);
const nativeNames = providerToolsForSession(session).map((t) => t.name);
const promptLine =
  buildDayPrompt(session, 0)
    .prompt.split('\n')
    .find((line) => line.startsWith('Available tools:')) ?? '';

out.night = {
  listedByState: stateNames.length,
  listedBySession: sessionNames.length,
  nativeSchemas: nativeNames.length,
  scoutListed: stateNames.includes('scout_field_visit'),
  networkListed: stateNames.includes('get_info_network'),
  scoutNative: nativeNames.includes('scout_field_visit'),
  networkNative: nativeNames.includes('get_info_network'),
  promptLineHasScout: promptLine.includes('scout_field_visit'),
  promptLineHasNetwork: promptLine.includes('get_info_network'),
};

const networkCall: any = await invokeTool(session, 'get_info_network', {});
const scoutCall: any = await invokeTool(session, 'scout_field_visit', {
  fieldId: 'F-001',
  focus: 'pest',
});
out.nightCalls = {
  getInfoNetwork: { ok: networkCall.ok, code: networkCall.code },
  scoutFieldVisit: { ok: scoutCall.ok, code: scoutCall.code },
};

console.log(JSON.stringify(out, null, 2));
