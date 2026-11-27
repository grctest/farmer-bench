# Stage 3 — Best and worst field and weather conditions

**Stage verdict:** Partially functional. Trafficability/work-window gates, seeded weather, drift geometry and observation are live and consequential (drift changes cash, standing and efficacy). But wind/rain/inversion/pollinator cuts are advisory/priced-only in standard runs, not hard refusals, and the untrafficable-field override (`trafficOverride`) is caller-controlled.

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 3.1 | Daily seeded weather (wind, humidity, precip, temperature) generated | source-verified | `engine/weather.ts#dailyWeather`, `#relativeHumidityForDay` (`lat.md/weather.md:11`) | Exposed | Pass |
| 3.2 | Field trafficability gate and reason exposed | source-verified | `soil.ts#isTrafficable`, `#soilTrafficabilityReason` (`lat.md/crops.md:11`, `weather.md:41`) | Reachable | Pass |
| 3.3 | Spray work order refuses when work window blocked (smoke/lightning/trafficability) | source-verified | `registry-work-orders.ts:214-235` (`workWindowGate`); `work-windows.ts#assessWorkWindow` | Executed | Pass |
| 3.4 | `trafficOverride` caller-controlled; prices mud wear/fuel instead of blocking | source-verified | `scheduler/work-orders.ts#WorkOrderEffectData.trafficOverride` (`lat.md/scheduler.md:11`); `machinery.ts#weatherWearMultiplier:95-118`, `#terrainFuelUplift:121-140` | Effective | Pass with economic gate |
| 3.5 | Mud ×2.5, frozen ×1.6, forced ×1.5 wear multipliers live | source-verified | `machinery.ts:79,81,89`, `#weatherWearMultiplier:95-118` | Effective | Pass |
| 3.6 | Observation discloses wind, humidity, leaf wetness, rain, work-window spray status | source-verified | `observe.ts:1395-1414` (windMs, relativeHumidityPct, workWindow.spray), `:540-555` (rainMmLast24h/48h, leafWetnessHours) | Observable | Pass |
| 3.7 | Drift deposition and setback change efficacy and complaints | source-verified | `crop-operations.ts:587-635` (driftFactor → efficacyFactor), `:749-788` (drift complaints); `weather.ts#driftDepositionFactor`, `#driftSetbackDistanceM` | Effective | Pass |
| 3.8 | High wind / rain / inversion / bloom cuts recorded as violations, not blocks | source-verified | `work-order-label-checks.ts:86-197` (warnings/violations), `:232-235` (advisory taxonomy); `registry-work-orders.ts:1108-1127` (only PHI/REI/plant-back/buffer block) | Reachable | **Fail** — SPS-60-09 |
| 3.9 | Inversion, rainfast and wind are evaluated from real weather/label | source-verified | `work-order-label-checks.ts:115-126,314-323`; `application-constraints.ts#CROP_PROTECTION_LABELS:515-588` | Executed | Pass |
| 3.10 | Trafficability blocked-field rejection is non-destructive with enabling tool | source-verified | `registry-work-orders.ts:224-234` (`enablingTool` from gate) | Observable+recoverable | Pass |

## Full end-to-end trace

**Public tool/action + exact schema.** `spray_field` (stage 2) with optional `bufferM`, `stopRule {windKphMax, rainRisk}` ticket fields and `trafficOverride` effect (`registry/field-work.ts:125`); read tools `manage_work_windows` (`work-windows.ts#workWindowToolEntries`) and `observe` expose the window/weather view. Generated schemas admit the aliases (`input-schema-fallbacks.ts`).

**Registration / availability predicate.** Registered once in `TOOL_REGISTRY`; work-window read tools are `*` phase; no opening-state gating beyond phase (`registry.ts:498-516`).

**Handler.** `spray_field.invoke` → `createSprayWorkOrder` → `createOperationWorkOrder` calls `workWindowGate(state,'spray', field.trafficable || trafficOverride)` (`registry-work-orders.ts:214-235`). `applySprayLabelChecks` derives wind mph, temperature, "hoursSinceRain", inversion and bloom from `dailyWeather` and records each label violation as a warning + compliance record (`work-order-label-checks.ts:115-197`). Only `checkStandardSprayBlocks` blocks, and only for `PHI`/`REI`/`PLANT_BACK`/`BUFFER` (`work-order-label-checks.ts:232-235`, `registry-work-orders.ts:1108-1127`).

**Engine mutation.** Completion computes drift deposition from wind/buffer geometry and folds it into `sprayCoverageEfficacy`, applies drift complaints and stop-rule breach debits (`crop-operations.ts:587-635,749-832`). Weather-driven wear/fuel multipliers are applied in the machinery Night pass (`machinery-system.ts:168-202`).

**Scheduler/Night caller.** `createMachinerySystem.run` calls `workWeatherContext` and `weatherWearMultiplier`/`terrainFuelUplift` (`machinery-system.ts:174-202`); Night work-window cache via `advanceWorkWindowNight` (`lat.md/weather.md:41`).

**Persisted state + invariants.** `trafficOverride` on `WorkOrderEffectData`; `field.sprayDamage`, `field.sprayApplications`, `field.sprayRateByProduct`, violations and notices persisted; invariants guard spray effect bounds (`invariants-foundation.ts:769-771`; `SPRAYER_BOUNDS` in `foundation-seams.ts`).

**Observation/alert.** `Observation.weather` carries wind, RH, workWindow.spray/harvest/outdoor status; per-field observation carries rain last 24/48 h and leaf wetness; `workWindowAlerts` feeds notices (`observe-alerts.ts:904` enabling `get_spray_stop_status`).

**Ledger/NAV settlement.** Drift complaints lower neighbour standing and price penalties (`community.ts#applySprayDriftComplaints` via `crop-operations.ts:749-788`); stop-rule breach posts `crop_protection` debit / `cash` credit (`:807-831`); forced work raises mud wear/fuel costs.

**Exact source symbols.** `tools/registry-work-orders.ts#createOperationWorkOrder:214`, `#createSprayWorkOrder:893`; `tools/work-order-label-checks.ts#applySprayLabelChecks:86`, `#checkZoneSprayBlocks:288`, `#checkStandardSprayBlocks:425`; `engine/machinery.ts#weatherWearMultiplier:95`, `#terrainFuelUplift:121`; `engine/crop-operations.ts:587-635,749-832`; `engine/observe.ts:1395-1414`; `engine/weather.ts#driftDepositionFactor`.

## Findings raised here
- **SPS-60-09 (Medium)** — wind/rain/inversion/pollinator cuts are advisory-only in standard runs.
- SPS-60-01 (Critical) — weather-driven wear is applied to the bound machine, not the attached sprayer (carried to stage 6).
