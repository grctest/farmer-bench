/**
 * Fixed-seed probe (seed 1): alias resolution, phase transition for a
 * phase-gated information tool, and the registry-vs-discovery name sets.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-alias-and-phase.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  availableToolsForState,
  findTool,
  INFORMATION_DOMAIN_TOOL_NAMES,
  listTools,
  providerVisibleTools,
  resolveToolName,
  TOOL_NAME_ALIASES,
  toolsForPhase,
} from '../../../../../src/farmbench/tools/registry.ts';
import { canonicalToolCode } from '../../../../../src/farmbench/tools/tool-codes.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const out: Record<string, unknown> = { seed: '1' };
const run = await createRun({ seed: '1' });
const session = createSession(run);

const registryNames = new Set(listTools().map((t) => t.name));
const visibleNames = new Set(providerVisibleTools().map((t) => t.name));
out.sets = {
  registryCount: registryNames.size,
  providerVisibleCount: visibleNames.size,
  aliasCount: Object.keys(TOOL_NAME_ALIASES).length,
  placeholders: listTools().filter((t) => t.placeholder === true).length,
  registryMinusVisible: [...registryNames].filter((n) => !visibleNames.has(n)),
  infoDomainNames: [...INFORMATION_DOMAIN_TOOL_NAMES],
  infoDomainUnregistered: [...INFORMATION_DOMAIN_TOOL_NAMES].filter(
    (n) => !registryNames.has(n),
  ),
  infoDomainNotProviderVisible: [...INFORMATION_DOMAIN_TOOL_NAMES].filter(
    (n) => !visibleNames.has(n),
  ),
};

// Alias dispatch: the alias must resolve to the canonical handler in invokeTool.
const fieldId = session.run.state.fields[0]?.id;
const aliasCall: any = await invokeTool(session, 'get_field_weather', {
  fieldId,
});
out.aliasDispatch = {
  alias: 'get_field_weather',
  canonical: resolveToolName('get_field_weather'),
  foundTool: findTool('get_field_weather')?.name ?? null,
  ok: aliasCall.ok,
  code: aliasCall.code,
  status: aliasCall.status,
  listedInSession: availableTools(session).includes('get_field_weather'),
  nativeSchemaPublished: availableToolsForState(
    session.run.state,
    'morning',
  ).some((t) => t.name === 'get_field_weather'),
};

const consultAlias: any = await invokeTool(session, 'request_consultation', {
  action: 'status',
});
out.consultAlias = {
  canonical: resolveToolName('request_consultation'),
  ok: consultAlias.ok,
  code: consultAlias.code,
  dataKeys: consultAlias.data ? Object.keys(consultAlias.data) : null,
};

// Phase-gated info tool: manage_consultation declares M/A/E.
const consultPhase: Record<string, unknown> = {};
const consultTool = listTools().find((t) => t.name === 'manage_consultation');
for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
  consultPhase[phase] = {
    declared: consultTool?.phase,
    inPhaseIndex: toolsForPhase(phase).some(
      (t) => t.name === 'manage_consultation',
    ),
    inStateList: availableToolsForState(session.run.state, phase).some(
      (t) => t.name === 'manage_consultation',
    ),
  };
}
// A real transition: morning -> afternoon -> evening, then back to morning.
const trans: Array<Record<string, unknown>> = [];
for (let i = 0; i < 3; i++) {
  const before = session.run.state.clock.phase;
  const names = availableTools(session);
  trans.push({
    phase: before,
    listed: names.includes('manage_consultation'),
    callsRightNow: await (async () => {
      const r: any = await invokeTool(session, 'manage_consultation', {
        action: 'status',
      });
      return { ok: r.ok, code: r.code };
    })(),
  });
  await invokeTool(session, 'end_phase', {});
}
out.consultPhaseTransitions = trans;

// canonicalToolCode is a result-code normalizer, not a tool-name resolver.
out.canonicalToolCode = {
  'INSUFFICIENT_FUNDS': canonicalToolCode('INSUFFICIENT_FUNDS'),
  'UNKNOWN_TOOL': canonicalToolCode('UNKNOWN_TOOL'),
  'get_field_weather': canonicalToolCode('get_field_weather'),
};

console.log(JSON.stringify(out, null, 2));
