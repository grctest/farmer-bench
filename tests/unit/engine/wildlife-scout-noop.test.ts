/** A paid scout must not charge when nothing was recorded. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { recordWildlifeObservation } from '../../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#wildlife-scout-noop]]
const catalog = await loadCatalogBundle();

describe('wildlife scouting no-op', () => {
  test('the engine reports whether it recorded anything', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const result = recordWildlifeObservation(
      state,
      field.id,
      { deer: 0, goose: 0, crow: 0, vole: 0, rabbit: 0 },
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('record failed');
    expect(result.recorded).toBe(false);
    expect(result.state).toBe(state);
  });

  test('an all-zero draw on an unseamed field charges no fee and claims no activation', async () => {
    const run = await createRun({ seed: 'wildlife-scout-noop' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const cashBefore = session.run.state.finance.cashCents;

    const result = await invokeTool(session, 'scout_wildlife', { fieldId });

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected NO_WILDLIFE_OBSERVATION');
    expect(result.code).toBe('NO_WILDLIFE_OBSERVATION');
    const data = result.data as Record<string, unknown>;
    expect(data['seamActive']).toBe(false);
    expect(data['damageModelActivated']).toBe(false);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(session.run.state.fields[0]?.wildlife).toBeUndefined();
  });
});
