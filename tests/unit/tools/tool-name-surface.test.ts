/** One tool-name surface: admission authority, alias dispatch, slice coverage.
 *
 * Purpose: an exported schema name must be provider-visible and dispatchable,
 * `placeholder`/`agentSafe` must gate one authority instead of no-op filters,
 * and information-domain tools must survive the 200-name text-prompt slice.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { buildDayPrompt } from '../../../src/farmbench/providers/session.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  availableToolsForState,
  exportToolSchemas,
  findTool,
  INFORMATION_DOMAIN_TOOL_NAMES,
  isAgentAdmitted,
  listTools,
  PLACEHOLDER_TOOL_NAMES,
  providerVisibleTools,
  resolveToolName,
  TOOL_NAME_ALIASES,
} from '../../../src/farmbench/tools/registry.ts';
import { canonicalToolCode } from '../../../src/farmbench/tools/tool-codes.ts';
import {
  declaredToolAllowlist,
  measureLiveToolBoundary,
  measureToolBoundary,
} from '../../../src/farmbench/validity/capabilities.ts';

const ALIAS_NAMES = Object.keys(TOOL_NAME_ALIASES);
const MAX_PROMPT_TOOL_NAMES = 200;

let cachedSession: ReturnType<typeof createSession> | undefined;

async function baseSession(): Promise<ReturnType<typeof createSession>> {
  if (cachedSession === undefined) {
    const run = await createRun({ seed: 'tool-name-surface' });
    cachedSession = createSession(run);
  }
  return cachedSession;
}

function promptToolNames(prompt: string): readonly string[] {
  const line = prompt
    .split('\n')
    .find((candidate) => candidate.startsWith('Available tools: '));
  if (line === undefined) throw new Error('prompt has no Available tools line');
  return line.replace('Available tools: ', '').replace(/\.$/, '').split(', ');
}

// @lat: [[unit-tools#Tool unit tests#tool registry inventory]]
describe('one tool-name surface', () => {
  test('exported schema names equal the provider-visible allowlist', () => {
    const exported = exportToolSchemas().map((schema) => schema.name);
    const declared = providerVisibleTools().map((tool) => tool.name);
    expect(exported.length).toBe(new Set(exported).size);
    expect(new Set(exported)).toEqual(new Set(declared));
  });

  test('every exported name resolves and passes the admission authority', () => {
    for (const name of exportToolSchemas().map((schema) => schema.name)) {
      const tool = findTool(name);
      expect(tool, name).toBeDefined();
      if (tool !== undefined) expect(isAgentAdmitted(tool), name).toBe(true);
    }
  });

  test('V9 boundary evidence compares the export to the committed allowlist', () => {
    const boundary = measureLiveToolBoundary();
    expect(boundary.declaredTools).toEqual(declaredToolAllowlist());
    expect(boundary.undeclared).toEqual([]);
    expect(boundary.missing).toEqual([]);
    expect(boundary.declaredToolsOnly).toBe(true);
    // A tool exposed outside the committed allowlist must be detected.
    const injected = measureToolBoundary({
      declaredTools: boundary.declaredTools,
      exposedTools: [...boundary.exposedTools, 'shell_exec'],
    });
    expect(injected.declaredToolsOnly).toBe(false);
    expect(injected.undeclared).toEqual(['shell_exec']);
  });

  test('every alias is in the one alias table and dispatches', async () => {
    const session = await baseSession();
    const available = availableTools(session);
    expect(ALIAS_NAMES.length).toBeGreaterThan(0);
    for (const alias of ALIAS_NAMES) {
      const canonical = TOOL_NAME_ALIASES[alias];
      if (canonical === undefined) throw new Error(`missing alias ${alias}`);
      expect(resolveToolName(alias)).toBe(canonical);
      expect(findTool(canonical), canonical).toBeDefined();
      expect(available, alias).toContain(alias);
      const result = await invokeTool(session, alias, {});
      expect(result.code, alias).not.toBe('UNKNOWN_TOOL');
      expect(result.code, alias).not.toBe('PHASE_NOT_ALLOWED');
    }
  });

  test('aliases follow their canonical tool phase and state gates', async () => {
    const session = await baseSession();
    for (const phase of ['morning', 'afternoon', 'evening'] as const) {
      const available = new Set(
        availableToolsForState(session.run.state, phase).map(
          (tool) => tool.name,
        ),
      );
      for (const alias of ALIAS_NAMES) {
        const canonical = resolveToolName(alias);
        expect(available.has(alias), `${alias}@${phase}`).toBe(
          available.has(canonical),
        );
      }
    }
  });

  test('every available tool has an exported schema', async () => {
    const session = await baseSession();
    const exported = new Set(exportToolSchemas().map((schema) => schema.name));
    for (const name of availableTools(session)) {
      expect(exported.has(name), name).toBe(true);
    }
  });

  test('placeholder and agentSafe are enforced by the admission authority', () => {
    const tool = findTool('get_observation');
    if (tool === undefined) throw new Error('missing get_observation');
    expect(isAgentAdmitted(tool)).toBe(true);
    expect(isAgentAdmitted({ ...tool, placeholder: true })).toBe(false);
    expect(isAgentAdmitted({ ...tool, agentSafe: false })).toBe(false);
    expect(isAgentAdmitted({ ...tool, placeholder: false })).toBe(true);
  });

  test('information-domain tools survive the 200-name prompt slice', async () => {
    const session = await baseSession();
    const { prompt } = buildDayPrompt(session, 0);
    const names = promptToolNames(prompt);
    expect(names.length).toBe(MAX_PROMPT_TOOL_NAMES);
    const available = new Set(availableTools(session));
    const required = [...INFORMATION_DOMAIN_TOOL_NAMES].filter((name) =>
      available.has(name),
    );
    expect(required.length).toBeGreaterThan(0);
    for (const name of required) expect(names, name).toContain(name);
  });

  test('competitor status tools survive the 200-name prompt slice', async () => {
    const session = await baseSession();
    const { prompt } = buildDayPrompt(session, 0);
    const names = promptToolNames(prompt);
    expect(names.length).toBe(MAX_PROMPT_TOOL_NAMES);
    for (const name of [
      'get_competitors',
      'get_shared_market',
      'get_elevator_slots',
    ]) {
      expect(names, name).toContain(name);
    }
  });

  test('land disposition survives the 200-name prompt slice', async () => {
    const session = await baseSession();
    const { prompt } = buildDayPrompt(session, 0);
    expect(promptToolNames(prompt)).toContain('sell_land');
  });

  test('unknown event ids still reach the handler UNKNOWN_ID', async () => {
    const session = await baseSession();
    const result = await invokeTool(session, 'attend_event', {
      eventId: 'not_a_published_event',
    });
    // UNKNOWN_ID is a legacy handler code canonicalized to NOT_FOUND at the
    // envelope boundary; rawCode preserves the handler's literal answer.
    expect(result.code).toBe('NOT_FOUND');
    const data = result.data as {
      readonly rawCode?: string;
      readonly available?: readonly string[];
    };
    expect(data.rawCode).toBe('UNKNOWN_ID');
    expect(data.available?.length ?? 0).toBeGreaterThan(0);
  });

  test('information-domain priority names are registered canonical tools', () => {
    const registryNames = new Set(listTools().map((tool) => tool.name));
    for (const name of INFORMATION_DOMAIN_TOOL_NAMES) {
      expect(registryNames.has(name), name).toBe(true);
    }
    expect(INFORMATION_DOMAIN_TOOL_NAMES.has('scout_field')).toBe(true);
    expect(INFORMATION_DOMAIN_TOOL_NAMES.has('request_consultation')).toBe(
      false,
    );
  });

  test('state discovery admits only provider-visible tools', async () => {
    const session = await baseSession();
    const visible = new Set(providerVisibleTools().map((tool) => tool.name));
    for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
      for (const tool of availableToolsForState(session.run.state, phase)) {
        expect(visible.has(tool.name), `${tool.name}@${phase}`).toBe(true);
      }
    }
  });

  test('placeholder tools stay registered but never provider-visible', () => {
    const placeholders = listTools()
      .filter((tool) => tool.placeholder === true)
      .map((tool) => tool.name)
      .sort();
    expect([...PLACEHOLDER_TOOL_NAMES].sort()).toEqual(placeholders);
    const visible = new Set(providerVisibleTools().map((tool) => tool.name));
    for (const name of PLACEHOLDER_TOOL_NAMES) {
      expect(visible.has(name), name).toBe(false);
    }
  });

  test('night discovery hides mutation tools and keeps read-only reads', async () => {
    const run = await createRun({ seed: 'tool-name-surface-night' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(3),
      },
    };
    const stateNames = new Set(
      availableToolsForState(session.run.state, 'night').map(
        (tool) => tool.name,
      ),
    );
    const sessionNames = new Set(availableTools(session));
    expect(stateNames.has('scout_field_visit')).toBe(false);
    expect(stateNames.has('get_info_network')).toBe(true);
    expect(sessionNames.has('scout_field_visit')).toBe(false);
    expect(sessionNames.has('get_info_network')).toBe(true);
    const networkCall = await invokeTool(session, 'get_info_network', {});
    expect(networkCall.ok).toBe(true);
    const scoutCall = await invokeTool(session, 'scout_field_visit', {
      fieldId: 'F-001',
      focus: 'pest',
    });
    expect(scoutCall.code).toBe('PHASE_NOT_ALLOWED');
  });

  test('canonicalToolCode normalizes result codes, not tool-name aliases', () => {
    expect(canonicalToolCode('INSUFFICIENT_FUNDS')).toBe('INSUFFICIENT_CASH');
    expect(canonicalToolCode('get_field_weather')).toBe('get_field_weather');
    expect(resolveToolName('get_field_weather')).toBe('get_field_microclimate');
  });
});
