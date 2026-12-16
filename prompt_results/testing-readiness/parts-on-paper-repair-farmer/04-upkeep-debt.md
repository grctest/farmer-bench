# Path 4 - Upkeep debt

Claim under test: `deferUpkeepItem` and `assetDebtHaircutPct` must haircut value
while a job is outstanding
(`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`).

## Source evidence (source-verified)

- `assetDebtHaircutPct(debtPoints)` (`src/farmbench/engine/upkeep.ts`) =
  `min(0.3, debtPoints * ASSET_DEBT_HAIRCUT_PER_DEBT_POINT)`, rounded to four
  decimals - a hard 30% ceiling.
- `deferUpkeepItem` moves an item's window and records the deferral; debt accrues
  at `UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK` time-weighted by how long each item
  has been deferred (`upkeepTimeWeightedDebtPoints`), and
  `applyUpkeepDeferredAccrual` posts it at Night (`repairs`/`cash`).
- `dueWindowOpen(item, day)` is `dueStartDay <= day <= dueEndDay`; done items
  and items inside their window accrue nothing.
- `deferralTradeoff` prices postponement (field hours now versus materials and
  debt later).
- `get_upkeep` returns only the reserve proxy in `standard` (now always
  `realism_v1` in this build), so debt is priced.

## Observed state changes

Deferral: item window/deferral count and later debt points. Accrual: a Night
cash posting. Asset values carry the haircut.

## Rejection codes

`VALIDATION_ERROR` for a malformed item or day.

## Score effect

The haircut lowers asset NAV; the accrual lowers cash.

## Verdict

PASS (source-verified).
