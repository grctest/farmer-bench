# Gate 9 — Settled and durable

Harvest labour, freight, sale, receivable, liability and NAV for pumpkin must post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Hand-pick, holding, freight and sale orders carry dispatcher idempotency | `tools/registry.ts#TOOL_REGISTRY`, `runner/dispatcher.ts#invokeTool` |
| Registration/availability predicate | Duplicate scheduler completion and reflection-retry guards key on order id and stamps | `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Handler | One lot per harvest; graded-lot stamps written once by `processHarvestLot` | `engine/harvest.ts#harvestToInventory`, `engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |
| Engine mutation | 25,000 lb/ac ceiling in pounds; traceable lot identity end to end | `catalog/data/crops/pumpkin.json`, `engine/food-safety.ts#traceabilityComplete` |
| Scheduler/Night caller | Night passes never double-mint lots, cash or NAV | `engine/tick.ts#runTick`, `engine/market-system.ts` |
| Persisted state | Lots, receivables, liabilities and labour records survive tick, phase and year boundaries | `engine/state/storage-state.ts` |
| Observation/alert | Settlement ticket and NAV breakdown expose posted amounts for audit | `engine/elevator.ts#buildSettlementTicket`, `engine/observe.ts#buildObservation` |
| Recovery action | Charged recoveries post as separate lines, never as edits to settled lots | `engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | Ticket is fail-closed on missing grade, holding or identity truth | `engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | Single posting per event; `computeNav`/`scoreFarmRun` read persisted state; invariants re-checked | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` |

Pound accounting is consistent: the 4¢/lb base and 1¢/lb `fresh_pumpkin` premium apply per lot unit, and the produce moisture profile (fruit-water 85–90%) never touches grain-drying gates, which are null for pumpkin.

Verdict: Fully functional. Evidence class: source-verified.
