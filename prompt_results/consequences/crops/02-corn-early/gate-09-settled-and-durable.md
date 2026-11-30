# Gate 09 — Settled and durable — corn_early

Gate statement: hybrid premium seed, inputs, drying, inventory, receivables, liabilities, and NAV post exactly once and survive replay and year rollover.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Input purchase (9408c/ac seed), work completion, drying, haul/delivery, sale |
| Registration/availability predicate | Order-id-keyed completion; deterministic haul lot ids |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `harvestToInventory` (`src/farmbench/engine/crop-completion-harvest.ts`) |
| Engine mutation | One `corn_early` lot per order; one ledger memo per charge; single removal at sale |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; snapshot `(run_id, tick, state_hash)` dedup |
| Persisted state | Ledger, inventory, receivables, liabilities, score components |
| Observation/alert | Ticket/statement views read posted entries |
| Recovery action | Recovery charges join the same once-only path |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#buildSettlementTicket` receipt per load |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` once-only; `src/farmbench/engine/scoring.ts#computeNav` / `#scoreFarmRun` replay-identical; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass
Evidence class: source-verified (runtime not re-probed).
