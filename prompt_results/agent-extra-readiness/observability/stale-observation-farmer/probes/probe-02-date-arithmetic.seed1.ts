/**
 * Seed-1 probe: exercise the shared 365-day freshness algebra directly:
 * infoNotExpired boundary (inclusive), addInfoDays year wrap, compareInfoDates,
 * offsetInfoDays signed/clamped, and imageryFresh/imageryDaysToExpiry against
 * the same expiry.
 * Run: bun prompt_results/agent-extra-readiness/observability/stale-observation-farmer/probes/probe-02-date-arithmetic.seed1.ts
 */
import {
  addInfoDays,
  compareInfoDates,
  infoDate,
  infoNotExpired,
  offsetInfoDays,
} from '../../../../../src/farmbench/engine/info-state.ts';
import {
  imageryDaysToExpiry,
  imageryExpiry,
  imageryFresh,
  imageryExpiry as _exp,
  type ImageryOrder,
} from '../../../../../src/farmbench/engine/imagery.ts';

const day = (yearIndex: number, d: number) => infoDate(yearIndex, d);
const expiry = { expiresYearIndex: 0, expiresDay: 15 };
const boundary: Record<string, unknown> = {};
for (const d of [14, 15, 16]) {
  boundary[`day${d}`] = infoNotExpired(expiry, day(0, d));
}
const crossYear = {
  expires: { expiresYearIndex: 1, expiresDay: 5 },
  atYear0Day365: infoNotExpired({ expiresYearIndex: 1, expiresDay: 5 }, day(0, 365)),
  atYear1Day5: infoNotExpired({ expiresYearIndex: 1, expiresDay: 5 }, day(1, 5)),
  atYear1Day6: infoNotExpired({ expiresYearIndex: 1, expiresDay: 5 }, day(1, 6)),
};
const order: ImageryOrder = {
  id: 'IMG-TEST',
  fieldId: 'F-001',
  productId: 'satellite_ndvi',
  orderedYearIndex: 0,
  orderedDay: 1,
  validUntilDay: 15,
  validUntilYearIndex: 0,
  values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
  confidence: 0.808,
};
const legacyOrder: ImageryOrder = { ...order, validUntilYearIndex: undefined };
const legacyWrapped: ImageryOrder = {
  ...order,
  orderedDay: 360,
  validUntilDay: 10,
  validUntilYearIndex: undefined,
};
let threwNegativeYear: string | null = null;
let threwDay366: string | null = null;
let threwNegativeAdd: string | null = null;
try { infoDate(-1, 1); } catch (e) { threwNegativeYear = (e as Error).message; }
try { infoDate(0, 366); } catch (e) { threwDay366 = (e as Error).message; }
try { addInfoDays(day(0, 1), -1); } catch (e) { threwNegativeAdd = (e as Error).message; }

console.log(JSON.stringify({
  infoNotExpiredBoundary: boundary,
  crossYear,
  addInfoDays: {
    wrapFromDay360Plus10: addInfoDays(day(0, 360), 10),
    sameYearPlus14: addInfoDays(day(0, 1), 14),
  },
  compareInfoDates: {
    same: compareInfoDates(day(0, 5), day(0, 5)),
    later: compareInfoDates(day(0, 6), day(0, 5)),
    yearWrap: compareInfoDates(day(1, 1), day(0, 365)),
  },
  offsetInfoDays: {
    minus14FromDay1: offsetInfoDays(day(0, 1), -14),
    minus1FromDay1: offsetInfoDays(day(0, 1), -1),
    plus400: offsetInfoDays(day(0, 1), 400),
    negativeArbitrary: offsetInfoDays(day(0, 200), -250),
  },
  throws: { threwNegativeYear, threwDay366, threwNegativeAdd },
  imagery: {
    expiryForDay1Order: imageryExpiry(order),
    freshDay14: imageryFresh(order, day(0, 14)),
    freshDay15: imageryFresh(order, day(0, 15)),
    freshDay16: imageryFresh(order, day(0, 16)),
    daysToExpiryDay14: imageryDaysToExpiry(order, day(0, 14)),
    daysToExpiryDay15: imageryDaysToExpiry(order, day(0, 15)),
    daysToExpiryDay16: imageryDaysToExpiry(order, day(0, 16)),
    legacyNoYearField_expiry: imageryExpiry(legacyOrder),
    legacyWrappedNoYearField_expiry: imageryExpiry(legacyWrapped),
    legacyWrapped_freshAtDay361: imageryFresh(legacyWrapped, day(0, 361)),
  },
}, null, 2));
