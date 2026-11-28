# Upkeep debt

**Docs:** `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/machinery-labor.md#Acquisition and auctions`. **Source:** `engine/upkeep.ts#assetDebtHaircutPct:265`, `engine/upkeep.ts#deferUpkeepItem:155`, `engine/finance-upkeep.ts#applyUpkeepDeferredAccrual:13`, `engine/finance/obligations-night.ts:544`. Evidence `S`,`R`.

## Intended behaviour

Deferring upkeep must haircut asset value while the job is outstanding, with a bounded cost.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Haircut bound | `assetDebtHaircutPct` is capped at 30% (`upkeep.ts:262-269`); probe: 1,000 debt points → 0.3, 99,999 → 0.3 `R` | guarded |
| Double deferral | `deferUpkeepItem` throws for `status:'done'` (`upkeep.ts:155-161`) `S` | guarded |
| Accrual wiring | `applyUpkeepDeferredAccrual` is called from `finance/obligations-night.ts:544` (realism-gated Night observer) `S` | guarded |
| Standard ruleset | `get_upkeep` returns only a reserve proxy in `standard`, so the haircut is cosmetic there — **F-1 (Medium, design decision)** | gap |

## Verdict

**PARTIAL** — the haircut authority and Night accrual are live, but the primary ruleset publishes only a proxy; one open Medium finding F-1.
