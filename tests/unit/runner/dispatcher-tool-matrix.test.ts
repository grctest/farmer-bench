/** Per-tool dispatch matrix: happy, queued, and rejected outcomes. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { activeDomains } from '../../../src/farmbench/engine/active-domains.ts';
import { PHASE_WINDOWS } from '../../../src/farmbench/engine/clock.ts';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { ENV_TOOL_NAME_ALIASES } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  isToolAvailableInPhase,
  listTools,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';

/** Every registered tool resolves to a well-formed envelope without throwing. */
// @lat: [[unit-runner#Runner unit tests#dispatcher tool matrix]]
describe('dispatcher tool matrix', () => {
  test('every tool returns a shaped happy or rejected envelope', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix' });
    const outcomes: {
      readonly name: string;
      readonly ok: boolean;
      readonly code: string;
    }[] = [];
    for (const tool of listTools()) {
      const session = createSession(run);
      const result = await invokeTool(session, tool.name, {});
      expect(typeof result.ok).toBe('boolean');
      expect(typeof result.code).toBe('string');
      expect(result.code.length).toBeGreaterThan(0);
      expect(typeof result.stateHash).toBe('string');
      expect(typeof result.navCents).toBe('number');
      expect(Array.isArray(result.availableTools)).toBe(true);
      if (result.ok) expect(result.code).toBe('OK');
      else expect(result.code).not.toBe('OK');
      outcomes.push({ name: tool.name, ok: result.ok, code: result.code });
    }
    expect(outcomes.length).toBe(listTools().length);
    const happy = outcomes.filter((outcome) => outcome.ok);
    const rejected = outcomes.filter((outcome) => !outcome.ok);
    expect(happy.length).toBeGreaterThan(0);
    expect(rejected.length).toBeGreaterThan(0);
    expect(
      outcomes.find((outcome) => outcome.name === 'get_observation'),
    ).toMatchObject({ ok: true, code: 'OK' });
  });

  test('alias-only tool names dispatch through their canonical handlers', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix-aliases' });
    const session = createSession(run);
    for (const name of Object.keys(ENV_TOOL_NAME_ALIASES)) {
      const result = await invokeTool(session, name, {});
      expect(typeof result.ok, name).toBe('boolean');
      expect(result.code.length, name).toBeGreaterThan(0);
      expect(result.code, name).not.toBe('UNKNOWN_TOOL');
    }
  });

  test('dry_run previews leave farm state untouched', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix-dry' });
    const dryRunTools = listTools().filter((tool) =>
      toolAcceptsDryRun(tool.name),
    );
    expect(dryRunTools.length).toBeGreaterThan(0);
    // One walking session: tools are covered as their phases become
    // available; budget exhaustion auto-advances the phase (M10-05 surface).
    const session = createSession(run);
    await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2_000,
    });
    const pending = new Set(dryRunTools.map((tool) => tool.name));
    const everAvailable = new Set<string>();
    for (let step = 0; step < 12 && pending.size > 0; step += 1) {
      for (const name of [...pending]) {
        if (!availableTools(session).includes(name)) continue;
        everAvailable.add(name);
        const before = snapshot(session.run).stateHash;
        const beforeTicks = session.run.state.clock.ticks;
        const result = await invokeTool(session, name, { dry_run: true });
        if (
          result.code === 'ROUND_BUDGET_EXHAUSTED' ||
          result.code === 'VALIDATION_ERROR'
        ) {
          if (result.code === 'VALIDATION_ERROR') pending.delete(name);
          continue;
        }
        expect(result.data).toMatchObject({ dryRun: true, tool: name });
        // Budget closure may legitimately advance the clock after the
        // preview; only assert non-mutation when no phase work ran.
        if (session.run.state.clock.ticks === beforeTicks) {
          expect(snapshot(session.run).stateHash).toBe(before);
        }
        pending.delete(name);
      }
      if (pending.size === 0) break;
      if (session.reflectionPhase) {
        await invokeTool(session, 'end_day');
      } else {
        const advanced = await invokeTool(session, 'end_phase');
        if (advanced.code !== 'OK') break;
      }
    }
    // Anything uncovered was never available to this session during the walk:
    // v4 gates many dry-run tools on run state (domains, crew, work windows)
    // that the phase clock alone cannot express.
    for (const name of pending) {
      expect({ name, availableDuringWalk: everAvailable.has(name) }).toEqual({
        name,
        availableDuringWalk: false,
      });
    }
    expect(dryRunTools.length - pending.size).toBeGreaterThan(0);
  });

  test('round-budget exhaustion reports queued and unfinished work orders', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix-queued' });
    const session = createSession(run);
    let closed:
      | {
          readonly queuedWorkOrderIds: readonly string[];
          readonly unfinishedWorkOrderIds: readonly string[];
        }
      | undefined;
    for (let round = 0; round < PHASE_WINDOWS.morning.maxRounds; round += 1) {
      const result = await invokeTool(session, 'get_observation');
      if (result.phaseClosed !== undefined) {
        closed = result.phaseClosed;
        break;
      }
    }
    expect(closed).toBeDefined();
    expect(Array.isArray(closed?.queuedWorkOrderIds)).toBe(true);
    expect(Array.isArray(closed?.unfinishedWorkOrderIds)).toBe(true);
  });

  test('unknown tools reject, then lock after three identical failures', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix-unknown' });
    const session = createSession(run);
    expect((await invokeTool(session, 'definitely_not_a_tool')).code).toBe(
      'UNKNOWN_TOOL',
    );
    expect((await invokeTool(session, 'definitely_not_a_tool')).code).toBe(
      'UNKNOWN_TOOL',
    );
    expect((await invokeTool(session, 'definitely_not_a_tool')).code).toBe(
      'LIMIT_REACHED',
    );
  });

  test('inactive prerequisites reject with TOOL_NOT_AVAILABLE', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix-gated' });
    const gated = listTools().find((tool) => tool.prerequisite === 'livestock');
    expect(gated).toBeDefined();
    if (gated === undefined) return;
    const session = createSession(run);
    // Retire every herd so the livestock enterprise goes inactive.
    session.run = {
      ...session.run,
      state: { ...session.run.state, livestock: [] },
    };
    expect(activeDomains(session.run.state)).not.toContain('livestock');
    const result = await invokeTool(session, gated.name);
    expect(result.ok).toBe(false);
    expect(result.code).toBe('TOOL_NOT_AVAILABLE');
    expect(result.data).toMatchObject({
      tool: gated.name,
      prerequisite: 'livestock',
    });
  });

  test('wrong-phase tools reject with PHASE_NOT_ALLOWED', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix-phase' });
    const mistimed = listTools().find(
      (tool) =>
        tool.prerequisite === undefined &&
        !isToolAvailableInPhase(tool, 'morning'),
    );
    expect(mistimed).toBeDefined();
    if (mistimed === undefined) return;
    const session = createSession(run);
    expect(session.run.state.clock.phase).toBe('morning');
    const result = await invokeTool(session, mistimed.name);
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PHASE_NOT_ALLOWED');
  });

  test('oversized payloads reject with PAYLOAD_TOO_LARGE', async () => {
    const run = await createRun({ seed: 'dispatcher-tool-matrix-payload' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_observation', {
      padding: 'x'.repeat(70 * 1024),
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PAYLOAD_TOO_LARGE');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activeDomains).not.toBeAny();
expectTypeOf(availableTools).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(isToolAvailableInPhase).not.toBeAny();
expectTypeOf(listTools).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
expectTypeOf(toolAcceptsDryRun).not.toBeAny();
