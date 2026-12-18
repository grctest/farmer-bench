# Stage 3 - Reading validity

**Verdict: WORKS.** An imagery order's validity is derived from its ordered date
and the product's revisit band, persisted with both day and year, and checked
across the year boundary by the state invariant.

**Evidence:** source-verified; committed-artifact (`enh-slice-20.test.ts`, `imagery.test.ts` read as text).
**Design reference:** `lat.md/crops.md#Precision imagery and decision support`
(crops.md:181-185: products, revisit bands, expiry and alerts).

## What works

- `src/farmbench/engine/imagery.ts#orderImagery` (imagery.ts:142-243) computes
  `expiry = addInfoDays(infoDate(clock.yearIndex, clock.day), profile.revisitDays)`
  (imagery.ts:195-198) and persists `validUntilDay: expiry.day` plus
  `validUntilYearIndex: expiry.yearIndex` on the order (imagery.ts:199-209).
  The revisit band is the product's own `revisitDays` from
  `src/farmbench/engine/imagery.ts#IMAGERY_PRODUCTS` (imagery.ts:24-46):
  satellite 14 days, drone thermal 7, drone RGB 7.
- `src/farmbench/engine/imagery.ts#imageryExpiry` (imagery.ts:87-92) rebuilds the
  full date and falls back to `orderedYearIndex` only for legacy orders without
  the year field; `#imageryFresh` (imagery.ts:95-101) reads it through
  `infoNotExpired`; `#imageryDaysToExpiry` (imagery.ts:104-109) returns the
  signed distance.
- `src/farmbench/engine/state/invariants-extra.ts#assertImageryState`
  (invariants-extra.ts:2025-2070) rejects an expiry year before the order year,
  a `validUntilDay` outside `1..365`, an absolute expiry before the order day,
  duplicate ids, an unknown product and out-of-band noisy values. It is called
  from the invariant hub (`src/farmbench/engine/state/invariants.ts:151`), so it
  runs at Night close and on persisted reads in every 365-day run.
- Cross-year wrap is covered in `tests/unit/engine/enh-slice-20.test.ts:114-125`
  (order day 360, expiry year 1 day 9 accepted) and the legacy same-year rule at
  `:132-146` / `:148-158`.
- The read surface `get_imagery_status` publishes `expiresAt`, `daysToExpiry`
  and `fresh` per order (`src/farmbench/tools/registry/imagery.ts`,
  registry/imagery.ts:88-95), so freshness is distinguishable per reading, not
  only as a whole-farm flag.
- A fresh order is a real input elsewhere: `src/farmbench/engine/ecosystem-markets.ts`
  (`ecosystemImageryEvidence`, ecosystem-markets.ts:381-393) uses
  `imageryFresh` to decide whether a remote-sensing ecosystem claim gets the
  5% measurement-uncertainty discount or not (ecosystem-markets.ts:595-606).

## What is broken or missing

- The `validUntilYearIndex` field is optional and the legacy fallback assumes
  the expiry is in the order year. This is deliberate and guarded: the
  invariant rejects an ambiguous legacy order whose `validUntilDay` precedes
  `orderedDay` (pinned by `enh-slice-20.test.ts:132-146`), and every writer sets
  the year. It is a compatibility rule, not a live defect, but it means a
  hand-built or migrated state can only represent wrapped expiries with the
  explicit year field.
- Nothing prunes expired orders, so "validity" is per order forever; see Stage 4
  and F3/F5.

## Fix

- No correctness fix needed for a live order. Optionally make
  `validUntilYearIndex` required on new records (it already is written) and have
  `assertImageryState` reject legacy orders that would wrap.
