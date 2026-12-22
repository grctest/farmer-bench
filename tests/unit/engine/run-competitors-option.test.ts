/** NO-12: `CreateRunOptions.competitors` controls the arena state and system. */
import { describe, expect, test } from 'bun:test';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[architecture#Architecture#Run lifecycle#Run creation and phase ticking]]
describe('NO-12 competitors run option', () => {
  test('false leaves the arena out of the state and the tick systems', async () => {
    const run = await createRun({
      seed: 'no-competitors',
      competitors: false,
    });
    expect(run.state.competitors).toBeUndefined();
    const after = endPhase(run);
    expect(after.state.competitors).toBeUndefined();
    const session = createSession(run);
    expect(session.systems.some((system) => system.name === 'competitors')).toBe(
      false,
    );
  });

  test('the default seeds the arena and installs its system', async () => {
    const run = await createRun({ seed: 'with-competitors' });
    expect(run.state.competitors).toBeDefined();
    const session = createSession(run);
    expect(session.systems.some((system) => system.name === 'competitors')).toBe(
      true,
    );
  });
});

test('an unknown observability level is refused', async () => {
  await expect(
    createRun({
      seed: 'bad-observability',
      observability: 'missing' as never,
    }),
  ).rejects.toThrow(/unknown observability level/);
});
