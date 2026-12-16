# Stage 12 - Profit, invariants and repeatability

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` all exported | source-verified | pass |
| Reachable | Canonical opening + `realism_v1` config resolves before state build (`src/farmbench/engine/facade.ts#createRun`) | source-verified | pass |
| Executed | Night finance composer and livestock/invariants passes are in `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` | source-verified | pass |
| Effective | Flock, egg lots, receivables and NAV survive a tick | not re-probed | unproven |
| Observable | `scoreFarmRun` returns dual-basis NAV breakdown | source-verified | pass |
| Settled | `reconcileNavBreakdown`/`assertNavBreakdownReconciles` keep parts summing to whole | source-verified | pass |
| Repeatable | Second cycle (molt + relight) is modelled; a fixed-seed 365-day layer run was not executed | not re-probed | unproven |

**Verdict.** **Not verifiable** from source alone for economic viability. Technical plumbing exists; no fixed-seed layer year was run, and the committed reference year is unprofitable on all three seeds (committed-artifact), so neither flock profitability nor a clean 365-day terminal state is claimed.
