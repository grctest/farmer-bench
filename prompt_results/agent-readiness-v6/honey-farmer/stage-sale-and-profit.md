# Stage 6 — Sale and profit

Tools: `sell_product` for `honey_extracted` through `marketsToolEntries`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `marketsToolEntries` (`tools/registry/markets.ts:256`); `sellLivestockProduct` (`registry-livestock-sales.ts:401`) |
| Reachable | PASS | Buyer standing / channel capacity gates |
| Executed | PASS (source) | Sale handler applies state-owned honey grade (`registry-livestock-sales.ts:552-573`) |
| Effective | PASS | Suspended standing blocks sale; caller grade cannot upgrade (`registry-livestock-sales.ts:956,983`) |
| Observable | PASS | Buyer standing and channel terms |
| Settled/durable | PASS | `postLedgerEntry` (`engine/ledger.ts:147`); NAV `scoreFarmRun` (`engine/scoring.ts:1028`) |
| Repeatable/economical | NOT VERIFIED | HNY-01: no fixed-seed apiary-only margin |

## Trace
- Tool/schema: spot/auction/processor channels via `sell_product`.
- Registration/availability: `marketsToolEntries`.
- Handler: `sellLivestockProduct`.
- Engine mutation: lot removal; cash/receivable.
- Scheduler/Night caller: market tick.
- Persisted state/invariants: lot ids unique; `assertApiaryContracts`.
- Observation/alert: oversupply via `resolveHoneyOversupply` (`engine/bees.ts:507`); `apiarySaleBlocked` (`engine/food-safety.ts:954`).
- Ledger/NAV: one-time cash/receivable/NAV settlement.
- Evidence class: source-verified for gates; economic result unproven.
- HNY-01: no committed fixed-seed apiary-only year reconciling feed, treatment, extraction, storage and contract costs against honey revenue.
