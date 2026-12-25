import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SettlementTicketBoard } from '../src/components/game/market-depth.tsx';
import {
  receiptLinesFromDetails,
  settlementPreview,
  ticketCheck,
  ticketWaterfall,
} from '../src/game/settlement-preview.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#settlement-preview]]
describe('settlement preview', () => {
  test('itemizes a quote and keeps the net row last', () => {
    const ticket = settlementPreview({
      quantity: 120,
      priceCents: 450,
      basisCents: -10,
      discountCents: 5,
      feeCents: 2,
      netCents: 51_960,
    });
    expect(ticket).toBeDefined();
    expect(ticket?.netCents).toBe(51_960);
    expect(ticket?.lines.map((row) => row.label)).toEqual([
      'Quantity',
      'Price',
      'Basis',
      'Discount',
      'Fees',
      'Net',
    ]);
    expect(ticket?.lines.map((row) => row.kind)).toEqual([
      'base',
      'base',
      'adjustment',
      'adjustment',
      'fee',
      'net',
    ]);
    expect(ticket?.lines.at(-1)?.kind).toBe('net');
    expect(ticket?.rows.map((row) => String(row.kind))).toEqual([
      'info',
      'info',
      'debit',
      'debit',
      'debit',
      'total',
    ]);
    expect(ticket?.lines.find((row) => row.label === 'Price')?.value).toBe(
      '$4.50',
    );
  });

  test('reads a nested settlement or ticket record', () => {
    const nested = settlementPreview({
      buyerId: 'co-op',
      settlement: {
        basePriceCents: 45_000,
        gradeDiscountCents: 500,
        handlingCents: 200,
        premiumCents: 150,
        netCents: 44_450,
      },
    });
    expect(nested?.lines.map((row) => row.label)).toEqual([
      'Base price',
      'Grade discount',
      'Premium',
      'Handling',
      'Net',
    ]);
    expect(nested?.lines.find((row) => row.label === 'Handling')?.value).toBe(
      '$2.00',
    );

    const ticketRecord = settlementPreview({
      ticket: {
        moistureDiscountCents: 120,
        dryingCostCents: 80,
        netCents: 800,
      },
      basisCents: -40,
    });
    expect(ticketRecord?.lines.map((row) => row.kind)).toEqual([
      'adjustment',
      'adjustment',
      'fee',
      'net',
    ]);

    const dotted = settlementPreview({
      'settlement.basePriceCents': 30_000,
      'settlement.moistureDiscountCents': 250,
      'ticket.netCents': 29_750,
    });
    expect(dotted?.lines.map((row) => row.label)).toEqual([
      'Base price',
      'Moisture discount',
      'Net',
    ]);
  });

  test('prefers flat keys over the same key in a nested record', () => {
    const ticket = settlementPreview({
      basisCents: -100,
      ticket: { basisCents: -999, netCents: 900 },
    });
    expect(ticket?.lines.find((row) => row.label === 'Basis')?.value).toBe(
      '-$1.00',
    );
  });

  test('produces every row kind', () => {
    const kinds = new Set(
      settlementPreview({
        basePriceCents: 1_000,
        basisCents: -50,
        premiumCents: 25,
        handlingCents: 10,
        netCents: 985,
      })?.lines.map((row) => row.kind),
    );
    expect([...kinds].sort()).toEqual([
      'adjustment',
      'base',
      'fee',
      'net',
      'premium',
    ]);
  });

  test('marks projected keys as estimates but not a plain net', () => {
    const ticket = settlementPreview({
      estimatedBasePriceCents: 1_000,
      projectedFeeCents: 20,
      netCents: 980,
    });
    expect(
      ticket?.lines.find((row) => row.label.toLowerCase().includes('base'))
        ?.estimate,
    ).toBe(true);
    expect(ticket?.lines.find((row) => row.kind === 'fee')?.estimate).toBe(
      true,
    );
    expect(ticket?.lines.find((row) => row.kind === 'net')?.estimate).toBe(
      false,
    );
    const estimatedNet = settlementPreview({
      basePriceCents: 100,
      estimatedNetCents: 90,
    });
    expect(estimatedNet?.lines.at(-1)).toMatchObject({
      kind: 'net',
      estimate: true,
    });
  });

  test('keeps only the keys the engine actually returned', () => {
    expect(settlementPreview(undefined)).toBeUndefined();
    expect(settlementPreview({ priceCents: 450 })).toBeUndefined();
    expect(settlementPreview({ netCents: 1_000 })).toBeUndefined();
    expect(
      settlementPreview({ priceCents: 450, netCents: 1_000 })?.lines.map(
        (row) => row.label,
      ),
    ).toEqual(['Price', 'Net']);
    expect(
      settlementPreview({ buyerId: 'co-op', note: 'hi', netCents: 1 }),
    ).toBeUndefined();
  });

  test('keeps land basis and gain as memo lines, not cash', () => {
    const ticket = settlementPreview({
      parcelId: 'P-1',
      salePriceCents: 5_000_000,
      costBasisCents: 3_000_000,
      bookBasisCents: 3_000_000,
      capitalGainCents: 2_000_000,
      closingCostsCents: 100_000,
      netCashCents: 4_900_000,
      mortgagePayoffCents: 1_000_000,
      cashProceedsCents: 3_900_000,
    });
    expect(ticket?.netCents).toBe(3_900_000);
    const kinds = new Map(
      ticket?.lines.map((row) => [row.label, row.kind] as const),
    );
    expect(kinds.get('Cost basis (memo)')).toBe('memo');
    expect(kinds.get('Book basis (memo)')).toBe('memo');
    expect(kinds.get('Capital gain (memo)')).toBe('memo');
    expect(kinds.get('Closing costs')).toBe('fee');
    expect(kinds.get('Mortgage payoff')).toBe('fee');
    expect(
      ticketCheck({
        salePriceCents: 5_000_000,
        costBasisCents: 3_000_000,
        capitalGainCents: 2_000_000,
        closingCostsCents: 100_000,
        mortgagePayoffCents: 1_000_000,
        cashProceedsCents: 3_900_000,
      }),
    ).toEqual({
      componentsCents: 3_900_000,
      netCents: 3_900_000,
      differenceCents: 0,
      matches: true,
    });
  });

  test('signs capital as a debit and a liability as memo', () => {
    const ticket = settlementPreview({
      capitalCents: 900_000,
      decommissionLiabilityCents: 200_000,
      annualRevenueCents: 120_000,
      paybackYears: 6.4,
      netCents: 120_000,
    });
    const lines = ticket?.lines ?? [];
    expect(lines.find((row) => row.label === 'Capital cost')?.kind).toBe('fee');
    expect(
      lines.find((row) => row.label === 'Decommission liability (memo)')
        ?.kind,
    ).toBe('memo');
    expect(lines.find((row) => row.label === 'Payback')?.value).toBe(
      '6.4 years',
    );
    expect(
      ticketWaterfall({
        capitalCents: 900_000,
        decommissionLiabilityCents: 200_000,
        annualRevenueCents: 120_000,
      }).map((line) => line.direction),
    ).toEqual(['debit', 'memo', 'credit']);
  });

  test('orders net rows after every other kind', () => {
    const ticket = settlementPreview({
      netCents: 900,
      handlingCents: 20,
      premiumCents: 10,
      basisCents: -5,
      basePriceCents: 1_000,
    });
    expect(ticket?.lines.map((row) => row.kind)).toEqual([
      'base',
      'adjustment',
      'premium',
      'fee',
      'net',
    ]);
    const withQuantity = settlementPreview({
      netCents: 900,
      netQuantity: 100,
      basePriceCents: 1_000,
    });
    expect(withQuantity?.lines.map((row) => row.label)).toEqual([
      'Base price',
      'Net quantity',
      'Net',
    ]);
  });
});

