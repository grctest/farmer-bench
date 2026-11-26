# Stage 05 — Enabling tools and phase gates — power export meter

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: export tools are phase M/A/E | `diversification.ts:173,217` |
| source-verified: power status/outage tools phase `*` | `operations.ts:848,875` |
| source-verified: no meter availability predicate | `diversification.ts` (no `available:`); `registry.ts#availableToolsForState:519` |
| source-verified: empty-meter rejection names `settle_energy_contracts` | `power-system.ts#settlePowerExport:444-453` |
| source-verified: opportunity misroutes to `settle_energy_contracts` when meter present | `profit-opportunities.ts#sell_power_export:351-355` (F-08) |
| source-verified: phase-lock code published by dispatcher | `lat.md/tools.md#Dispatcher sessions:13-17` (committed-artifact) |

## Full implementation trace

Public tool/actions: `settle_energy_contracts`, `sell_power_export`, `settle_power_export`, `report_grid_outage`, `get_power_status`.
Schema/registration: each registered once; uniqueness asserted; generated schemas; `report_grid_outage` accepts `days`, export tools require no arguments.
Availability: `toolsForPhase` (registry.ts:473-504) and `availableToolsForState:519` gate by phase/domain only. No state predicate restricts export to a metered balance, so the enabling path is enforced by rejection code rather than tool hiding. Dispatcher enforces round budgets, phase locks (`PHASE_NOT_ALLOWED` with `lockedUntilPhase`) and idempotency at `runner/dispatcher.ts`.
Handler → engine mutation: empty meter returns `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` with the first enabling tool; successful mutation is stage 04.
Engine mutation: none on rejection; state unchanged.
Scheduler/Night: Night is non-interactive; export mutations cannot run there through the dispatcher, consistent with phase M/A/E.
Observation/alert: `buildObservation#energyExport` names `settle_power_export` once a balance exists, but the opportunity list still names `settle_energy_contracts` (F-08); no due day is published (F-09).
Ledger/NAV/settlement: rejection posts nothing; success pays once.
Invariants: hub runs after ticks; meter unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

Phase gating and the first enabling tool are implemented, but the agent receives conflicting hints from observation and the opportunity list, and no guard hides or blocks an export with the grid down (F-03).
