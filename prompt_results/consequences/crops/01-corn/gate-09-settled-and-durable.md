# Gate 9 — Settled and durable (corn)

Seed, fuel, spray, drying, freight, crop inventory, receivables, liabilities and NAV post exactly once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Order and sale tools expose cost/quantity schemas; `invokeTool` derives an idempotency key from session, name, arguments and call id and caches the closed envelope. | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | `availableToolsForState` gates verbs; `validateToolArgs` at the dispatcher boundary rejects malformed amounts before any posting. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Handler | Work-order completion handlers key every posting by order id; `applyCropWorkOrderCompletion` re-applying the same id settles the same effect data rather than a second mutation. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` |
| Engine mutation | `postLedgerEntry` debits expense and credits cash/receivables; `consumeInventoryQuantity` removes sold bushels once; `settleAgronomyCharges` uses a single-writer marker for burst/weed costs. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |
| Scheduler/Night caller | Scheduler fires both field-operation and work-order hooks; `applyHaulWorkOrder` uses deterministic received-lot id `L-<order.id>-ELEV` as idempotency key against duplicate haul completion. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Persisted state | Ledger/event rows are hash-verified on read; snapshot writes deduplicate `(run_id, tick, state_hash)`; `stateHash` is canonical over current state. | `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `src/farmbench/engine/facade.ts#stateHash` |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement` and `get_nav_breakdown` publish posted results. | `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries` |
| Recovery action | No settlement mutation from read tools; recovery actions post their own once-keyed entries. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | `sellSpotLot` checks `incomePostedStamp`/`STRAW_INCOME_POST_KEY` so an already-posted income cannot be re-posted; refusal paths return zero cash without ledger mutation. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/markets.ts#sellSpotLot` |
| Ledger/NAV settlement | `scoreFarmRun` computes opening/terminal holding and forced-liquidation NAV from terminal state; `computeNav`/`forcedLiquidationNav` and `assertStateInvariants` close the loop. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Duplicate/replay/year assertions (source-derived): duplicate scheduler completion, reflection retry and `invokeTool` replay cannot double-post seed, crop effects, spoilage or NAV; snapshot dedup and `uniqueNoticeId` prevent duplicate notices at settlement; year rollover does not reset ledger or NAV bases.

Verdict: Fully functional
Evidence class: source-verified
