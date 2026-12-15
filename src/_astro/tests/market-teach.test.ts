import { describe, expect, test } from 'bun:test';
import {
  closeTrend,
  curveShape,
  type FuturesCurve,
  impliedCarry,
  type MarketClose,
  pricePosition,
  seasonalBand,
  seasonalBaseline,
  storeOrSell,
} from '../src/game/market-teach.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#market-teach]]
const contango: FuturesCurve = {
  cropId: 'corn',
  spotCents: 400,
  points: [
    { deliveryDay: 30, daysAhead: 30, quoteCents: 410 },
    { deliveryDay: 90, daysAhead: 90, quoteCents: 430 },
  ],
};

const backwardation: FuturesCurve = {
  cropId: 'corn',
  spotCents: 400,
  points: [
    { deliveryDay: 30, daysAhead: 30, quoteCents: 390 },
    { deliveryDay: 90, daysAhead: 90, quoteCents: 370 },
  ],
};

const flatCurve: FuturesCurve = {
  cropId: 'corn',
  spotCents: 400,
  points: [
    { deliveryDay: 30, daysAhead: 30, quoteCents: 400 },
    { deliveryDay: 90, daysAhead: 90, quoteCents: 400 },
  ],
};

const emptyCurve: FuturesCurve = {
  cropId: 'corn',
  spotCents: 400,
  points: [],
};

describe('price position', () => {
  test('reads an above-base change as up with a base-relative percent', () => {
    const position = pricePosition(462, 12);
    expect(position.direction).toBe('up');
    expect(position.deltaPct).toBe(2.67);
    expect(position.label).toContain('Up');
    expect(position.label).toContain('$0.12');
  });

  test('reads a below-base change as down', () => {
    const position = pricePosition(438, -12);
    expect(position.direction).toBe('down');
    expect(position.deltaPct).toBe(-2.67);
    expect(position.label).toContain('Down');
  });

  test('reads a zero change as flat at base', () => {
    const position = pricePosition(450, 0);
    expect(position.direction).toBe('flat');
    expect(position.deltaPct).toBe(0);
    expect(position.label).toBe('At base');
  });

  test('is unknown when the engine published no change', () => {
    const position = pricePosition(450, undefined);
    expect(position.direction).toBe('unknown');
    expect(position.deltaPct).toBeUndefined();
  });

  test('omits the percent when the implied base is zero', () => {
    const position = pricePosition(5, 5);
    expect(position.direction).toBe('up');
    expect(position.deltaPct).toBeUndefined();
  });
});

describe('close trend', () => {
  const closes: MarketClose[] = [
    { yearIndex: 0, day: 1, pricesCents: { corn: 400, soy: 900 } },
    { yearIndex: 0, day: 2, pricesCents: { corn: 420 } },
    { yearIndex: 0, day: 3, pricesCents: { corn: 410, soy: 950 } },
  ];

  test('summarizes a product across all closes that carry it', () => {
    const trend = closeTrend(closes, 'corn');
    expect(trend).toBeDefined();
    expect(trend?.latestCents).toBe(410);
    expect(trend?.firstCents).toBe(400);
    expect(trend?.changeCents).toBe(10);
    expect(trend?.minCents).toBe(400);
    expect(trend?.maxCents).toBe(420);
    expect(trend?.points).toHaveLength(3);
  });

  test('skips closes where the product is absent', () => {
    const trend = closeTrend(closes, 'soy');
    expect(trend?.points).toHaveLength(2);
    expect(trend?.firstCents).toBe(900);
    expect(trend?.latestCents).toBe(950);
    expect(trend?.changeCents).toBe(50);
  });

  test('reports a flat market as zero change with one price', () => {
    const flat: MarketClose[] = [
      { yearIndex: 1, day: 1, pricesCents: { corn: 500 } },
      { yearIndex: 1, day: 2, pricesCents: { corn: 500 } },
    ];
    const trend = closeTrend(flat, 'corn');
    expect(trend?.changeCents).toBe(0);
    expect(trend?.minCents).toBe(500);
    expect(trend?.maxCents).toBe(500);
  });

  test('is undefined when the product never appears', () => {
    expect(closeTrend(closes, 'wheat')).toBeUndefined();
  });

  test('is undefined with no closes at all', () => {
    expect(closeTrend([], 'corn')).toBeUndefined();
  });

  test('keeps only the newest 40 appearances', () => {
    const many: MarketClose[] = Array.from({ length: 50 }, (_, index) => ({
      yearIndex: 0,
      day: index + 1,
      pricesCents: { corn: 100 + index },
    }));
    const trend = closeTrend(many, 'corn');
    expect(trend?.points).toHaveLength(40);
    expect(trend?.firstCents).toBe(110);
    expect(trend?.latestCents).toBe(149);
    expect(trend?.changeCents).toBe(39);
  });
});

