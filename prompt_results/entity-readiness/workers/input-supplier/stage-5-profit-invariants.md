# Input supplier stage 8: profit, invariants and repeatability

| Item | Evidence | Class |
| --- | --- | --- |
| Reputation persisted in state | `src/farmbench/engine/state/types.ts:471` | source-verified |
| Invariant `assertReputation` | `src/farmbench/engine/state/invariants-community.ts:196` | source-verified |
| Reload/re-price parity | `src/farmbench/engine/state/invariants-standing-reload.ts:67` | source-verified |
| Once-per-order credit marker | `src/farmbench/engine/input-supplier-standing.ts:13` | source-verified |
| Order cost posted to prepaid then inventory | `src/farmbench/engine/input-market.ts:920` and `:1076` | source-verified |

## Reconciliation (source-derived)

At neutral 50 the quote multiplier is exactly 1.0. A settled order adds +1 (+2 if cost >= 50,000c) (`src/farmbench/engine/input-supplier-standing.ts:33`), which raises the score and slightly lowers future quotes; a cancellation docks -1 (`src/farmbench/engine/input-market.ts:455`). Availability is `0.8 + 0.2*(score/100)` (`src/farmbench/engine/input-market.ts:182`), i.e. 0.9 at neutral, 1.0 at 100, 0.8 at 0. No path mints cash: the order debits prepaid and credits cash, and delivery moves prepaid to inventory.

## Repeatability

The settlement marker lives in `programsState.applications`, so it survives loads and prevents double-credit across a season boundary. A second season reuses the same persisted supplier records. Second-cycle behaviour is **not re-probed**.

Verdict: **fully functional** technically; economic viability **not verifiable** from source alone.
