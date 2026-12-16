/** WP-Q10 - replay/resume honours the catalog hash recorded on the run.
 *
 * Replay rebuilds a session from persisted state without going through
 * restoreRun, so a catalog edit used to silently reinterpret ids. createSession
 * now pins the session to the catalog the run was created with.
 */
import { describe, expect, test } from 'bun:test';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#catalog-pin-resume]]
describe('catalog pin on replay/resume', () => {
  test('a matching catalog resumes to the same state', async () => {
    const run = await createRun({ seed: 'catalog-pin-resume' });
    const session = createSession(run);
    for (let phase = 0; phase < 3; phase += 1) {
      await invokeTool(session, 'end_phase');
    }
    const stored = session.run;
    const resumed = createSession({
      seed: stored.seed,
      catalogHash: stored.catalogHash,
      catalog: stored.catalog,
      state: stored.state,
    });
    expect(resumed.run.catalogHash).toBe(stored.catalogHash);
    expect(stateHash(resumed.run.state)).toBe(stateHash(stored.state));
  });

  test('a run whose recorded catalog hash differs is refused', async () => {
    const run = await createRun({ seed: 'catalog-pin-mismatch' });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    const stored = session.run;
    const staleHash = 'f'.repeat(64);
    expect(staleHash).not.toBe(stored.catalogHash);
    expect(() => createSession({ ...stored, catalogHash: staleHash })).toThrow(
      TypeError,
    );
    expect(() => createSession({ ...stored, catalogHash: staleHash })).toThrow(
      /catalog hash/,
    );
  });
});
