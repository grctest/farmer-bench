# Stage 1 — Orientation

**Prompt requirement:** can the agent see mite load, season and treatment windows via `get_bee_treatment_guard`, `get_apiary_quality` and alerts?

## What works

- `get_bee_treatment_guard` now reads live apiary state: by `colonyId` (or first honey-bearing colony), returning `miteLevel`, `healthPct`, `honeyKg`, `supersOn`, `condemns`, `inWithdrawal`, `withdrawalDaysRemaining`, `standingHit` and an enabling tool (`src/farmbench/tools/livestock/bees.ts:14-77`). This resolves the prior stateless `supersOn` echo.
- `supersOn`, `colonyId` and `hiveId` are expressible in the closed fallback schema (`tools/input-schema-fallbacks.ts:61-62,367-368`; per-tool keys in `input-schema-fallbacks.json`), so the guard is callable by a native tool caller.
- `get_apiary_quality` returns `miteLevel`, `healthPct`, `honeyWithdrawalActive`, `honeyWithdrawalUntilTick`, `queenStatus`, `beeFeedTicksRemaining`, `honeyGrade`, `winterRisk` (`src/farmbench/tools/registry/foundation.ts:536-586`).
- `buildObservation.ApiaryObservation` adds `varroaSeasonFactor` and `withdrawalActive` (`observe.ts:264-293`; `observe-views.ts:1450-1502`), giving a numeric season signal (read-only probe: 0.081 day 1, 1.0 day 190, 0.082 day 365).
- `apiaryAlerts` fires `apiary:mite` when `miteLevel > WINTER_RISK_MITE_THRESHOLD (0.25)` **or** `varroaSeason >= 0.7`, naming `manage_bees action:treat` and the damage gate (`bees.ts:636-645`), plus `apiary:withdrawal` (`:683-693`). This is forward-looking rather than after-the-fact.

## What is broken / missing for an AI agent

- No `miteTrend` / `predictedThresholdDay` is published: the agent sees today's load and a season factor but not when the 0.5 damage gate will be crossed, so timing a single dose requires mental integration of the curve.
- `get_apiary_quality` omits `varroaSeasonFactor` even though observation has it; agents using the named quality tool cannot see the brood-season band.
- `apiary:mite` is emitted daily while the season band is ≥0.7 regardless of whether treatment is active; there is no `treatmentWindowOpen`/`withdrawalDaysRemaining` in the alert to schedule around.

## How to fix

1. Add `miteGrowthPerDay`, `varroaSeason`, `predictedAlertDay` and `treatmentWindowOpen` to `ApiaryObservation` and `apiaryQuality()`, derived from the same `varroaSeasonFactor` and catalog treatment days.
2. Change `apiary:mite` to include explicit `colonyId`/`inventoryLotId`, and suppress it while a treatment is active.
