/** Option floors: plain calls/puts never store one; min-price products do. */
import { describe, expect, test } from 'bun:test';
import { FORWARD_TERM_BANDS } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  forwardOfferPriceCents,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  contractPricingType,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import {
  optionIntrinsicValueCents,
  structuredMarketingPayoffCents,
} from '../../../src/farmbench/engine/options.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-option-floor]]
interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function openOption(
  state: FarmState,
  args: Record<string, unknown>,
  context: unknown,
): ToolResult {
  const tool = findTool('open_option');
  if (tool === undefined) throw new Error('open_option is not registered');
  return tool.invoke(state, args, context as never) as ToolResult;
}

function optionArgs(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    contractId: 'opt-corn-call-dec',
    side: 'long',
    quantity: 5_000,
    strikeCentsPerUnit: 500,
    expiresDay: 320,
    ...overrides,
  };
}

describe('open_option floor', () => {
  test('a plain call or put does not store a caller floor', async () => {
    const run = await createRun({ seed: 'enh-option-floor-plain' });
    const context = { catalog: run.catalog, seed: run.seed };
    let state = {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-HEDGE-CORN',
          productId: 'corn',
          quantity: 5_000,
          unit: 'bu' as const,
          valueCents: 2_500_000,
        },
      ],
    };
    for (const contractId of ['opt-corn-call-dec', 'opt-corn-put-dec']) {
      const positionId = `OPT-FLOOR-${contractId}`;
      const opened = openOption(
        state,
        optionArgs({
          contractId,
          positionId,
          floorPriceCentsPerUnit: 550,
        }),
        context,
      );
      expect(opened.code).toBe('OK');
      const data = opened.data as {
        ignoredArgs?: readonly string[];
        position?: Record<string, unknown>;
      };
      expect(data.ignoredArgs).toContain('floorPriceCentsPerUnit');
      expect(data.position?.['floorPriceCentsPerUnit']).toBeUndefined();
      const stored = opened.state.options?.positions?.find(
        (position) => position.id === positionId,
      );
      if (stored === undefined) throw new Error('missing stored position');
      expect('floorPriceCentsPerUnit' in stored).toBe(false);
      state = opened.state;
    }
  });

  test('an echoed floor leaves the position, ledger and cash identical', async () => {
    const run = await createRun({ seed: 'enh-option-floor-inert' });
    const context = { catalog: run.catalog, seed: run.seed };
    const args = optionArgs({ positionId: 'OPT-FLOOR-INERT' });
    const withFloor = openOption(
      run.state,
      { ...args, floorPriceCentsPerUnit: 550 },
      context,
    );
    const without = openOption(run.state, args, context);
    expect(withFloor.code).toBe('OK');
    expect(without.code).toBe('OK');
    expect(withFloor.state.options).toEqual(without.state.options);
    expect(withFloor.state.ledger).toEqual(without.state.ledger);
    expect(withFloor.state.finance.cashCents).toBe(
      without.state.finance.cashCents,
    );
    expect(
      (withFloor.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toContain('floorPriceCentsPerUnit');
    expect(
      (without.data as { ignoredArgs?: readonly string[] }).ignoredArgs ?? [],
    ).not.toContain('floorPriceCentsPerUnit');
  });

  test('settlement keeps reading the persisted call kind', async () => {
    const run = await createRun({ seed: 'enh-option-floor-settle' });
    const context = { catalog: run.catalog, seed: run.seed };
    const opened = openOption(
      run.state,
      optionArgs({
        positionId: 'OPT-FLOOR-SETTLE',
        floorPriceCentsPerUnit: 550,
      }),
      context,
    );
    expect(opened.code).toBe('OK');
    const position = opened.state.options?.positions?.[0];
    if (position === undefined) throw new Error('missing option position');
    expect(position.kind).toBe('call');
    expect(optionIntrinsicValueCents(position, 600)).toBe(
      100 * position.quantity,
    );
    expect(optionIntrinsicValueCents(position, 400)).toBe(0);
  });
});

describe('structured marketing floor', () => {
  test('a min-price product stores its floor and pays it below the market', async () => {
    const run = await createRun({ seed: 'enh-option-floor-min-price' });
    const market = run.state.market;
    if (market === undefined) throw new Error('missing market state');
    const offerCents = forwardOfferPriceCents(marketPrice(market, 'corn'));
    const halfWidthCents = Math.round(
      (offerCents * FORWARD_TERM_BANDS.floorBandBps) / 10_000,
    );
    const floorCents = Math.max(1, offerCents - halfWidthCents);
    const quantity = 10;
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 300,
      type: 'min_price',
      floorPriceCentsPerUnit: floorCents,
    });
    expect(signed.code).toBe('OK');
    const contract = signed.state.market?.contracts?.at(-1);
    if (contract === undefined) throw new Error('missing min-price contract');
    expect(contract.priceCentsPerUnit).toBe(floorCents);
    expect(contract.pricingVariant).toBe('min_price');
    expect(
      (signed.data as { appliedFloorCentsPerUnit?: number })
        .appliedFloorCentsPerUnit,
    ).toBe(floorCents);
    // Settlement reads the persisted instrument kind, never a caller value.
    expect(contractPricingType(contract)).toBe('min_price');
    expect(
      structuredMarketingPayoffCents({
        quantity,
        floorPriceCentsPerUnit: contract.priceCentsPerUnit,
        finalPriceCentsPerUnit: Math.max(0, floorCents - 25),
      }),
    ).toBe(quantity * floorCents);
    expect(
      structuredMarketingPayoffCents({
        quantity,
        floorPriceCentsPerUnit: contract.priceCentsPerUnit,
        finalPriceCentsPerUnit: floorCents + 25,
      }),
    ).toBe(quantity * (floorCents + 25));
  });
});
