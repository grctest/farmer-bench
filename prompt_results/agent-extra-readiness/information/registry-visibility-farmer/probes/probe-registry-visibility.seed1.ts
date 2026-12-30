/**
 * Fixed-seed probe (seed 1): registry declaration -> state gating -> provider
 * view -> discovery -> invocation -> alias -> phase transition -> evidence for
 * the two information tools `get_info_network` and `scout_field_visit`.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-registry-visibility.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  availableToolsForState,
  exportToolSchemas,
  findTool,
  listTools,
  providerVisibleTools,
  TOOL_NAME_ALIASES,
  TOOL_REGISTRY,
  toolsForPhase,
} from '../../../../../src/farmbench/tools/registry.ts';
import { canonicalToolCode } from '../../../../../src/farmbench/tools/tool-codes.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';
import { providerToolsForSession } from '../../../../../src/farmbench/providers/prompt.ts';

const seed = '1';
const tools = ['get_info_network', 'scout_field_visit'] as const;
const phases = ['morning', 'afternoon', 'evening'] as const;

const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);

const registryNames = new Set(listTools().map((t) => t.name));
const visibleNames = new Set(providerVisibleTools().map((t) => t.name));
const schemaNames = new Set(exportToolSchemas().map((s) => s.name));

out.registry = {
  inRegistry: Object.fromEntries(tools.map((t) => [t, registryNames.has(t)])),
  inProviderVisible: Object.fromEntries(
    tools.map((t) => [t, visibleNames.has(t)]),
  ),
  inExportedSchemas: Object.fromEntries(
    tools.map((t) => [t, schemaNames.has(t)]),
  ),
  phasesDeclared: Object.fromEntries(
    tools.map((t) => [t, TOOL_REGISTRY.find((x) => x.name === t)?.phase]),
  ),
  duplicateDeclarations: tools.map(
    (t) => TOOL_REGISTRY.filter((x) => x.name === t).length,
  ),
  placeholder: Object.fromEntries(
    tools.map((t) => [t, TOOL_REGISTRY.find((x) => x.name === t)?.placeholder ?? false]),
  ),
};

const perPhase: Record<string, unknown> = {};
for (const phase of phases) {
  const state = session.run.state;
  const phaseNames = new Set(toolsForPhase(phase).map((t) => t.name));
  const gatedNames = new Set(availableToolsForState(state, phase).map((t) => t.name));
  const sessionNames = new Set(availableTools(session));
  const nativeNames = new Set(providerToolsForSession(session).map((t) => t.name));
  const prompt = buildDayPrompt(session, 0).prompt;
  const line = prompt.split('\n').find((l) => l.startsWith('Available tools:')) ?? '';
  const listedInLine = new Set(
    line
      .replace(/^Available tools:\s*/, '')
      .replace(/\.\s*$/, '')
      .replace(/\s*\(\+\d+ more.*\)$/, '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  perPhase[phase] = {
    clockPhase: session.run.state.clock.phase,
    registryPhaseListed: Object.fromEntries(tools.map((t) => [t, phaseNames.has(t)])),
    availableToolsForState: Object.fromEntries(tools.map((t) => [t, gatedNames.has(t)])),
    sessionAvailableTools: Object.fromEntries(tools.map((t) => [t, sessionNames.has(t)])),
    nativeSchemas: Object.fromEntries(tools.map((t) => [t, nativeNames.has(t)])),
    promptLineListed: Object.fromEntries(tools.map((t) => [t, listedInLine.has(t)])),
    promptLineTotal: listedInLine.size,
    sessionToolCount: sessionNames.size,
    availableSetEqualsSession:
      [...gatedNames].sort().join(',') ===
      [...sessionNames].sort().join(','),
  };
  // leave the phase so the next iteration observes the real clock
  if (phase !== 'evening') {
    const ended: any = await invokeTool(session, 'end_phase', {});
    perPhase[`${phase}->next`] = {
      code: ended.code,
      nextClockPhase: session.run.state.clock.phase,
    };
  }
}
out.phases = perPhase;

