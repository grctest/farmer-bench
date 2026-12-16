# Stage 12 - Profit, invariants and repeatability

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | source-verified | pass |
| Reachable | `createRun` resolves config before opening state | source-verified | pass |
| Executed | Livestock and finance systems are in `CANONICAL_SYSTEM_ORDER` | source-verified | pass |
| Effective | Batch, receivable and NAV survive a tick | not re-probed | unproven |
| Observable | Dual-basis NAV breakdown | source-verified | pass |
| Settled | `reconcileNavBreakdown` keeps parts == whole | source-verified | pass |
| Repeatable | Second batch is supported; a fixed-seed broiler year was not run | not re-probed | unproven |

**Verdict.** **Not verifiable** from source for economic viability. Technical plumbing exists; no fixed-seed broiler year was executed, and the committed reference year is unprofitable on all seeds (committed-artifact).
