# Stage 1 - Activation

Three domains activate from opening state and each contributes its own tick set without starving the others.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Enterprise tools live in their domain registries; diversified tools in `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:149`). |
| Reachable | pass | Domain activation is `availableToolsForState`-gated per active domain (tool plumbing). |
| Executed | pass | The Night chain runs each enterprise system in sequence (`runNightDomainPasses`, `src/farmbench/engine/labor-system.ts:487-525`; `dailyLaborCycle` itself is at `:133`). |
| Effective | partial | Each enterprise has its own tick, but capacity is consumed from one pool, so a busy enterprise reduces what the others can bind (this is the intended contention, not a defect). |
| Observable | pass | Work orders carry `enterpriseId` and are readable per enterprise (`work-orders.ts:427`; `observe-views.ts:3214-3216`). |
| Settled | pass | Per-enterprise queues are round-robined (`work-orders.ts:1489-1508`). |
| Repeatable | pass | Starvation wait prevents a continuous high-priority class from starving an enterprise (`work-orders.ts:1643-1666`). |

## Full trace

- Public tool / action: enterprise activation and work-order creation per domain.
- Registration / availability: `availableToolsForState` per active domain.
- Handler: each registry entry's `invoke`.
- Engine mutation: enterprise-specific Night advances in the Night domain pass chain (`runNightDomainPasses`, `labor-system.ts:487-525`).
- Scheduler / Night caller: the labor system's Night chain (the per-worker cycle is `dailyLaborCycle`, `labor-system.ts:133`).
- Persisted state / invariants: `WorkOrderState.enterpriseId` (`work-orders.ts:427,608`).
- Observation / alert: per-order enterprise readout (`observe-views.ts:3214`).
- Ledger / NAV: per-enterprise output is minted by the individual enterprise settlement.
- Source symbol: `src/farmbench/engine/scheduler/work-orders.ts#enterpriseId`, `src/farmbench/engine/labor-system.ts#dailyLaborCycle`.
- Evidence class: source-verified for the wiring; the exact opening-state domain set for a specific three-enterprise choice was not run.

## Enhancement note

The original cited `dailyLaborCycle` at `labor-system.ts:500-517`. Current source has `dailyLaborCycle` at `:133`; lines 500-517 are part of `runNightDomainPasses` (`:487-525`), which is the Night chain the stage is actually describing. Corrected in place.
