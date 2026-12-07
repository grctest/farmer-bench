# Stage 8 — Profit and repeatability

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `get_profit_levers`, `get_observation`, `get_farm_score` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |
| Reachable | Pass | read paths | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pass | enterprise budget aggregates ledger-settled bunch revenue and costs | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget:582` |
| Effective | Partial | no separate flower NAV line; flower lots fold into generic inventory | `src/farmbench/engine/state/nav.ts#detailedNavSync`, `src/farmbench/engine/scoring.ts#navCore` |
| Observable/recoverable | Pass | margin, cull share and enabling tools published | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` |
| Settled/durable | Partial | ledger posts once per cut; NAV slice absent | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Repeatable/economical | Not verifiable | no fixed-seed 365-day probe authorized | — |

## Trace
- **Tool/schema:** observation and profit-lever tools.
- **Registration/availability:** all read tools available.
- **Handler:** budget/observation builders.
- **Engine mutation:** none; reads ledger and inventory.
- **Scheduler/Night caller:** Night posts cooler energy/handling and flower decay.
- **Persisted state/invariants:** ledger balances, scored NAV includes flower lots inside `inventory`.
- **Observation/alert:** flower enterprise margin view.
- **Ledger/NAV:** flower revenue/cost reconcile in the enterprise budget, but NAV has no flower slice (FF-01).
- **Source symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`.

## Stage verdict
**Not verifiable (economics).** Source supports a second cycle (repeat cuts + year-boundary reset), and the enterprise budget reconciles flower revenue and cost. Profitability is unproven: catalog prices are estimate/low and no probe was run. Technical support is partially functional due to the missing flower NAV line.
