# Findings and fixes - parts-on-paper repair farmer

Ranked by severity. Evidence labels: source-verified, runtime-probed (play CLI,
seed 1), committed-artifact, historical. Every item was re-derived from current
source or current runtime behavior; none repeats a fixed issue.

| Id | Severity | Evidence | Finding | Fix |
|---|---|---|---|---|
| F1 | High | runtime-probed + source-verified | `src/farmbench/engine/shop.ts#orderParts` merges new units into the existing line and keeps `line.arrivesDay ?? arrival.day`, while `onHandParts` treats the whole line as available once that one stamp is past. Ordering more of an already-delivered part makes the new units instantly on-hand, so `openRepairJob` opens on parts that are merely ordered. Runtime: after the oil-filter line arrived on day 3, ordering 3 more and opening on `combine_class7` returned OK (`JOB-0-3-1`). | Track on-hand and in-transit quantities separately (per-order arrival records, or `availableQuantity` + `inTransit` on the line), and have `onHandParts` count only arrived units; keep the newest arrival stamp for the in-transit part. Regression: order 1, wait for arrival, order 1 more, open must refuse until the second arrival. |
| F2 | Medium | source-verified | `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` has no engine or tool caller (only public barrels). `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` says neglected assets are haircut by up to 30% through it, but no NAV bucket applies it. | Apply the haircut to the machinery/structure NAV bucket from the per-category debt points, or remove the claim from lat.md and mark the helper advisory. Regression: defer an item 300 days and assert NAV is lower by the capped haircut. |
| F3 | Medium | source-verified | `src/farmbench/engine/upkeep.ts#dueWindowOpen` has no caller: `defer_upkeep` and `complete_upkeep` (`src/farmbench/tools/registry/finance.ts`) accept any day, and `openRepairJob` does not gate service work by the window. The documented "due window gates the clock" behavior is not enforced. | Gate `defer_upkeep`/`complete_upkeep`/service jobs on `dueWindowOpen` (returning a named code with the window), or document the helper as advisory. Regression: a day before `dueStartDay` must be refused or accrue nothing. |
| F4 | Medium | source-verified | `src/farmbench/engine/upkeep.ts#deferUpkeepItem` overwrites `deferredFromDay` on every call and `defer_upkeep` re-invokes it, so an agent can reset the time-weighted debt clock daily and keep `postUpkeepTimeWeightedAccrual` from ever charging the incremental debt. | Preserve the earliest stamp: `deferredFromDay: item.deferredFromDay ?? day`, and expose a deferral count. Regression: defer on days 1 and 10; weighted points must use day 1. |
| F5 | Low | source-verified | `src/farmbench/engine/shop.ts#openRepairJob` computes `partsInStock` after refusing `onHandParts < 1`, so `partsStatus: 'ordered'` is unreachable and the downtime estimate never takes the parts-delay branch. | Delete the dead branch, or derive `partsInStock` from the real in-transit state once F1 is fixed. |
| F6 | Info | source-verified | `src/farmbench/engine/shop.ts#completeRepairJob` returns `costCents: 0` although the repair was paid at open; an agent can read it as a free repair. | Return `costCents: job.quoteCents, alreadyPaid: true`, or rename to `additionalCostCents`. |
| F7 | Info | source-verified + committed-artifact | The opening fleet's recorded resale is un-haircut while `realisticResaleValueCents` applies hours/age and the used-sale haircut, so the first repair write can lower NAV by more than the condition gain adds. `lat.md/scoring.md` documents this as a known split. | Add `navBasis: 'realistic-resale'` to the repair result and a unit test pinning the one-time drop; long term record the opening fleet on the realistic basis. |

## What held

- A first repair cannot open without an on-hand part, and the part and cash are consumed once at open.
- Completion is ready-date gated and cannot re-pay.
- The quote is anchored to the full-condition value and the gain is capped at 20 points, so repair cannot compound NAV.
- Deferred upkeep accrues a capped Night cash charge, and the time-weighted top-up is wired.
