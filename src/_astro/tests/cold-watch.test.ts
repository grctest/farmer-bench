import { describe, expect, test } from 'bun:test';
import { coldWatchBand } from '../src/components/game/equipment-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#cold-watch]]
describe('cold watch band', () => {
  test('maps the published risk to warm, watch and cold at the 25% alert', () => {
    expect(coldWatchBand(0)).toBe('warm');
    expect(coldWatchBand(10)).toBe('watch');
    expect(coldWatchBand(24.9)).toBe('watch');
    expect(coldWatchBand(25)).toBe('cold');
    expect(coldWatchBand(40)).toBe('cold');
    expect(coldWatchBand(Number.NaN)).toBe('warm');
  });
});