describe('settlement receipt lines', () => {
  test('orders committed receipt lines like the preview ticket', () => {
    const lines = receiptLinesFromDetails({
      netCents: 950,
      handlingCents: 10,
      discountCents: 5,
      priceCents: 1_000,
      basisCents: 35,
    });
    expect(lines.map((line) => line.label)).toEqual([
      'Price',
      'Discount',
      'Basis',
      'Handling',
      'Net',
    ]);
    expect(lines.at(-1)).toMatchObject({ kind: 'net', basis: 'settled' });
  });

  test('itemizes dressing, live and carcass weights on a sale receipt', () => {
    const lines = receiptLinesFromDetails({
      dressingPct: 62.5,
      liveWeightLb: 1_200,
      carcassWeightLb: 750,
      netCents: 90_000,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Dressing percentage')).toBe('62.5%');
    expect(byLabel.get('Live weight')).toBe('1200 lb');
    expect(byLabel.get('Carcass weight')).toBe('750 lb');
  });

  test('keeps engine ticket lines and nested settlement ticket above net', () => {
    const lines = receiptLinesFromDetails({
      settlementTicket: {
        basePriceCents: 1_000,
        handlingCents: 10,
        netCents: 990,
      },
      paidQuantity: 8,
      ticketLines: ['Moisture 14.5%', 'Test weight 58 lb'],
      netCents: 990,
    });
    const labels = lines.map((line) => line.label);
    expect(labels).toContain('Ticket line 1');
    expect(labels).toContain('Ticket line 2');
    expect(labels).toContain('Paid quantity');
    expect(labels.at(-1)).toBe('Net');
    expect(lines.at(-1)?.kind).toBe('net');
    expect(
      lines.find((line) => line.label === 'Ticket line 1')?.value,
    ).toBe('Moisture 14.5%');
  });

  test('places not-published gates before the fee and net rows', () => {
    const lines = receiptLinesFromDetails({
      note: 'a human readable decision line',
      notPublished: ['dockageFloor', 'foreignMaterial'],
      handlingCents: 10,
      netCents: 900,
    });
    const labels = lines.map((line) => line.label);
    expect(labels.filter((label) => label === 'Not published')).toHaveLength(2);
    expect(labels.indexOf('Not published')).toBeLessThan(
      labels.indexOf('Handling'),
    );
    expect(labels.at(-1)).toBe('Net');
  });

  test('flattens nested gate verdicts into receipt lines', () => {
    const lines = receiptLinesFromDetails({
      identityGates: { proteinPct: 12.5, moisturePct: 13.5 },
      settlementCents: 0,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Protein')).toBe('12.5%');
    expect(byLabel.get('Moisture')).toBe('13.5%');
  });

  test('keeps heat damage and the advisor named on a receipt', () => {
    const lines = receiptLinesFromDetails({
      heatDamage: 2,
      advisor: 'Agronomist',
      netCents: 900,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Heat damage')).toBe('2');
    expect(byLabel.get('Advisor')).toBe('Agronomist');
  });

  test('itemizes weather rows with a millimetre unit', () => {
    const lines = receiptLinesFromDetails({
      rainfallMm: 12,
      regime: 'wet',
      requestedDays: 7,
      'forecast.0.mm': 3,
      'forecast.0.precipMm': 4,
      'forecast.0.tMinC': 6.5,
      'forecast.0.windMs': 3.2,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Rainfall')).toBe('12 mm');
    expect(byLabel.get('Weather regime')).toBe('wet');
    expect(byLabel.get('Requested days')).toBe('7 d');
    expect(byLabel.get('Mm')).toBe('3 mm');
    expect(byLabel.get('Precip mm')).toBe('4 mm');
    expect(byLabel.get('T min c')).toBe('6.5 °C');
    expect(byLabel.get('Wind ms')).toBe('3.2 m/s');
  });

  test('formats an egg housing premium as a multiplier', () => {
    const lines = receiptLinesFromDetails({
      eggHousingPremium: 1.2,
      eggShellQualityMultiplier: 1.05,
      netCents: 2_500,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Egg housing premium')).toBe('×1.2');
    expect(byLabel.get('Egg shell quality')).toBe('×1.05');
  });

  test('itemizes protection and field-access outcomes', () => {
    const lines = receiptLinesFromDetails({
      residualRisk: 'Low',
      lateApplication: true,
      seedbankPct: 2,
      resistance: 1,
      defect: 2,
      fieldAccess: 'Open',
      compactionBeforePct: 30,
      compactionAfterPct: 42,
      implementWeightLb: 900,
      netCents: 900,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Residual risk')).toBe('Low');
    expect(byLabel.get('Late application')).toBe('yes');
    expect(byLabel.get('Seedbank change')).toBe('2%');
    expect(byLabel.get('Resistance')).toBe('1');
    expect(byLabel.get('Defect')).toBe('2');
    expect(byLabel.get('Field access')).toBe('Open');
    expect(byLabel.get('Compaction before')).toBe('30%');
    expect(byLabel.get('Compaction after')).toBe('42%');
    expect(byLabel.get('Implement weight')).toBe('900 lb');
  });

  test('keeps a retained/restored distinction on a receipt', () => {
    const lines = receiptLinesFromDetails({
      kept: true,
      restored: false,
      netCents: 900,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Kept')).toBe('yes');
    expect(byLabel.get('Restored')).toBe('no');
  });

  test('itemizes a milk settlement ticket', () => {
    const lines = receiptLinesFromDetails({
      quantitySold: 1_000,
      inventoryUnit: 'L',
      priceCentsPerUnit: 45,
      milkGrade: 'premium',
      milkFatPct: 4.1,
      milkProteinPct: 3.4,
      milkSccDiscount: 0.9,
      milkNetPriceMultiplier: 1.15,
      milkSpoilageShare: 0.05,
      revenueCents: 52_000,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Quantity sold')).toBe('1000');
    expect(byLabel.get('Inventory unit')).toBe('L');
    expect(byLabel.get('Milk grade')).toBe('premium');
    expect(byLabel.get('Milk fat')).toBe('4.1%');
    expect(byLabel.get('Milk protein')).toBe('3.4%');
    expect(byLabel.get('Milk net multiplier')).toBe('×1.15');
    expect(byLabel.get('SCC discount')).toBe('×0.9');
    expect(byLabel.get('Milk spoilage')).toBe('5%');
    expect(byLabel.get('Revenue')).toBe('$520.00');
  });
});

describe('settlement ticket board', () => {
  test('groups rows and shows an empty state', () => {
    const html = renderToStaticMarkup(
      createElement(SettlementTicketBoard, {
        details: {
          basePriceCents: 1_000,
          gradeDiscountCents: 50,
          handlingCents: 10,
          netCents: 940,
        },
      }),
    );
    expect(html).toContain('Adjustments');
    expect(html).toContain('Fees');
    expect(html).toContain('Net');
    expect(html).toContain('$10.00');
    expect(html).toContain('$9.40');
    const empty = renderToStaticMarkup(
      createElement(SettlementTicketBoard, { details: undefined }),
    );
    expect(empty).toContain('No settlement lines yet');
  });
});

describe('ticket waterfall', () => {
  test('keeps key order and signs debits from the field name', () => {
    const lines = ticketWaterfall({
      grossCents: 54_000,
      basisCents: -1_200,
      discountCents: 500,
      feeCents: 250,
      netCents: 52_050,
    });
    expect(lines.map((line) => line.key)).toEqual([
      'grossCents',
      'basisCents',
      'discountCents',
      'feeCents',
      'netCents',
    ]);
    expect(lines.map((line) => line.direction)).toEqual([
      'credit',
      'debit',
      'debit',
      'debit',
      'credit',
    ]);
    expect(lines[0]?.label).toBe('Gross');
  });

  test('excludes per-unit, rate, percentage and index values', () => {
    const lines = ticketWaterfall({
      priceCentsPerUnit: 450,
      effectivePriceCentsPerUnit: 440,
      feeCentsPerUnit: 3,
      shrinkPct: 1.2,
      marketIndexCents: 999,
      grossCents: 54_000,
    });
    expect(lines.map((line) => line.key)).toEqual(['grossCents']);
  });

  test('runs a signed total only for whole-cent values', () => {
    const whole = ticketWaterfall({
      grossCents: 10_000,
      feeCents: 300,
      netCents: 9_700,
    });
    expect(whole.map((line) => line.runningCents)).toEqual([
      10_000, 9_700, 19_400,
    ]);
    const mixed = ticketWaterfall({
      grossCents: 10_000.5,
      feeCents: 300,
    });
    expect(mixed.every((line) => line.runningCents === undefined)).toBe(true);
  });

  test('ignores non-cents and non-numeric details', () => {
    expect(ticketWaterfall(undefined)).toEqual([]);
    expect(
      ticketWaterfall({ grade: 'A', priceCents: 450, buyer: 'co-op' }).map(
        (line) => line.key,
      ),
    ).toEqual(['priceCents']);
  });
});

describe('ticket check', () => {
  test('matches when the signed lines equal net (within a cent)', () => {
    const check = ticketCheck({
      grossCents: 54_000,
      basisCents: -1_200,
      discountCents: 500,
      feeCents: 250,
      netCents: 52_050,
    });
    expect(check).toEqual({
      componentsCents: 52_050,
      netCents: 52_050,
      differenceCents: 0,
      matches: true,
    });
    expect(
      ticketCheck({ grossCents: 100, feeCents: 1, netCents: 98 })?.matches,
    ).toBe(true);
  });

  test('flags a mismatch with the difference', () => {
    const check = ticketCheck({
      grossCents: 54_000,
      feeCents: 250,
      netCents: 52_000,
    });
    expect(check?.matches).toBe(false);
    expect(check?.differenceCents).toBe(1_750);
  });

  test('returns undefined for mixed units or insufficient details', () => {
    expect(ticketCheck(undefined)).toBeUndefined();
    expect(ticketCheck({ grossCents: 100, feeCents: 1 })).toBeUndefined();
    expect(ticketCheck({ grossCents: 100, netCents: 99 })).toBeUndefined();
    expect(
      ticketCheck({ grossCents: 100.5, feeCents: 1, netCents: 99 }),
    ).toBeUndefined();
    expect(
      ticketCheck({
        priceCentsPerUnit: 450,
        feeCentsPerUnit: 3,
        netCents: 99,
      }),
    ).toBeUndefined();
  });

  test('labels the published insurance-claim coinsurance lines', () => {
    const lines = receiptLinesFromDetails(
      {
        payoutCents: 12_000,
        lossCents: 20_000,
        requiredCents: 16_000,
        carriedCents: 12_800,
        deductibleCents: 1_000,
        coinsurancePct: 0.8,
        coinsurancePayoutCents: 10_600,
        annualCapCents: 50_000,
        annualRemainingCents: 38_000,
        documentedLossCents: 20_000,
      },
      'settled',
    );
    const byLabel = new Map(lines.map((line) => [line.label, line.value]));
    expect(byLabel.get('Payout')).toBe('$120.00');
    expect(byLabel.get('Coinsurance share')).toBe('80%');
    expect(byLabel.get('Coinsurance payout')).toBe('$106.00');
    expect(byLabel.get('Required coverage')).toBe('$160.00');
    expect(byLabel.get('Carried coverage')).toBe('$128.00');
    expect(byLabel.get('Deductible')).toBe('$10.00');
    expect(byLabel.get('Annual cap')).toBe('$500.00');
    expect(byLabel.get('Annual remaining')).toBe('$380.00');
  });
});

describe('ticket explanations', () => {
  test('explains known lines and ignores unknown ones', async () => {
    const { explainTicketLine } = await import(
      '../src/game/settlement-preview.ts'
    );
    expect(explainTicketLine('moistureDiscountCents')).toContain('Quality');
    expect(explainTicketLine('shrinkBu')).toContain('Shrink');
    expect(explainTicketLine('netCents')).toContain('posts to cash');
    expect(explainTicketLine('mysteryField')).toBeUndefined();
  });

  test('names the settlement path a seed ticket took', async () => {
    const { settlementPathLabel } = await import(
      '../src/game/settlement-preview.ts'
    );
    expect(settlementPathLabel('settle_specialty_contract')).toBe(
      'Specialty path',
    );
    expect(settlementPathLabel('settle_florist_demand')).toBe(
      'Florist channel',
    );
    expect(settlementPathLabel('sell_spot')).toBeUndefined();
  });
});
