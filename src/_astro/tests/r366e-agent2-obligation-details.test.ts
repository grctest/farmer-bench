/** Round-366e agent-2 sweep: obligations carry their due day, acknowledgement and consequence. */
import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import { leaseFiles } from '../src/game/land-plan.ts';

describe('structured lease obligations', () => {
  test('renders due, ack and consequence beside the obligation', () => {
    const records = [
      {
        id: 'LEASE-1',
        kind: 'lease',
        fields: {
          mowRequirement: 'annual',
          mowRequirementDueDay: 120,
          mowRequirementAcknowledged: true,
          mowRequirementConsequence: 'fee',
        },
      },
    ] as unknown as EntityRecordView[];
    const files = leaseFiles(records);
    const text = files[0]?.obligations.join(' | ') ?? '';
    expect(text).toContain('mowRequirement: annual');
    expect(text).toContain('due day 120');
    expect(text).toContain('acknowledged: yes');
    expect(text).toContain('consequence: fee');
  });
});
