/** Dry runs never mutate farm state. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const CASES = [
  ['buy_machine', { equipmentId: 'utility_tractor_75', machineId: 'M-DRY' }],
  ['hire_worker', { role: 'tractor_operator', name: 'Dry Run' }],
  ['place_limit_order', { priceCents: 500, expiresDay: 10 }],
  ['borrow_operating_line', { amountCents: 50_000 }],
] as const;

// @lat: [[unit-runner#Runner unit tests#dry runs never mutate farm state]]
describe('dry runs never mutate farm state', () => {
  test('previews report changes while leaving the supplied state untouched', async () => {
    const run = await createRun({ seed: 'dry-run-safety-seed' });
    const beforeHash = stateHash(run.state);
    for (const [name, args] of CASES) {
      const tool = findTool(name);
      if (tool === undefined) throw new TypeError(`${name} is missing`);
      const result = tool.invoke(
        run.state,
        { ...args, dry_run: true },
        {
          catalog: run.catalog,
          seed: run.seed,
        },
      );
      expect(result.state).toBe(run.state);
      expect(result.data).toMatchObject({
        dryRun: true,
        tool: name,
      });
      expect(stateHash(run.state)).toBe(beforeHash);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
