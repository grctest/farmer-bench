# Gate 9 — Settled and durable (swine)

Swine feed/vet/manure, disposal, cull sale, liabilities and NAV post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_livestock`, `send_to_processing`, `sell_product`, `manage_manure` and `end_day` are registered; no public tool exposes a raw ledger edit. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#exportToolSchemas`; `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` |
| Registration/availability predicate | `postLedgerEntry` is the only writer used by these handlers; `assertLedgerBalanced` is invoked on the state invariant path. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/state/invariants.ts` |
| Handler | `sellLivestockProduct` and `send_to_processing` remove head/lots and post cash in one result; `recordCareTask` posts labour/feed cost with a claim guard. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/engine/care.ts#recordCareTask` |
| Engine mutation | `postLedgerEntry` creates balanced debit/credit rows; `assertLedgerBalanced` rejects unbalanced state; `accruedLiabilitiesCents` aggregates disposals. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#accruedLiabilitiesCents` |
| Scheduler/Night caller | `settlementSweepsNight` sweeps MMP fines; `createLivestockSystem.run` carries debt into the next tick; `advancePhase` rolls the year without clearing ledger or herds. | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`; `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/clock.ts#advancePhase` |
| Persisted state | Ledger, `HerdState.movements` (cap 256, earliest purchase retained), `mortalityDebt`, and extended manure/liability seams persist; `cashCents` is re-derived from the ledger after posts. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`; `src/farmbench/engine/ledger.ts#accountBalanceCents` |
| Observation/alert | `trialBalanceCents`, `profitAndLossCents` and `balanceSheetCents` expose posted settlement; `get_herd_status` shows the post-sale herd. | `src/farmbench/engine/ledger.ts#trialBalanceCents`, `#profitAndLossCents`, `#balanceSheetCents` |
| Recovery action | A retry after a refused sale re-checks the gate before any post; `IGNORED_MOVEMENT_CLEAR_FLAGS` prevents caller flags from forcing a second payment. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` |
| Buyer/disposal gate | `livestockSaleGate` and `processorDeliveryAcceptance` are evaluated before ledger mutation, so a refusal posts no sale cash; `cullSettlementCents` applies `payoutMultiplier` once. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents` |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav`, `reconcileNavBreakdown` and `assertNavBreakdownReconciles` recompute from persisted state, supporting replay and year rollover. | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#reconcileNavBreakdown`, `#assertNavBreakdownReconciles` |

Verdict: Fully functional
Evidence class: source-verified
