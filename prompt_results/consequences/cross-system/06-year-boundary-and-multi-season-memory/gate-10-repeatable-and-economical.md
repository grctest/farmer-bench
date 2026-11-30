# Gate 10 — Repeatable and economical

Gate 10 requires that a 730-day continuation reaches terminal state without harness faults with support cost reported separately.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late-season plant/spray/harvest, borrow/spend, treat/move livestock, contract/default, store lots via public tools | src/farmbench/tools/registry-work-orders.ts; src/farmbench/tools/livestock/registry-livestock.ts; src/farmbench/tools/registry/storage.ts |
| Registration/availability predicate | Tool schemas and phase/day availability; validity gates before settlement | src/farmbench/engine/facade.ts#endPhase; src/farmbench/validity/gates.ts#validityReleaseReport |
| Handler | Soil, perennial, disease, finance, marketing, and community handlers stamp legacy fields | src/farmbench/engine/soil.ts#advanceWeedSeedbank; src/farmbench/engine/perennial-blocks.ts#establishBlock; src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation |
| Engine mutation | Seedbank/carryover/compaction, block age/yield, episode/disease, debt/standing stamps with absolute ordinals | src/farmbench/engine/state/field-state.ts#FieldState; src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState; src/farmbench/engine/state/herd-state.ts#HerdState |
| Scheduler/Night caller | Canonical tick order advances soil, disease, finance sweeps, collections, and persistence | src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER; src/farmbench/engine/systems.ts#createStandardSystems |
| Persisted state | Legacy fields: seedbank, compaction, block age/history, episode, lot grade, payables, standing | src/farmbench/engine/state/field-state.ts#FieldState; src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS; src/farmbench/engine/state/storage-state.ts#InventoryLotState |
| Observation/alert | Year-stamped notices, perennial payback alerts, deadlines, enabling tools | src/farmbench/engine/state/record-state.ts#NoticeState; src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts; src/farmbench/engine/observe.ts#buildObservation |
| Recovery action | Paid cover-crop/ripping, pruning, repayment, treatment, cleanout, right purchase | src/farmbench/engine/perennial-blocks.ts#recordBlockYield; src/farmbench/engine/credit.ts#applyOverdraftDistress; src/farmbench/engine/community.ts#adjustNeighbourStanding |
| Buyer/disposal gate | Next-year grading, buyer standing, and refusal read carried truth | src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/buyer-standing.ts#buyerStandingKey; src/farmbench/engine/yield.ts#soilMemoryYieldFactor |
| Ledger/NAV settlement | Payables, receivables, fines, NAV post once across snapshots, replay, terminal payout | src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/scoring.ts#terminalSettlementPayout; src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl |

Verdict: Partially functional

Evidence class: source-verified

## Notes

Source-only: no runtime probe. Clock, soil, perennial, disease, debt, standing, settlement, and snapshot seams are verified; herd-replacement carryover and advisory-vs-mutation wording are recorded as gaps.
