/** Crew-availability hints for a fresh farm. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-tools#Tool unit tests#crew availability hint]]
describe('crew availability hint', () => {
  test('observation points an empty crew at hire_worker', () => {
    const observation = buildObservation(buildStartingState(catalog));
    expect(observation.crewHired).toBe(0);
    expect(observation.crewHint).toContain('hire_worker');
  });

  test('a delegation rejection names the enabling tool', async () => {
    const run = await createRun({ seed: 'crew-hint' });
    const session = createSession(run);
    const result = await invokeTool(session, 'assign_report', {
      workerId: 'W-1',
      managerId: 'W-owner',
    });
    expect(result.code).toBe('PHASE_NOT_ALLOWED');
    expect(result.data).toMatchObject({ enablingTool: 'hire_worker' });
  });
});

expectTypeOf(buildObservation).not.toBeAny();

// @lat: [[unit-tools#Tool unit tests#profit opportunity observation]]
describe('profit opportunity observation', () => {
  test('observation and get_profit_levers share the same visible levers', () => {
    const state = buildStartingState(catalog);
    const observation = buildObservation(state);
    const tools = (observation.opportunities ?? []).map((item) => item.tool);
    expect(tools).toContain('plant_field');
    expect(tools.length).toBeGreaterThanOrEqual(3);
    const tool = findTool('get_profit_levers');
    if (tool === undefined) throw new Error('tool missing');
    const result = tool.invoke(state, {});
    const levers = (
      result.data as { levers: readonly { id: string; tool: string }[] }
    ).levers;
    expect(levers.map((lever) => lever.tool)).toEqual(
      expect.arrayContaining(tools),
    );
  });
});
