# Gate 9 — Settled and durable (corn_early)

Hybrid premium seed, inputs, drying, inventory, receivables, liabilities and NAV post once and survive replay/year rollover, including under alias normalization.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Order/sale tools expose cost schemas; `invokeTool` caches a closed envelope against an idempotency key. | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | `validateToolArgs`/`normalizeToolArgKeys` sanitize arguments at the boundary before posting. | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Handler | Completion handlers key each posting by order id; IP settlement keys by contract/document state. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Engine mutation | `postLedgerEntry` debits seed (9,408¢/ac) and credits cash once; `consumeInventoryQuantity` removes hybrid bushels once; `#buildSettlementTicket` uses `L-<order.id>-ELEV` idempotency. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` |
| Scheduler/Night caller | Scheduler fires both completion hooks; night IP/quality passes carry hybrid lot state forward. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Ledger/event rows hash-verified; snapshots deduplicate `(run_id, tick, state_hash)`; `stateHash` canonical over current state. | `src/farmbench/persistence/snapshot-storage.ts#readLedgerRows`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `src/farmbench/engine/facade.ts#stateHash` |
| Observation/alert | `get_balance_sheet`, `get_nav_breakdown` expose posted hybrid results. | `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Recovery action | Recovery postings are independently once-keyed; no read tool posts. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | `identityPreservedSettlementCents` refuses IP premium when identity gates fail, posting commodity/feed value instead of minting premium cash. | `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `scoreFarmRun`, `computeNav`, `forcedLiquidationNav` and `assertStateInvariants` close the loop across replay and rollover. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Duplicate/replay assertions (source-derived): duplicate completion, reflection retry and replay cannot double-post the cheaper hybrid seed, crop effects, spoilage or NAV. The seed-SKU normalization at `isApprovedSeedSku` is a read-only identity check and does not create a settlement entry on its own.

Verdict: Fully functional
Evidence class: source-verified
