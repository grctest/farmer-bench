import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  CROSS_CUTTING_LEAVES,
  forbiddenImportInFile,
  forbiddenSegmentsFor,
  importSpecifiers,
  isForbiddenImport,
} from '../../scripts/check-architecture.ts';
import {
  architectureTableSnapshot,
  LAYER_ORDER,
} from '../../src/farmbench/core/layer-table.ts';
import { assertArchitectureTableParity } from '../../src/farmbench/validity/architecture-evidence.ts';

/** Reuses the gate's shared rule so the boundary cannot drift from CI. */
// @lat: [[unit#Unit test suite#architecture boundaries]]
describe('architecture boundaries', () => {
  test('all declared layer files respect the canonical upward-import table', async () => {
    assertArchitectureTableParity(architectureTableSnapshot());
    const globs = [
      ...LAYER_ORDER.map(
        (layer) => new Bun.Glob(`src/farmbench/${layer}/**/*.ts`),
      ),
      new Bun.Glob('src/farmbench/*.ts'),
    ];
    const forbidden = forbiddenSegmentsFor('engine');
    expect(forbidden).toContain('tools');
    expect(forbidden).toContain('season');
    expect(forbidden).toContain('validity');
    expect(forbidden).toContain('cli');
    expect(LAYER_ORDER).toContain('catalog');
    expect(CROSS_CUTTING_LEAVES).toContain('persistence');
    expect(isForbiddenImport('engine', 'tools/example.ts')).toBe(true);
    expect(isForbiddenImport('tools', 'runner/example.ts')).toBe(false);
    expect(
      forbiddenImportInFile(
        'src\\farmbench\\runner\\failure-classification.ts',
        '../providers/types.ts',
      ),
    ).toBe(false);
    expect(
      forbiddenImportInFile(
        'src\\farmbench\\runner\\unlisted.ts',
        '../providers/types.ts',
      ),
    ).toBe(true);

    const violations: string[] = [];
    let checkedFiles = 0;

    for (const glob of globs) {
      for await (const path of glob.scan({ cwd: '.' })) {
        checkedFiles += 1;
        const source = await Bun.file(path).text();
        for (const specifier of importSpecifiers(source)) {
          if (forbiddenImportInFile(path, specifier))
            violations.push(`${path}: ${specifier}`);
        }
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
