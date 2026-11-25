# Audit index — stock-water-freezing farmer

**Verdict: Partially ready.** Freeze physics, heater purchases (herd troughs and paddocks), rotation gating and reserve reporting are all wired to real state and reachable; the remaining gaps are reactive-only freeze warnings, an unpriced `iceBreakingHoursPerDay`/head-loss channel, and no heater-vs-control profit evidence.

**Lens:** stock water freezing; trough heaters, reserve planning and rotation only (crop irrigation, ration formulation and marketing out of scope).

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Freeze fraction](stage-2-freeze-fraction.md)
- [Stage 3 — Water quality and reserves](stage-3-water-quality-and-reserves.md)
- [Stage 4 — Heated troughs](stage-4-heated-troughs.md)
- [Stage 5 — Rotation](stage-5-rotation.md)
- [Stage 6 — Alerts](stage-6-alerts.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs and symbols

- Design: `lat.md/land-water.md` (Water operations), `lat.md/nutrient-herd-detail.md` (Reserves and mortality), `lat.md/weather.md`, `lat.md/livestock-systems.md` (Housing and grazing), `lat.md/tool-domains.md`/`lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/scoring.md`.
- Source: `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`/`#reserveQualityReport`, `src/farmbench/engine/water-operations.ts#checkStockWater`/`#installTroughHeater`/`#waterOpsAlerts`, `src/farmbench/engine/grazing.ts#checkRotation`/`#paddockWaterShare`, `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd`, `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`, `src/farmbench/engine/observe.ts#buildObservation`.

## What works

- Fixed-seed probe: 67–79 days/year with tMin ≤−5 °C (73 on seed 1), so both the partial-freeze and rotation-refusal bands are reachable.
- `installTroughHeater` now writes both `waterOps.heatedTroughs` and `herd.waterQuality.heated` (`tools/registry/water-operations.ts:73-101`); the tick ORs both (`livestock-tick-helpers.ts:195-204`), so the heater is no longer notice-only.
- `checkRotation` refuses paddocks with frozen share ≥0.5 and a priced `heat_paddock_water` tool writes `waterHeated:true`; `paddockWaterShare` is now a live caller (`grazing.ts:241`, `tools/registry/housing.ts:469,500`).
- `buildObservation` publishes `frozenFraction`, `drinkableWaterL`, `drinkableSharePct`, `heaterEffective` and a `water:freeze` alert with `enablingTool`.

## What is broken / missing

1. No forecast-driven freeze alert: the alert is reactive to last night's persisted `frozenFraction`; `freezeRiskTonight` belongs to irrigation winterisation, not stock water.
2. Thirst/head losses do not re-price `herd.valueCents`, and heater spend has no NAV reconciliation line.
3. No stock-water/freeze driver or heater-vs-control counterfactual; seed 1 unprofitable.
4. `iceBreakingHoursPerDay` is produced but never consumed; the two “heated” assumptions (confined ration vs drinkable water) still disagree.
5. `waterOpsAlerts` scans only the last three checks and has no trend/escalation.
