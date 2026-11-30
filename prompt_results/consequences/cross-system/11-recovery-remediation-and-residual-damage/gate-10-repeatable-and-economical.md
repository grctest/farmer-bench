# Gate 10 — Repeatable and economical

A second cycle reaches terminal state without harness faults; support-cost evidence stays separate from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second cycle | repeat recovery without fault | src/farmbench/engine/scheduler/index.ts#runScheduler |
| Harness safety | retries fail safely | src/farmbench/runner/dispatcher.ts#invokeTool |
| Support split | support cost separate ledger | src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS |
| Replay proof | replay reproduces settlement | src/farmbench/engine/facade.ts#stateHash |
| Invariant proof | invariants hold cycle two | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Bounded cure | cure stays bounded on repeat | src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy |
| Bounded dry | drying stays bounded on repeat | src/farmbench/engine/drying.ts#estimateDrying |
| Bounded repair | repair stays bounded on repeat | src/farmbench/engine/machinery.ts#repairMachine |
| NAV durable | NAV stable across replay | src/farmbench/engine/scoring.ts#computeNav |
| Terminal state | run ends without harness fault | src/farmbench/engine/scheduler/index.ts#runScheduler |

Verdict: Pass

Evidence class: source-verified