describe('seasonal baseline', () => {
  const closes: MarketClose[] = [
    { yearIndex: 0, day: 100, pricesCents: { corn: 400 } },
    { yearIndex: 1, day: 100, pricesCents: { corn: 500 } },
    { yearIndex: 2, day: 100, pricesCents: { corn: 460 } },
    { yearIndex: 2, day: 101, pricesCents: { corn: 999 } },
  ];

  test('averages the same day in earlier years and compares the price', () => {
    const baseline = seasonalBaseline(closes, 'corn', 100, 2, 460);
    expect(baseline?.averageCents).toBe(450);
    expect(baseline?.samples).toBe(2);
    expect(baseline?.deltaPct).toBe(2.22);
  });

  test('excludes the current year so today never compares with itself', () => {
    const baseline = seasonalBaseline(closes, 'corn', 100, 2);
    expect(baseline?.samples).toBe(2);
    const allYears = seasonalBaseline(closes, 'corn', 100);
    expect(allYears?.samples).toBe(3);
    expect(allYears?.averageCents).toBe(453);
  });

  test('is undefined without an earlier close on that day', () => {
    expect(seasonalBaseline(closes, 'corn', 50)).toBeUndefined();
    expect(seasonalBaseline(closes, 'wheat', 100)).toBeUndefined();
    expect(seasonalBaseline(closes, 'corn', 100, 0)).toBeUndefined();
  });

  test('bands the same day across earlier years without using the current one', () => {
    const band = seasonalBand(closes, 'corn', 100, 2);
    expect(band?.samples).toBe(2);
    expect(band?.p10Cents).toBe(400);
    expect(band?.medianCents).toBe(500);
    expect(band?.p90Cents).toBe(500);
    expect(seasonalBand(closes, 'corn', 50)).toBeUndefined();
  });
});

describe('curve shape', () => {
  test('calls rising deferred quotes contango', () => {
    const shape = curveShape(contango);
    expect(shape.shape).toBe('contango');
    expect(shape.explanation.toLowerCase()).toContain('carry');
  });

  test('calls falling deferred quotes backwardation', () => {
    const shape = curveShape(backwardation);
    expect(shape.shape).toBe('backwardation');
    expect(shape.explanation.toLowerCase()).toContain('sell now');
  });

  test('calls equal quotes flat', () => {
    const shape = curveShape(flatCurve);
    expect(shape.shape).toBe('flat');
    expect(shape.explanation.toLowerCase()).toContain('no carry');
  });

  test('is unknown with no deferred quotes', () => {
    const shape = curveShape(emptyCurve);
    expect(shape.shape).toBe('unknown');
    expect(shape.explanation).toContain('No deferred quotes');
  });

  test('is unknown when the curve crosses spot', () => {
    const shape = curveShape({
      cropId: 'corn',
      spotCents: 400,
      points: [
        { deliveryDay: 30, daysAhead: 30, quoteCents: 410 },
        { deliveryDay: 90, daysAhead: 90, quoteCents: 390 },
      ],
    });
    expect(shape.shape).toBe('unknown');
    expect(shape.explanation.toLowerCase()).toContain('mixed');
  });
});

describe('implied carry', () => {
  test('computes cents, percent of spot and annualized percent per point', () => {
    const carry = impliedCarry(contango);
    expect(carry).toHaveLength(2);
    expect(carry[0]).toEqual({
      daysAhead: 30,
      carryCents: 10,
      carryPctOfSpot: 2.5,
      annualizedPct: 30.42,
    });
    expect(carry[1]?.carryCents).toBe(30);
    expect(carry[1]?.carryPctOfSpot).toBe(7.5);
    expect(carry[1]?.annualizedPct).toBe(30.42);
  });

  test('sorts points by days ahead', () => {
    const carry = impliedCarry({
      cropId: 'corn',
      spotCents: 400,
      points: [
        { deliveryDay: 90, daysAhead: 90, quoteCents: 430 },
        { deliveryDay: 30, daysAhead: 30, quoteCents: 410 },
      ],
    });
    expect(carry.map((point) => point.daysAhead)).toEqual([30, 90]);
  });

  test('reports zero carry on a flat curve', () => {
    const carry = impliedCarry(flatCurve);
    expect(carry.every((point) => point.carryCents === 0)).toBe(true);
    expect(carry.every((point) => point.annualizedPct === 0)).toBe(true);
  });

  test('reports negative carry on an inverted curve', () => {
    const carry = impliedCarry(backwardation);
    expect(carry[0]?.carryCents).toBe(-10);
    expect(carry[0]?.carryPctOfSpot).toBe(-2.5);
    expect(carry[1]?.carryCents).toBe(-30);
    expect(carry[1]?.annualizedPct).toBe(-30.42);
  });

  test('is empty with no points or no usable spot', () => {
    expect(impliedCarry(emptyCurve)).toEqual([]);
    expect(impliedCarry({ ...contango, spotCents: 0 })).toEqual([]);
  });
});

describe('store or sell', () => {
  const assumptions = [
    'storage cost',
    'basis',
    'elevator fees',
    'shrink',
    'interest',
  ];

  test('advises storing when the furthest quote implies positive carry', () => {
    const advice = storeOrSell(contango);
    expect(advice.recommendation).toBe('store');
    const reason = advice.reason.toLowerCase();
    for (const item of assumptions) expect(reason).toContain(item);
    expect(advice.reason).toContain('90d');
  });

  test('advises selling when the furthest quote implies negative carry', () => {
    const advice = storeOrSell(backwardation);
    expect(advice.recommendation).toBe('sell');
    expect(advice.reason.toLowerCase()).toContain('storage cost');
  });

  test('is unclear when carry is zero', () => {
    const advice = storeOrSell(flatCurve);
    expect(advice.recommendation).toBe('unclear');
    expect(advice.reason.toLowerCase()).toContain('zero carry');
  });

  test('is unclear with no deferred quotes', () => {
    const advice = storeOrSell(emptyCurve);
    expect(advice.recommendation).toBe('unclear');
    expect(advice.reason.toLowerCase()).toContain('storage cost');
  });
});
