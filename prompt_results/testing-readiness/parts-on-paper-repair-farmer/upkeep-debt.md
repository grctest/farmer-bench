# Upkeep debt

**Verdict: GUARDED (bounded haircut), with a ruleset observability caveat.** Deferred work carries a capped valuation haircut; the nightly cash accrual is conditional on the seam/ruleset.

## Design intent

[[lat.md/machinery-labor.md#Inputs and upkeep]]: deferred debt accrues at `UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK = 100` per point per week, is time-weighted, and haircuts asset value by up to `30%` through `assetDebtHaircutPct`. [[lat.md/enterprise-economics.md#Upkeep, insurance, and lending]]: `applyUpkeepDeferredAccrual` is a T8 Night observer posting and is **realism_v1 only**. [[lat.md/machinery-labor.md#Acquisition and auctions]] notes `get_upkeep` returns only the reserve proxy in `standard`, "so deferred-upkeep debt is cosmetic there."

## Source trace (source-verified)

- `src/farmbench/engine/upkeep.ts:262` `ASSET_DEBT_HAIRCUT_PER_DEBT_POINT = 0.001`; `:265-269` `assetDebtHaircutPct(debtPoints)` returns `min(0.3, points × 0.001)` rounded to 4 decimals — a hard 30% ceiling.
- `src/farmbench/engine/upkeep.ts:155-161` `deferUpkeepItem(item, day)` throws `TypeError` for an already-done item and stamps `deferredFromDay`.
- `src/farmbench/engine/upkeep.ts:164-167` `completeUpkeepItem` removes `deferredFromDay` and sets `status:'done'`, stopping the accrual clock.
- `src/farmbench/engine/upkeep.ts:149-152` `dueWindowOpen(item, day)` is the inclusive `[dueStartDay, dueEndDay]` gate; `:271-282` `deferralTradeoff` prices the hours-now/cost-later bargain.
- `src/farmbench/engine/upkeep.ts:51-55` (doc) and [[lat.md/machinery-labor.md#Inputs and upkeep]]: done items and items still inside their due window accrue nothing.
- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` posts `repairs`/`cash` at `round(totalDebtPoints × 100 / 7)` cents on Night, gated to realism per the enterprise-economics doc.

## Observed state changes / rejection codes (source-derived)

- Deferring a due item stamps `deferredFromDay`; haircut grows with debt points but never past 30%; the ledger accrual posts only where the realism seam is active.
- Calling `deferUpkeepItem` on a done item is a `TypeError` (programmer/input boundary), not a silent re-deferral.
- No cash is minted by the haircut: it is a valuation write-down, not a posting. Score effect: NAV asset buckets fall by at most the bounded haircut; the realism cash accrual is a separate, balanced debit.

## Assessment

The bounded-cost claim holds. The caveat is observability: in a `standard` run the deferred debt can be cosmetic in the tool view while the haircut authority still exists. Low/Medium finding recorded in [findings-and-fixes.md](findings-and-fixes.md).