// Invocation in the current (evening) phase.
const networkBefore: any = await invokeTool(session, 'get_info_network', {});
const cashBefore = session.run.state.finance.cashCents;
const fieldId = session.run.state.fields[0]?.id;
const scout: any = await invokeTool(session, 'scout_field_visit', {
  fieldId,
  focus: 'pest',
});
const cashAfter = session.run.state.finance.cashCents;
const networkAfter: any = await invokeTool(session, 'get_info_network', {});

out.invocation = {
  getInfoNetwork: {
    ok: networkBefore.ok,
    code: networkBefore.code,
    status: networkBefore.status,
    stateChanged:
      networkBefore.stateHashBefore !== undefined
        ? networkBefore.stateHashBefore !== networkBefore.stateHash
        : null,
    dataKeys: networkBefore.data ? Object.keys(networkBefore.data) : null,
    scoutingEntries: networkBefore.data?.scouting?.length ?? null,
  },
  scoutFieldVisit: {
    ok: scout.ok,
    code: scout.code,
    status: scout.status,
    fieldId,
    cashBefore,
    cashAfter,
    cashDelta: cashAfter - cashBefore,
    scoutDataKeys: scout.data ? Object.keys(scout.data) : null,
    treatment: scout.data?.treatment ?? null,
    stateHashChanged: scout.stateHash !== networkBefore.stateHash,
  },
  networkAfterScout: {
    code: networkAfter.code,
    scoutingEntries: networkAfter.data?.scouting?.length ?? null,
    scouting: networkAfter.data?.scouting ?? null,
  },
  allListedToolsOkEnvelopeField:
    Array.isArray(scout.availableTools) &&
    scout.availableTools.includes('get_info_network') &&
    scout.availableTools.includes('scout_field_visit'),
};

// Reflection gating: mutating scout must disappear; read-only network stays.
const preReflection = { ...session };
session.reflectionPhase = true;
const reflectionTools = new Set(availableTools(session));
const reflectionNative = new Set(providerToolsForSession(session).map((t) => t.name));
const reflectionLine = buildDayPrompt(session, 0)
  .prompt.split('\n')
  .find((l) => l.startsWith('Available tools:')) ?? '';
out.reflection = {
  sessionAvailable: Object.fromEntries(tools.map((t) => [t, reflectionTools.has(t)])),
  nativeSchemas: Object.fromEntries(tools.map((t) => [t, reflectionNative.has(t)])),
  promptLineHasNetwork: reflectionLine.includes('get_info_network'),
  promptLineHasScout: reflectionLine.includes('scout_field_visit'),
};

// Alias path: tool-name aliases resolved by resolveToolName/findTool, while
// canonicalToolCode is a result-code normalizer.
const aliases: Record<string, string> = {};
for (const [alias, canonical] of Object.entries(TOOL_NAME_ALIASES)) {
  if (findTool(alias) !== undefined && findTool(canonical) !== undefined) {
    aliases[alias] = findTool(alias)!.name;
  }
}
const aliasState = availableToolsForState(preReflection.run.state, 'evening');
const aliasPublished: string[] = [];
for (const [alias, canonical] of Object.entries(TOOL_NAME_ALIASES)) {
  const aliasTool = aliasState.find((t) => t.name === alias);
  if (aliasTool !== undefined) {
    aliasPublished.push(`${alias}->${canonical}`);
  }
}
out.aliases = {
  aliasCount: Object.keys(TOOL_NAME_ALIASES).length,
  resolvableAliases: Object.keys(aliases).length,
  sample: Object.entries(TOOL_NAME_ALIASES).slice(0, 6),
  aliasesPublishedInEveningDiscovery: aliasPublished.slice(0, 10),
  canonicalToolCodeSurface: {
    input: 'INSUFFICIENT_FUNDS',
    output: canonicalToolCode('INSUFFICIENT_FUNDS'),
  },
};

// Additional evidence: the evening discovery list includes full native schema
// for the two info tools.
out.eveningNative = {
  getInfoNetworkSchema: providerToolsForSession(preReflection).some((t) => t.name === 'get_info_network'),
  scoutFieldVisitSchema: providerToolsForSession(preReflection).some((t) => t.name === 'scout_field_visit'),
};

console.log(JSON.stringify(out, null, 2));
