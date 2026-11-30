# Gate 9 — Settled and durable

Seed, N (with no credit), hive, fuel, drying, inventory, receivables and liabilities for canola must post once and survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Plant, spray, hive, storage and sale orders each carry idempotency through the dispatcher | `tools/registry.ts#TOOL_REGISTRY`, `runner/dispatcher.ts#invokeTool` |
| Registration/availability predicate | Duplicate completion and reflection-retry guards key on order id and completion stamp | `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Handler | Harvest completion stamps the lot once; `harvestToInventory` mints exactly one lot | `engine/harvest.ts#harvestToInventory`, `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | 60 bu/ac ceiling scaled by the 0.65 stand and loss stack; bushel unit preserved end to end | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `catalog/data/crops/canola.json` |
| Scheduler/Night caller | Night passes degrade and shrink lots without double-posting cash or inventory | `engine/tick.ts#runTick`, `engine/market-system.ts` |
| Persisted state | Lots, receivables, liabilities and `fieldHistory` survive tick, phase and year boundaries | `engine/state/storage-state.ts`, `engine/state/field-state.ts` |
| Observation/alert | Settlement ticket and NAV breakdown expose the posted amounts for audit | `engine/elevator.ts#buildSettlementTicket`, `engine/observe.ts#buildObservation` |
| Recovery action | Charged recoveries post as separate ledger lines; never as edits to settled lots | `engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | Ticket is fail-closed on missing grade/moisture/identity truth | `engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | Single `postLedgerEntry` per economic event; `computeNav` and `scoreFarmRun` read persisted state | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `engine/scoring.ts#scoreFarmRun` |

Durability is source-verified: no silent-reset writer clears failed canola stands, seedbank, pathogen pressure, lot moisture/grade or receivables at day 365/730, and `assertStateInvariants` re-runs on persisted reads (`engine/state/invariants.ts#assertStateInvariants`).

Verdict: Fully functional. Evidence class: source-verified.
