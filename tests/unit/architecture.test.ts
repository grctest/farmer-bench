import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';

/** Mirrors scripts/check-architecture.ts so the boundary is covered by a unit test. */
// @lat: [[unit#Unit test suite#architecture boundaries]]
describe('architecture boundaries', () => {
  test('engine files do not import tools, providers, runner, observe, or persistence', async () => {
    const glob = new Bun.Glob('src/farmbench/engine/**/*.ts');
    const forbidden =
      /(?:^|\/)(?:tools|providers|runner|observe|persistence)(?:\/|$)/;
    const violations: string[] = [];
    let checkedFiles = 0;

    for await (const path of glob.scan({ cwd: '.' })) {
      checkedFiles += 1;
      const source = await Bun.file(path).text();
      const imports = source.matchAll(
        /(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g,
      );
      for (const match of imports) {
        const specifier = match[1] ?? '';
        if (
          specifier.startsWith('node:') ||
          specifier.startsWith('bun:') ||
          forbidden.test(specifier)
        ) {
          if (!specifier.startsWith('node:') && !specifier.startsWith('bun:')) {
            violations.push(`${path}: ${specifier}`);
          }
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
