# Stage 7 — Profit allocation

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | enterprise budget/observation/score tools | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Reachable | Pass | read tools |
| Executed | Pass | flower budget aggregates posted bunch revenue/costs by crop | `flower-enterprise.ts:559,657` |
| Effective | Partial | oilseed uses generic market/scoring; no shared per-enterprise allocation line | `src/farmbench/engine/state/nav.ts#detailedNavSync` |
| Observable/recoverable | Pass | margin/cull share per crop | `flower-enterprise.ts#flowerEnterpriseObservation` |
| Settled/durable | Partial | ledger posts; no flower NAV slice | `scoring.ts#navCore` |
| Repeatable/economical | Not verifiable | no probe | — |

## Trace
- **Tool/schema:** read tools.
- **Registration/availability:** available.
- **Handler:** budget/score.
- **Engine mutation:** none.
- **Scheduler/Night caller:** Night costs.
- **Persisted state/invariants:** ledger, inventory.
- **Observation/alert:** per-crop margin.
- **Ledger/NAV:** budget per crop; NAV no flower slice (MX-02).
- **Source symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`.

## Stage verdict
**Partially functional.** The flower budget separates flower contribution, but there is no flower NAV line to reconcile it against the oilseed block. Finding MX-02.
