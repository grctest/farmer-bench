# Stage 8 — Profit and payback

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | enterprise budget/observation/score tools | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Reachable | Pass | read tools |
| Executed | Pass | budget aggregates posted costs/revenue | `flower-enterprise.ts:582-700` |
| Effective | Partial | no separate flower NAV line, so structure capital payback is not isolated | `src/farmbench/engine/state/nav.ts#detailedNavSync` |
| Observable/recoverable | Pass | margin/cull share | `flower-enterprise.ts#flowerEnterpriseObservation` |
| Settled/durable | Partial | ledger posts; NAV slice absent |
| Repeatable/economical | Not verifiable | no probe; capital-heavy | `FLOWER_COOLER_CAPITAL_CENTS = 400_000` |

## Trace
- **Tool/schema:** read tools.
- **Registration/availability:** available.
- **Handler:** budget/score builders.
- **Engine mutation:** none.
- **Scheduler/Night caller:** Night energy/handling.
- **Persisted state/invariants:** ledger, structures.
- **Observation/alert:** margin view.
- **Ledger/NAV:** budget reconciles; NAV no flower slice (HI-04).
- **Source symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`.

## Stage verdict
**Not verifiable (economics).** Payback on cooler + structure + transplants + pollination cannot be claimed from source; no 365-day probe was run.
