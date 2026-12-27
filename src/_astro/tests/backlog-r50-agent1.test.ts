/** Round-50: perennial plan renders the block removal salvage line. */
import { describe, expect, test } from 'bun:test';
import { blockChoices, blockPlan } from '../src/game/perennial-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r50-agent1]]
describe('perennial plan removal line', () => {
  test('shows salvage, NAV basis and haircut from the published removal block', () => {
    const [block] = blockChoices(
      [],
      [
        {
          fieldId: 'F-001',
          acres: 12,
          perennialBlock: {
            cropId: 'apple',
            ageYears: 3,
            cropLoadPct: 65,
            removal: {
              structureId: 'PERENNIAL-F-001',
              salvageValueCents: 1_800_000,
              salvageBasis: 'structure-resale',
              navBasisCents: 2_000_000,
              removalHaircutCents: 200_000,
              sameYearRemovalChargeCents: 0,
            },
          },
        },
      ],
    );
    expect(block).toBeDefined();
    const plan = blockPlan(block!, 100);
    const removal = plan.lines.find((line) => line.label === 'Removal');
    expect(removal?.value).toContain('salvage');
    expect(removal?.value).toContain('NAV basis');
    expect(removal?.value).toContain('haircut');
  });

  test('omits the removal line when the observation publishes no removal block', () => {
    const [block] = blockChoices(
      [],
      [{ fieldId: 'F-002', perennialBlock: { cropId: 'apple' } }],
    );
    const plan = blockPlan(block!, 100);
    expect(plan.lines.some((line) => line.label === 'Removal')).toBe(false);
  });
});
