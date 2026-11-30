# Findings and fixes — heavy-rain crusting farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: crust → replant loop only.

## Current findings

### F1 — Medium [S][A] Profit lens is a soil/compaction proxy, with no profitable reference seed
`lensCounterfactuals['heavy-rain-crusting-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:692-697`) is a `fieldLens` over `field.compaction + soil N` (FERTILE vs DEPLETED), not a crust-rain vs no-crust-rain arm; the published artifact (`docs/reference/scripted-year-baseline.json`) carries the shared soil-lens delta and its three reference seeds are unprofitable. An agent cannot see a profit difference attributable to crusting or replant. **Fix:** add a `fieldLens` arm that holds soil/compaction constant and varies only crusting rain plus replant response, and publish a profitable seed. **Positive regression:** crust+no-replant arm NAV < crust+replant arm NAV < no-crust arm NAV. **Negative regression:** two arms with identical rain but different soil still show the old shared delta (proxy remains).

### F2 — Low [S] Rolling recovery has no upper clamp near total loss
`src/farmbench/engine/crop-operations.ts:1690-1697` computes `recoveredEmerged` with `Math.max(0.01, 1 - oldLossPct / 100)` and no cap, so a ~100% old crust loss can inflate recovered plants above `stand.targetPlantsPerAcre` (`:1703` persists it). **Fix:** clamp `recoveredEmerged` to `stand.targetPlantsPerAcre` and assert the invariant in the crop-operations suite. **Positive regression:** at 20% old loss, rolling restores exactly the pre-loss emerged population. **Negative regression:** at 100% old loss, recovered plants equal the stand target, never exceed it.

## Resolved since the prior audit

- **Former F1 — morning crust read used the night-only `field.rainMmLast48h`:** RESOLVED. `get_replant_advice` now derives `crustLoss` from `stand?.crustRain48hMm` (`src/farmbench/tools/registry/observability.ts:2584-2587`) — the same settlement derivation in `crop-zones.ts#cropWeatherStress:1491-1503` — and explicitly ignores caller-supplied `rainMmLast48h` (`:2568-2571`). The prompt's retained caveat is no longer reproducible. [S]
- **Former plant refusal of a crust-thinned stand:** RESOLVED. `registry-work-order-planting.ts:592-593` accepts `replantRecommended === true` alongside `stage === 'failed'`. [S]
- **Former run-day vs January day-of-year:** RESOLVED. `observability.ts:2581` uses `janDayOfYearFromRunDay(plantingDay)`. [S]
- **Former hard-coded loam crust curve:** RESOLVED. `crop-zones.ts#cropWeatherStress` passes `field.soil.texture`; `timing-curves.ts#crustingStandFactor` is a deprecated advisory alias with no production caller. [S]

## Verified working (not findings)

`crustingEmergenceLossFraction` (`timing-curves.ts:446-479`) and `crustRain48hMm` mutation of emerged stand (`crop-zones.ts:1491-1503`) are live; `agronomy.ts:1154,1573` persists crust telemetry; replant triggers use `janDayOfYearFromRunDay` (`timing-curves.ts#replantTriggered`); crust/replant alerts carry `enablingTool:'get_replant_advice'` (`observe-alerts.ts`); trafficability blocks work (`soil.ts#isTrafficable`). No runtime provider or artifact regeneration.
