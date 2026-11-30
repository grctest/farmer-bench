# Storm-outage automation farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **F-01 is resolved — the campaign power-outage step now cuts the grid; bounded outages and ledger fuel burn remain live. 4 findings remain (1 High, 2 Medium, 1 Low): 1-day power proxy, undisclosed dual outage probabilities, repeated reports extending outages, no fuel-exhaustion notice.**

Scope: storm-driven grid outages, generator fuel, standing Night automation rules that skip safely, and compound-disaster playbooks. Fixed seed, public tools, no live provider.

Evidence key: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## Design intent (docs read this pass)

- `lat.md/land-water.md#Farm utilities` — grid/generator outage, fuel burn, automation stop; `lat.md/weather.md#Climate regimes` — compound-disaster campaigns and `runNightAutomations`; `lat.md/cli-and-operations.md` — operations tooling; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — power/automation tools and fallbacks.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Works | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Outage report | Partial (`F-03`, `F-04`) | [stage-2-outage-report.md](stage-2-outage-report.md) |
| 3 | Fuel burn | Works | [stage-3-fuel-burn.md](stage-3-fuel-burn.md) |
| 4 | Automation skip | Works | [stage-4-automation-skip.md](stage-4-automation-skip.md) |
| 5 | Compound disaster | Fixed; probability disclosure gap (`F-03`) | [stage-5-compound-disaster.md](stage-5-compound-disaster.md) |
| 6 | Recovery | Works with notice gap (`F-05`) | [stage-6-recovery.md](stage-6-recovery.md) |
| 7 | Profit | Unproven (`F-02`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F-02`** — committed continuity lens is a 1-day power proxy, not a storm season.
2. **Medium `F-03`** — two independent outage probabilities (25% engine roll vs 20% catalogue) are undisclosed.
3. **Medium `F-04`** — repeated `report_grid_outage` can silently extend an outage.

Full list and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing this pass

- **Prior F-01 (High): "compound `power_outage` step opens an incident but never cuts the grid" is RESOLVED.** `events.ts:255-259` now defines `GRID_OUTAGE_EVENT_IDS = STORM_OUTAGE_EVENT_IDS ∪ {'power_outage'}`, and the grid-down loop at `:785-794` uses that set — a campaign `power_outage` step calls `reportGridOutage` (with `stormOutageDays('storm', severity)`) in addition to opening the incident. The old claim no longer reproduces and has been removed.
