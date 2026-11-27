/** Acceptance regressions for cited math symbols and standing-derived terms. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  energySeasonSolarMjTotal,
  fallbackClearSkySolarMj,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  contractFallbackPriceCents,
  contractSettlementCents,
} from '../../src/farmbench/engine/market-sale-paths.ts';
import { futuresMaintenanceFloorCents } from '../../src/farmbench/engine/market-system.ts';
import {
  _CARRY_BPS_PER_DAY,
  _CONVERGENCE_DAYS,
  _MAINTENANCE_MARGIN_RATE,
  FUTURES_CARRY_BPS_PER_DAY,
  FUTURES_CONVERGENCE_DAYS,
  FUTURES_MAINTENANCE_MARGIN_RATE,
} from '../../src/farmbench/engine/markets.ts';
import {
  optionPremiumTotalCents,
  quoteOptionPremiumCents,
  standingPriceFactor,
} from '../../src/farmbench/engine/options.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getReputationScore,
} from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();
const contract = catalog.options?.contracts[0];
if (contract === undefined) throw new Error('no option contract in catalog');

// @lat: [[tests/unit#Final finance math and standing terms]]
describe('final finance: cited symbols resolve with one authority', () => {
  test('underscore aliases forward to the published futures constants', () => {
    expect(_MAINTENANCE_MARGIN_RATE).toBe(FUTURES_MAINTENANCE_MARGIN_RATE);
    expect(_CARRY_BPS_PER_DAY).toBe(FUTURES_CARRY_BPS_PER_DAY);
    expect(_CONVERGENCE_DAYS).toBe(FUTURES_CONVERGENCE_DAYS);
  });

  test('specialty math cited at market-sale-paths resolves there', () => {
    expect(contractSettlementCents(2, 100, 0)).toBe(200);
    expect(CONTRACT_FALLBACK_FACTOR).toBe(0.8);
    expect(contractFallbackPriceCents(100)).toBe(80);
  });

  test('the solar fallback uses the anchor-normalized clear-sky curve', () => {
    const seasonTotal = energySeasonSolarMjTotal(365);
    const anchorMean = seasonTotal / 365;
    const fallbackAtSeasonMean =
      Array.from({ length: 365 }, (_, index) =>
        fallbackClearSkySolarMj(index + 1),
      ).reduce((sum, value) => sum + value, 0) / 365;
    expect(fallbackAtSeasonMean).toBeCloseTo(anchorMean, 1);
    expect(fallbackClearSkySolarMj(180)).toBeGreaterThan(0);
  });
});

describe('final finance: standing reaches option premium and futures margin', () => {
  test('a poor broker standing widens the option premium from state', () => {
    const input = {
      contract,
      strikeCentsPerUnit: 500,
      underlyingPriceCents: 520,
      daysRemaining: 60,
    };
    const poor = quoteOptionPremiumCents({ ...input, standingScore: 0 });
    const good = quoteOptionPremiumCents({ ...input, standingScore: 100 });
    expect(poor).toBeGreaterThan(good);
    expect(standingPriceFactor(50)).toBe(1);
    expect(
      optionPremiumTotalCents(contract, 500, 10, 520, 60, undefined, 0),
    ).toBeGreaterThan(
      optionPremiumTotalCents(contract, 500, 10, 520, 60, undefined, 100),
    );
  });

  test('a recorded low standing raises the futures maintenance floor', () => {
    const base = buildStartingState(catalog);
    const position = { crop: 'corn', quantityBu: 1000 };
    const neutral = futuresMaintenanceFloorCents(base, position, 400);
    const penalized = adjustReputation(
      base,
      COUNTERPARTY.processor,
      -40,
      'final-finance test',
    );
    expect(getReputationScore(penalized, COUNTERPARTY.processor)).toBeLessThan(
      getReputationScore(base, COUNTERPARTY.processor),
    );
    const raised = futuresMaintenanceFloorCents(penalized, position, 400);
    expect(raised).toBeGreaterThan(neutral);
    expect(neutral).toBe(
      Math.round(400 * 1000 * FUTURES_MAINTENANCE_MARGIN_RATE),
    );
  });
});
