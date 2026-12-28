/** Round-340 agent-2 sweep: provisional compare rows carry the reason before the cost. */
import { describe, expect, test } from 'bun:test';
import { protectionCompare } from '../src/game/pest-plan.ts';

const base = {
  acres: 20,
  cropValueCentsPerAcre: 90000,
  treatmentCostCentsPerAcre: 3000,
  treatmentEfficacy: 0.8,
  maxYieldLossPct: 0.2,
  pressure: 0.5,
  resistance: 0.1,
};

describe('provisional compare reason', () => {
  test('attaches the provisional reason to the spray option', () => {
    const options = protectionCompare({ ...base, provisional: true });
    const spray = options.find((option) => option.id === 'spray');
    expect(spray?.provisionalReason).toContain('Provisional profile');
    expect(spray?.provisionalReason).toContain('never settles');
  });

  test('leaves settled profiles without a provisional reason', () => {
    const options = protectionCompare({ ...base, provisional: false });
    const spray = options.find((option) => option.id === 'spray');
    expect(spray?.provisionalReason).toBeUndefined();
  });
});
