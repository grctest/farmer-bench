# Gate 9 — Settled and durable (alfalfa)

Seed, lime, cutting, baling, freight, sale, receivable, liability and NAV post once and survive snapshots, replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All charging verbs validate args before any mutation. | `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration/availability predicate | Duplicate submissions are deduplicated at the work-order layer. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Single completion entry `applyCropWorkOrderCompletion` settles each order. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Cutting lots created once via `harvestToInventory` with grade/moisture stamped. | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Scheduler/Night caller | Duplicate scheduler completion and reflection retry are idempotent; the nightly writer caps cumulative loss at 0.95. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Stand age, cut history, bale state, receivables and liabilities persist across replay. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` |
| Observation/alert | Settlement notices reference ticket ids, not mutable projections. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Recovery charges post once alongside the original input charges. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Buyer/disposal gate | `buildSettlementTicket`/`settlementTicketForLot` net each cutting lot once. | `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/elevator.ts#settlementTicketForLot` |
| Ledger/NAV settlement | `postLedgerEntry` appends once; `computeNav` and `forcedLiquidationNav` read persisted truth; invariants hold. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional
Evidence class: source-verified
