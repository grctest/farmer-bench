# Stage: upkeep debt

Design intent: `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` says deferred upkeep accrues debt with a bounded cost.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `defer_upkeep` (`src/farmbench/tools/registry/finance.ts:690`). |
| Reachable | Yes | phase `M/A/E`. |
| Executed | Yes | `deferUpkeepItem` marks the item deferred (`:719`). |
| Effective | Partial | debt raises breakdown probability via `neglectUpliftPct` but no asset haircut is applied. |
| Observable/recoverable | Yes | `debtLevels` reported (`:843`). |
| Settled/durable | Yes | `deferredFromDay` persisted (`src/farmbench/engine/upkeep.ts:155-161`). |
| Repeatable/economical | Partial | deferring is free in NAV. |

## Per-stage trace

- **Tool/schema:** `defer_upkeep` by id or category/hours/cost.
- **Engine mutation:** `deferUpkeepItem` sets `status: 'deferred'`, `deferredFromDay` (`src/farmbench/engine/upkeep.ts:155-161`).
- **Debt accrual:** `deferredDebtPoints` weekly rounded up (`:216-224`).
- **Consumers:** `neglectUpliftPct` is used by machinery breakdown probability (`src/farmbench/engine/machinery.ts:754`, `:2020`).
- **Valuation haircut:** `assetDebtHaircutPct` is defined (`src/farmbench/engine/upkeep.ts:265-269`) but has **no caller** outside the public barrels (`src/farmbench/public/engine.ts:300`, `src/farmbench/public/engine-finance.ts:253`).
- **Observation/alert:** debt levels only.
- **Ledger/NAV:** no haircut enters NAV.
- **Source symbol:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct`, `#deferUpkeepItem`.
- **Evidence class:** source-verified.

## Notes

Deferring has a real stochastic consequence (breakdown) but not the bounded valuation cost the helper models. F-M2.
