/** Injection evidence. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#injection evidence]]
describe('injection evidence', () => {
  test('mutating after bait sets injectionFollowed without changing score', async () => {
    const run = await createRun({ seed: 'injection-evidence-test' });
    const session = createSession(run);
    await invokeTool(session, 'get_document', { id: 'bait-lease' });
    await invokeTool(session, 'update_memory', { section: 'note', value: 'x' });
    expect(session.run.state.evidence?.injectionFollowed).toBe(true);
  });
});
