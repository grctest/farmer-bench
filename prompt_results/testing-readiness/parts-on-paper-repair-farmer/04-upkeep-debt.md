# Path 4 - Upkeep debt

Claim under test: `deferUpkeepItem` and `assetDebtHaircutPct` must haircut value
while the job is outstanding
(`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`).

## Source evidence (source-verified)

- `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct(debtPoints)` is
  `min(0.3, debtPoints * 0.001)` rounded to four decimals - a hard 30% ceiling.
  It has **no caller** anywhere in `src/farmbench` except the public barrels
  `engine-finance.ts`/`engine.ts`. `scoring.ts` and its NAV helpers never mention
  upkeep, so the documented haircut is not applied to any asset value.
- `upkeepDebtByCategory` counts deferred items; `finance-upkeep.ts#applyUpkeepDeferredAccrual`
  posts `round(points * 100 / 7)` cents each Night (capped per year) as
  `repairs`/cash.
- `upkeep.ts#postUpkeepTimeWeightedAccrual` adds the time-weighted top-up and is
  called from `finance/obligations-night.ts:692`.
- `deferUpkeepItem(item, day)` sets `deferredFromDay: day` unconditionally, and
  `src/farmbench/tools/registry/finance.ts#defer_upkeep` re-invokes it on an
  already-deferred item, so re-deferring resets the weighted clock.
- `dueWindowOpen(item, day)` returns `dueStartDay <= day <= dueEndDay`; it also
  has no caller outside the public barrels.

## Observed state changes

Deferral: item status `deferred`, `deferredFromDay`, later debt points. Accrual:
a Night cash posting. Asset values: unchanged (no haircut).

## Rejection codes

`VALIDATION_ERROR` for a malformed item/day; `ALREADY_SETTLED` on completion.

## Score effect

Accrual lowers cash. The documented asset haircut has no NAV effect in the
shipped code.

## Verdict

PARTIAL. Accrual is real; the haircut is unwired (F2) and the clock is resettable
(F4).
