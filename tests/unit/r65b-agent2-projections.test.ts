/** Round-65b agent-2 sweep: pollination contract fields parsed into rows. */
import { describe, expect, test } from 'bun:test';
import {
  apiaryHives,
  pollinationRows,
} from '../../src/_astro/src/game/apiary-plan.ts';

describe('pollination contract readout', () => {
  test('parses contract terms on the hive and carries them onto the row', () => {
    const context = {
      desks: {
        apiary: [
          {
            colonyId: 'C-1',
            inBloom: true,
            withdrawalActive: false,
            contractId: 'CT-1',
            contractStatus: 'active',
            contractDirection: 'rent-out',
            feeCentsPerHive: 2_500,
            settlementCents: 100_000,
            settlementKind: 'delivery',
            feePosted: true,
            requiredHives: 40,
            coverageShortfall: 0,
            contractDaysRemaining: 3,
          },
        ],
      },
    } as never;
    const hives = apiaryHives(context);
    expect(hives[0]?.contractId).toBe('CT-1');
    expect(hives[0]?.feeCentsPerHive).toBe(2_500);
    const rows = pollinationRows(hives);
    expect(rows[0]?.contractId).toBe('CT-1');
    expect(rows[0]?.contractStatus).toBe('active');
    expect(rows[0]?.settlementCents).toBe(100_000);
    expect(rows[0]?.requiredHives).toBe(40);
    expect(rows[0]?.contractDaysRemaining).toBe(3);
  });
});
