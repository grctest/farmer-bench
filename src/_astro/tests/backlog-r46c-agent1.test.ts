/** Round-46c: spray-stop work-window codes are explained in plain language. */
import { describe, expect, test } from 'bun:test';
import { explainCode } from '../src/game/language.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r46c-agent1]]
describe('work window spray-stop vocabulary', () => {
  test('explains the trafficability code instead of echoing it', () => {
    const text = explainCode('TRAFFICABILITY');
    expect(text).toContain('ground is too wet');
    expect(text).not.toBe('Trafficability.');
  });

  test('keeps the existing window code copy', () => {
    expect(explainCode('LIGHTNING_WINDOW')).toContain('Lightning');
    expect(explainCode('SMOKE_RESTRICTED')).toContain('Smoke');
  });
});
