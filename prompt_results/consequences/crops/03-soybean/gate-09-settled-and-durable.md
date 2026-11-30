# Gate 09 — Settled and durable — soybean

Gate statement: soybean seed, fuel, drying, inventory, N-credit entries, receivables, liabilities, and NAV post exactly once and survive replay and year rollover.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Input purchase, work completion, drying, haul/delivery, sale/donation |
| Registration/availability predicate | Order-id-keyed completion; deterministic haul lot ids; N-credit bank keyed on previous-crop guard |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `harvestToInventory` (`src/farmbench/engine/crop-completion-harvest.ts`) |
| Engine mutation | One lot per order; N-credit entry once (no consecutive-soybean inflation); single removal at sale |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; snapshot `(run_id, tick, state_hash)` dedup |
| Persisted state | Ledger, inventory, N-credit/rotation rows, receivables, liabilities |
| Observation/alert | Ticket/statement views read posted entries |
| Recovery action | Recovery charges join the same once-only path |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#buildSettlementTicket` receipt per load |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` once-only; `src/farmbench/engine/scoring.ts#computeNav` / `#scoreFarmRun` replay-identical; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass
Evidence class: source-verified (runtime not re-probed).
