# Stage 8 — Profit and repeatability

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | enterprise observation/budget tools | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| Reachable | Pass | read paths |
| Executed | Pass | aggregates ledger bunch revenue and costs | `flower-enterprise.ts:582-700` |
| Effective | Partial | no per-enterprise NAV line to reconcile low vs high input | `src/farmbench/engine/state/nav.ts#detailedNavSync` |
| Observable/recoverable | Pass | margin, cull share, enabling tools | `flower-enterprise.ts#flowerEnterpriseObservation` |
| Settled/durable | Partial | ledger posts; NAV slice absent |
| Repeatable/economical | Not verifiable | no 365-day probe | — |

## Trace
- **Tool/schema:** observation/profit-lever tools.
- **Registration/availability:** read tools.
- **Handler:** budget/observation.
- **Engine mutation:** none.
- **Scheduler/Night caller:** Night costs.
- **Persisted state/invariants:** ledger, inventory.
- **Observation/alert:** margin view.
- **Ledger/NAV:** budget reconciles; NAV has no flowers line.
- **Source symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`.

## Stage verdict
**Not verifiable (economics).** Repeatability is source-supported (repeat cuts, year reset), but profit for the low-input strategy and the margin comparison are unproven.
