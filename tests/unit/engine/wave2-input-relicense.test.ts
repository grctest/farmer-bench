/** Saved trait seed relicensing is not gated on an unwritten receipt marker. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#saved trait-seed relicensing]]
describe('relicense_seed', () => {
  test('relicenses a saved trait-seed lot without a receipt marker', async () => {
    const run = await createRun({ seed: 'relicense-no-receipt' });
    const state: FarmState = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-TRAIT-SAVED',
          productId: 'seed-corn',
          quantity: 10,
          unit: 'seeds',
          valueCents: 1_000,
          seedLot: {
            lotKey: 'saved-trait',
            certified: false,
            traitLicensed: false,
          },
        },
      ],
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'relicense_seed', {
      seedLotId: 'L-TRAIT-SAVED',
    });
    expect(result.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (candidate) => candidate.id === 'L-TRAIT-SAVED',
    );
    expect(lot?.seedLot?.traitLicensed).toBe(true);
  });
});
