import { describe, expect, test } from 'bun:test';
import { notPublishedForGate } from '../src/game/release-evidence.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#nightly-evidence]]
describe('nightly harness evidence', () => {
  const entries = notPublishedForGate('V11');
  const text = entries
    .map((entry) => `${entry.what} ${entry.reason}`)
    .join(' ');

  test('names the four nightly facts it cannot show', () => {
    expect(text).toContain('Nightly samples');
    expect(text).toContain('failure groups');
    expect(text).toContain('reportHash');
    expect(text).toContain('seed-set hash');
    expect(text).toContain('whether the release consumed it');
  });

  test('points at the CLI artifacts instead of implying a stored result', () => {
    expect(text).toContain('conditional');
    expect(text).toContain('dist/nightly-report.json');
    expect(text).toContain('dist/release.json');
    expect(text).toContain('stored with a run');
    expect(text).toContain('served by a dashboard route');
  });

  test('carries no nightly verdict of its own', () => {
    for (const entry of entries) {
      expect(entry.reason).not.toContain('passed');
      expect(entry.reason).not.toContain('blocked: false');
    }
  });
});
