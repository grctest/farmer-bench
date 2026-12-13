# Stage: upkeep debt

Design intent: `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` says `applyUpkeepDeferredAccrual` posts the debt accrual (100 cents per debt point per week) and deferred upkeep carries a bounded cost. The prompt asks that `deferUpkeepItem` and `assetDebtHaircutPct` haircut value while a job is outstanding.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `defer_upkeep` tool (`src/farmbench/tools/registry/finance.ts`). |
| Reachable | Yes | phase `M/A/E`. |
| Executed | Yes | `deferUpkeepItem` marks the item deferred (`src/farmbench/engine/upkeep.ts:155-161`). |
| Effective | Partial | debt raises breakdown probability via `neglectUpliftPct` and accrues a cash posting, but no asset valuation haircut is applied. |
| Observable/recoverable | Yes | debt levels are reported by the upkeep status readout. |
| Settled/durable | Yes | `deferredFromDay` persisted (`:155-161`). |
| Repeatable/economical | Partial | deferring is free in asset NAV. |

## Per-stage trace

- **Tool/schema:** `defer_upkeep` by id or category/hours/cost.
- **Engine mutation:** `deferUpkeepItem` sets `status: 'deferred'`, `deferredFromDay` (`src/farmbench/engine/upkeep.ts:155-161`); `completeUpkeepItem` clears the clock (`:164-167`).
- **Debt accrual:** `applyUpkeepDeferredAccrual` debits `repairs` / credits `cash` and emits `UPKEEP_DEBT_ACCRUAL` (`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`).
- **Probability consumers:** `neglectUpliftPct` is used by breakdown hazard paths (`src/farmbench/engine/upkeep.ts:248-259`).
- **Valuation haircut:** `assetDebtHaircutPct` is defined (0.1%/point, capped at 30%) at `src/farmbench/engine/upkeep.ts:262-269` but has **no caller** outside the public barrels (`src/farmbench/public/engine.ts:302`, `src/farmbench/public/engine-finance.ts:253`).
- **Observation/alert:** debt levels only.
- **Ledger/NAV:** no haircut enters NAV.
- **Source symbol:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct`, `#deferUpkeepItem`.
- **Evidence class:** source-verified.

## Notes

Deferring has a real stochastic consequence (breakdown) and a cash accrual, but not the bounded valuation cost the helper models. F-M2.
