import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  CROSS_CUTTING_LEAVES,
  forbiddenSegmentsFor,
  importSpecifiers,
  isForbiddenImport,
  LAYER_ORDER,
} from '../../scripts/check-architecture.ts';

/** Reuses the gate's shared rule so the boundary cannot drift from CI. */
// @lat: [[unit#Unit test suite#architecture boundaries]]
describe('architecture boundaries', () => {
  test('engine files do not import tools, providers, runner, observe, persistence, season, validity, or cli', async () => {
    const glob = new Bun.Glob('src/farmbench/engine/**/*.ts');
    const forbidden = forbiddenSegmentsFor('src/farmbench/engine/facade.ts');
    expect(forbidden).toContain('tools');
    expect(forbidden).toContain('season');
    expect(forbidden).toContain('validity');
    expect(forbidden).toContain('cli');
    expect(LAYER_ORDER).toContain('catalog');
    expect(CROSS_CUTTING_LEAVES).toContain('persistence');

    const violations: string[] = [];
    let checkedFiles = 0;

    for await (const path of glob.scan({ cwd: '.' })) {
      checkedFiles += 1;
      const source = await Bun.file(path).text();
      for (const specifier of importSpecifiers(source)) {
        if (isForbiddenImport(path, specifier))
          violations.push(`${path}: ${specifier}`);
      }
    }

    expect(checkedFiles).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(Bun).not.toBeAny();
expectTypeOf(Bun.Glob).not.toBeAny();
expectTypeOf(Bun.file).toBeFunction();
