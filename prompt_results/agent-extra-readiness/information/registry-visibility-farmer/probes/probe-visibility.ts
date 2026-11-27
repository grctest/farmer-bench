/** Fixed-seed --seed 1 probe: registry-visibility lens for the two info tools. */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  availableTools,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  TOOL_REGISTRY,
  findTool,
  availableToolsForState,
  providerVisibleTools,
} from '../../../../src/farmbench/tools/registry.ts';
import {
  buildDayPrompt,
  providerToolsForSession,
} from '../../../../src/farmbench/providers/prompt.ts';
import { canonicalToolCode } from '../../../../src/farmbench/tools/tool-codes.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';

const PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;
const TOOLS = ['get_info_network', 'scout_field_visit'] as const;

async function runAtPhase(target: string): Promise<FarmRun> {
  let run = await createRun({ seed: '1' });
  for (let i = 0; i < 8 && run.state.clock.phase !== target; i++) {
    run = endPhase(run);
  }
  return run;
}

function has(list: readonly string[], name: string): boolean {
  return list.includes(name);
}

const phaseResults: Record<string, unknown> = {};
for (const phase of PHASES) {
  const run = await runAtPhase(phase);
  const session = createSession(run);
  const state = session.run.state;
  const fieldId = state.fields[0]?.id ?? '';

  const registryDecl = TOOLS.map((name) => {
    const t = findTool(name);
    return {
      name,
      declared: t !== undefined,
      phase: t?.phase,
      placeholder: t?.placeholder ?? null,
      availablePredicate: typeof t?.available === 'function',
      prerequisite: t?.prerequisite ?? null,
    };
  });

  const availableState = availableToolsForState(state, phase).map((t) => t.name);
  const availableSession = availableTools(session);
  const providerVisible = providerVisibleTools().map((t) => t.name);
  const nativeSchemas = providerToolsForSession(session).map((t) => t.name);

  const { prompt } = buildDayPrompt(session, 1);
  const line = prompt.split('\n').find((l) => l.startsWith('Available tools:')) ?? '';
  const listedNames = line
    .replace(/^Available tools: /, '')
    .replace(/\.$/, '')
    .split(', ')
    .filter(Boolean);

  const invocations: Record<string, unknown> = {};
  for (const name of TOOLS) {
    let args: Record<string, unknown> = {};
    if (name === 'scout_field_visit') {
      args = { fieldId, focus: 'pest' };
    }
    const res = await invokeTool(session, name, args);
    invocations[name] = {
      ok: res.ok,
      dataKeys: Object.keys(res.data as Record<string, unknown>),
      code: (res.data as Record<string, unknown>)['code'] ?? null,
      reason: (res.data as Record<string, unknown>)['reason'] ?? null,
      lockedUntilPhase:
        (res.data as Record<string, unknown>)['lockedUntilPhase'] ?? null,
    };
  }

  phaseResults[phase] = {
    clockPhase: state.clock.phase,
    registryDecl,
    counts: {
      registry: TOOL_REGISTRY.length,
      availableState: availableState.length,
      availableSession: availableSession.length,
      providerVisible: providerVisible.length,
      nativeSchemas: nativeSchemas.length,
      listedText: listedNames.length,
    },
    visibility: Object.fromEntries(
      TOOLS.map((name) => [
        name,
        {
          availableState: has(availableState, name),
          availableSession: has(availableSession, name),
          providerVisible: has(providerVisible, name),
          nativeSchema: has(nativeSchemas, name),
          inTextLine: has(listedNames, name),
        },
      ]),
    ),
    invocations,
  };
}

const canonicalProbe = {
  'UNKNOWN_TOOL': canonicalToolCode('UNKNOWN_TOOL'),
  'NOT_FOUND': canonicalToolCode('NOT_FOUND'),
  'INSUFFICIENT_FUNDS': canonicalToolCode('INSUFFICIENT_FUNDS'),
  'canonicalToolCodeIsResultCodeNormalizer':
    canonicalToolCode('UNKNOWN_TOOL') === 'NOT_FOUND',
};

console.log(
  JSON.stringify(
    {
      seed: '1',
      phases: phaseResults,
      canonicalProbe,
    },
    null,
    2,
  ),
);
