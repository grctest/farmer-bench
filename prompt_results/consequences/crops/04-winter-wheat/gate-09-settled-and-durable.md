# Gate 09 — Settled and durable — winter_wheat

Gate statement: autumn costs, summer revenue (grain and straw), inventory, receivables, liabilities, and NAV post once on opposite sides of the save boundary and survive replay.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Autumn inputs/work, year-two harvest, haul/delivery, grain + straw sales |
| Registration/availability predicate | Order-id-keyed completion; deterministic haul ids (`L-<order.id>-ELEV`); horizon guard |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `harvestToInventory` (`src/farmbench/engine/crop-completion-harvest.ts`) |
| Engine mutation | One grain lot + at most one straw lot per harvest order; one ledger memo per charge; single removal at sale |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; snapshot `(run_id, tick, state_hash)` dedup across day 365 |
| Persisted state | Ledger, inventory, receivables, liabilities, score components — diffed across the boundary in the 730-day baseline artifact |
| Observation/alert | Ticket/statement views read posted entries on the correct side |
| Recovery action | Recovery charges join the same once-only path |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#buildSettlementTicket` receipt per load/lot |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` once-only; `src/farmbench/engine/scoring.ts#computeNav` / `#scoreFarmRun` replay-identical; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass (split-year once-only; see the committed 730-day baseline in findings)
Evidence class: source-verified + committed-artifact.
