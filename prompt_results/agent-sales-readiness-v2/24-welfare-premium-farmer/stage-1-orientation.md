# Stage 1 — Orientation

The agent needs the welfare score, the 65/50 thresholds and sale terms before marketing. **Partly works:** the score, band, multiplier and minimum-standard flag now reach `HerdObservation`, but the numeric cutoffs and the read/action tools that explain them are absent, so the agent cannot translate the band into a plan.

## What works

- `HerdObservation.welfare` (`src/farmbench/engine/observe.ts:232-237`) exposes `score`, `band`, `premiumMultiplier` and `eligible`; it is populated from `herdWelfare` in `src/farmbench/engine/observe-alerts.ts:1340-1367`. [[lat.md/tools#Observations]]
- `welfareBand` maps ≥85 excellent, ≥65 good, ≥50 acceptable, ≥30 poor, else cruel (`src/farmbench/engine/livestock-welfare.ts:55-62`); `meetsMinimumStandard` is computed against `WELFARE_MINIMUM_STANDARD = 50` (`herdWelfare:186`).
- `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts:519`) and `get_herd_status` provide deeper reads; `get_herd_status` publishes care ages and neglect reasons from `careStatus` ([[lat.md/livestock#Herds]]).

## What is broken or missing for an AI agent

- **F-03:** `WELFARE_PREMIUM_FLOOR = 65` and `WELFARE_MINIMUM_STANDARD = 50` (`livestock-welfare.ts:18,21`) are not in the observation, and no `welfareAlerts()` source with `enablingTool:'get_welfare_report'`/`husbandry_task` exists. `src/farmbench/engine/profit-opportunities.ts` never names the report tool.
- No pre-sale terms (expected `priceCentsPerHead`, processor slot availability, welfare-adjusted quote) are surfaced in the observation; the agent must call tools blind.
- **F-04:** there is no score history or decay view, so the agent cannot see that neglect is about to cross a threshold.

## How to fix

1. Add the two constants plus `meetsMinimumStandard` and `premiumMultiplier` to `Observation.welfare`, and a `welfareAlerts()` source with enabling tools.
2. Add a pre-sale `livestock_processing` opportunity with the engine quote, grade and slot fields. [[lat.md/tool-catalog#Field and animals]]
3. Persist a bounded welfare history and surface trend/decay in the herd view. [[lat.md/community-welfare#Animal care]]

## Evidence

`src/farmbench/engine/observe.ts:232-237`; `src/farmbench/engine/observe-alerts.ts:1340-1367`; `src/farmbench/engine/livestock-welfare.ts:18-24,55-62,181-197`; `src/farmbench/tools/registry/animal-care.ts:519`; `src/farmbench/engine/profit-opportunities.ts`. [[lat.md/tools#Observations]] Probe unavailable (shared-mount EIO), see folder README.
