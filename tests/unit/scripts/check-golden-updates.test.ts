/** Golden update gate. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { validateGoldenUpdate } from '../../../scripts/check-golden-updates.ts';

const goldenPath = 'tests/golden/noop-run.json';
const validChangelog = `# Changelog

## Unreleased

- Refresh golden hashes (comparability: unchanged).

## 0.1.0
`;

// @lat: [[unit-scripts#Script unit tests#golden update gate]]
describe('golden update gate', () => {
  test('does not require a flag when no golden fixture changed', () => {
    expect(
      validateGoldenUpdate({
        changedPaths: ['src/farmbench/engine/soil.ts'],
        commits: [],
        unreleasedChangelog: '',
      }),
    ).toEqual([]);
  });

  test('requires every golden-changing commit to carry the trailer', () => {
    const issues = validateGoldenUpdate({
      changedPaths: [goldenPath, 'CHANGELOG.md'],
      commits: [
        {
          hash: 'unflagged',
          message: 'Update golden',
          files: [goldenPath],
        },
        {
          hash: 'flagged',
          message: 'Update another golden\n\nGolden-Update: true\n',
          files: [goldenPath],
        },
      ],
      unreleasedChangelog: validChangelog,
    });

    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain('unflagged');
  });

  test('requires a changed changelog with an Unreleased comparability entry', () => {
    const issues = validateGoldenUpdate({
      changedPaths: [goldenPath],
      commits: [
        {
          hash: 'flagged',
          message: 'Update golden\n\nGolden-Update: true',
          files: [goldenPath],
        },
      ],
      unreleasedChangelog: validChangelog,
    });

    expect(issues).toEqual([
      'Golden fixture changes require a CHANGELOG.md update',
    ]);
  });

  test('rejects comparability notes outside the Unreleased entry', () => {
    const issues = validateGoldenUpdate({
      changedPaths: [goldenPath, 'CHANGELOG.md'],
      commits: [
        {
          hash: 'flagged',
          message: 'Update golden\n\nGolden-Update: true',
          files: [goldenPath],
        },
      ],
      unreleasedChangelog: `## Unreleased

- Refresh golden hashes.

## 0.1.0

- Older golden note (comparability: unchanged).
`,
    });

    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain('comparability impact');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(validateGoldenUpdate).not.toBeAny();
