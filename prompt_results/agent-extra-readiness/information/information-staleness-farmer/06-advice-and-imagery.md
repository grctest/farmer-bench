# Stage 6 - Advice and imagery

Verdict: **works**. Both families are dated and flagged on the same 365-day basis, with their own lifetimes.

## What the stage promises

Advice and imagery should be dated and flagged on the same schedule.

## What the code does

- Same algebra: both use `addInfoDays`, `compareInfoDates` and `infoNotExpired`
  (`src/farmbench/engine/info-state.ts:307-332`).
- Advice: 3-day read freshness (`ADVICE_FRESHNESS_DAYS`, info-advice.ts:71),
  2-day warning (`ADVICE_FRESHNESS_WARNING_DAYS`, info-state.ts:255).
- Imagery: product revisit 7-14 days (`IMAGERY_PRODUCTS`, imagery.ts:24-49),
  2-day warning (imagery.ts:84).
- Both publish alerts into the same observation alert list
  (observe-alerts.ts:2843, observe-views.ts:4404).

## What works

- Consistent inclusive expiry and warning semantics.
- Both name a registered enabling tool.
- Advice reads are evicted when full; imagery orders are not (ST-01).

## What is missing

- The advice tool's `alerts` field omits already-expired reads while the
  observation includes them (ST-02) - the two surfaces disagree about the same
  record.

Runtime: **not re-probed**.
