import { describe, expect, test } from 'bun:test';
import { auctionImpact, shopCompare } from '../src/game/machine-dossier.ts';

describe('machine auction and repair projection consumers', () => {
  test('auctionImpact surfaces the published seeded estimate', () => {
    const machine = {
      machineId: 'M-1',
      auctionEstimate: {
        bookCents: 500_000,
        hammerCents: 420_000,
        commissionCents: 12_600,
        transportCents: 15_000,
        netCents: 392_400,
        relistFeeCents: 7_500,
        noisePct: -0.04,
      },
    };
    const impact = auctionImpact(machine, [], []);
    expect(impact.estimate).toEqual({
      bookCents: 500_000,
      hammerCents: 420_000,
      commissionCents: 12_600,
      transportCents: 15_000,
      netCents: 392_400,
      relistFeeCents: 7_500,
      noisePct: -0.04,
    });
  });

  test('shopCompare carries condition-after and net NAV from repair options', () => {
    const rows = shopCompare({
      machineId: 'M-1',
      repairOptions: [
        {
          vendor: 'yard',
          express: false,
          conditionGainApplied: 20,
          conditionAfter: 80,
          totalCents: 60_000,
          days: 2,
          resaleBeforeCents: 400_000,
          resaleAfterCents: 520_000,
          valueGainCents: 120_000,
          netNavCents: 60_000,
        },
        {
          vendor: 'dealer',
          express: false,
          conditionGainApplied: 20,
          conditionAfter: 80,
          totalCents: 120_000,
          days: 3,
          resaleBeforeCents: 400_000,
          resaleAfterCents: 520_000,
          valueGainCents: 120_000,
          netNavCents: 0,
        },
      ],
    });
    expect(rows.length).toBe(2);
    expect(rows[0]?.vendor).toBe('yard');
    expect(rows[0]?.conditionAfter).toBe(80);
    expect(rows[0]?.netNavCents).toBe(60_000);
    expect(rows[1]?.vendor).toBe('dealer');
    expect(rows[1]?.netNavCents).toBe(0);
  });
});
