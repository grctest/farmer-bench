# Gate 9 — Settled and durable

Seed, N, hive, fuel, drying, inventory, cash, receivables, liabilities and NAV must post once and survive replay/year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Input purchase, `manage_bees`, field work, harvest, haul/sale tools. | `tools/registry/inputs.ts#inputsToolEntries`, `tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Inputs quote catalog prices and ETA; dispatcher gates phase/idempotency. | `tools/registry/inputs.ts`, `runner/dispatcher.ts#invokeTool` |
| Handler | Completion handlers key postings by order id so replay is single-shot. | `engine/crop-operations.ts#applyFertilizerWorkOrder`, `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | `settleCropNutrientsAtHarvest` caps export by available soil pool; `buildSettlementTicket` balances cash/inventory. | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `engine/elevator.ts#buildSettlementTicket` |
| Scheduler/Night caller | Night grain shrink posts cash-neutral value adjustments; harvest-logistics fees post once. | `engine/market-system.ts`, `engine/harvest-logistics.ts#bookCustomCrew` |
| Persisted state | `state.finance` accounts, `state.inventory`, `state.events`, `state.clock`. | `engine/state/finance-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown`. | `tools/registry/finance-tax.ts#financeTaxToolEntries`, `tools/registry/observability.ts#observabilityToolEntries` |
| Recovery action | Paid replant/drying postings are stamped so they cannot double-charge. | `engine/timing-curves.ts#replantEconomics`, `engine/crop-operations.ts#machinePhysicsForOrder` |
| Buyer/disposal gate | `saleRefusal` returns zero payable before ledger posting. | `engine/market-sale-paths.ts#settledLotPriceCents:294-311` |
| Ledger/NAV settlement | `postLedgerEntry` writes balanced entries; `scoreFarmRun` uses opening/terminal bases; invariants re-run on read. | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` |

Replay safety is source-verified: the dispatcher derives an idempotency key from session, name, arguments, phase and call id; `invokeBatch` rolls back state and transcript on first failure; snapshot writes deduplicate `(run_id, tick, state_hash)` (`persistence/snapshot-storage.ts#writeSnapshotImpl`). Pollination booking fee settlement (`settlementKind`) prevents a hired-hive cost from being charged without delivery. NAV uses terminal-basis consistency in `scoreFarmRun`, so a damaged lot's reduced value cannot be reported at opening basis.

Verdict: Fully functional. Evidence class: source-verified (replay asserted from source, not probed).
