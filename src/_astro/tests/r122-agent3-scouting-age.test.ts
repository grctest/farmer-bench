/** Round 122: field-risk pest chip names the scouting read age. */
import { describe, expect, test } from 'bun:test';
import { fieldRisk } from '../src/game/crop-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r122-agent3-scouting-age]]
describe('field risk scouting age', () => {
  test('adds checked N days ago to the pest pressure chip', () => {
    const chips = fieldRisk({
      pestPressure: {
        pressure: 0.3,
        actionThreshold: 0.4,
        scoutingAgeDays: 3,
      },
    });
    const pest = chips.find((chip) => chip.id === 'pest-pressure');
    expect(pest?.detail).toContain('checked 3 day(s) ago');
  });
});
