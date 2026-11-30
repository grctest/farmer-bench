# Gate 9 — Settled and durable (soybean)

Seed, N-credit entries, fuel, drying, inventory, cash, receivables and liabilities post exactly once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Order/sale/specialty tools expose cost schemas; `invokeTool` caches a closed envelope by idempotency key. | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | `validateToolArgs`/`normalizeToolArgKeys` sanitize arguments at the boundary before posting. | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Handler | Completion handlers key each posting by order id; the harvest N credit is applied once inside harvest completion and the stand is cleared so replay cannot credit twice. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-completion-harvest.ts` |
| Engine mutation | `postLedgerEntry` posts seed/input/drying/freight once; `consumeInventoryQuantity` removes sold bushels once; `applyNutrients` banks the N credit as a soil mutation with a ledger memo; haul uses deterministic `L-<order.id>-ELEV`. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Scheduler/Night caller | Scheduler fires both completion hooks; night quality/storage passes carry lot state. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Ledger/event rows hash-verified; snapshots deduplicate `(run_id, tick, state_hash)`; `stateHash` canonical. | `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `src/farmbench/engine/facade.ts#stateHash` |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown` expose posted results. | `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Recovery action | Recovery postings independently once-keyed; read tools post nothing. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | `identityPreservedSettlementCents` refuses premium when spec fails; `settledLotPriceCents` returns zero for a refusal or unpriced crop so no cash is minted. | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `scoreFarmRun`, `computeNav`, `forcedLiquidationNav`, `assertStateInvariants` close the loop across replay and rollover. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Duplicate/replay assertions (source-derived): duplicate completion, reflection retry and replay cannot double-post seed, the 40 lb/ac N credit, crop effects, spoilage or NAV. The credit's consecutive-soybean guard and stand clearing make it single-shot per crop-year.

Verdict: Fully functional
Evidence class: source-verified
