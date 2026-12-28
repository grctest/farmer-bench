/** Round-291 agent-2 sweep: an incomplete claim document set raises a filing warning. */
import { describe, expect, test } from 'bun:test';
import { claimCauses, insurancePlan } from '../src/game/insurance-plan.ts';

describe('claim documents completeness', () => {
  test('warns when the engine reports the claim documents incomplete', () => {
    const plan = insurancePlan({
      policy: {
        id: 'POL-1',
        kind: 'insurance',
        fields: { cropId: 'corn', insuredAcres: 100 },
      },
      acres: 10,
      cause: claimCauses[0],
      claimDocumentsComplete: false,
    });
    expect(
      plan.warnings.some((warning) =>
        warning.includes('Claim documents are incomplete'),
      ),
    ).toBe(true);
  });

  test('does not warn when documents are complete or unpublished', () => {
    const plan = insurancePlan({
      policy: {
        id: 'POL-1',
        kind: 'insurance',
        fields: { cropId: 'corn', insuredAcres: 100 },
      },
      acres: 10,
      cause: claimCauses[0],
      claimDocumentsComplete: true,
    });
    expect(
      plan.warnings.some((warning) =>
        warning.includes('Claim documents are incomplete'),
      ),
    ).toBe(false);
  });
});
