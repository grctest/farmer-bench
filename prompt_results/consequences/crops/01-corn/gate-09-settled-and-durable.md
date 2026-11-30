# Gate 09 — Settled and durable — corn

Gate statement: corn seed, fuel, spray, drying, freight, inventory, receivables, liabilities, and NAV post exactly once and survive replay and year rollover.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Input purchase, work-order completion, drying service, haul/delivery, sale tools |
| Registration/availability predicate | Order-id-keyed completion (`isBoundWorkOrder` pattern); deterministic haul lot ids (`L-<order.id>-ELEV` pattern) |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; harvest `harvestToInventory` (`src/farmbench/engine/crop-completion-harvest.ts`) |
| Engine mutation | One lot per order; one ledger memo per charge; inventory removal at sale |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` Night settlement; snapshot `(run_id, tick, state_hash)` dedup on reload |
| Persisted state | Ledger, inventory, receivables, liabilities, score components |
| Observation/alert | Ticket and statement views read the same posted entries |
| Recovery action | Recovery charges join the same once-only ledger path |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#buildSettlementTicket` receipt per load; no second receipt for the same lot |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` once-only; `src/farmbench/engine/scoring.ts#computeNav` / `#scoreFarmRun` recompute identically after replay; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` guards corruption |

Verdict: Pass
Evidence class: source-verified (replay durability source-derived; runtime not re-probed).
