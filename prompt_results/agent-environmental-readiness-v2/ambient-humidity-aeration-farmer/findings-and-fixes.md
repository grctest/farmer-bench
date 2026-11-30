# Findings and fixes — ambient-humidity-aeration-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### Medium — aerateGrainLot still accepts caller-supplied air [source-verified]
drying.ts#aerateGrainLot (:1234) lets the caller pass air temperature/RH that drive aerationEquilibriumMoisturePct (:644) and aeratedMoisturePct (:662), so the weather-linked equilibrium can be overridden by a favourable declaration.

**Fix:** Resolve air conditions inside aerateGrainLot from weather.ts#dailyWeather/relativeHumidityForDay for the current day and list any caller air fields under ignoredArgs.

**Positive regression:** A humid day moves grain moisture toward a humid equilibrium regardless of the caller's declared air.

**Negative regression:** A dry day moves moisture down; omitting or forging air arguments cannot produce a free drydown.

### Medium — No full-season aeration profitability evidence [source-verified]
No ambient-humidity-aeration-farmer lens exists in the runner's environmental lifecycle drivers or the published baseline reference artifact, so the season-level reward for weather-aware aeration versus wasteful dryer fuel is unproven even though the mechanics are live.

**Fix:** Add a paired cropLens on grade/NAV comparing careful aeration (dry-day fans, minimal fuel) against no-aeration and over-drying arms at the same seed.

**Positive regression:** The careful arm shows higher NAV with less fuel and no heat-damage dockage than the over-dry arm.

**Negative regression:** A no-aeration arm never gains the equilibrium benefit; the lens fails loudly on an unknown id rather than silently passing.

### Low — Drying is free without a persisted dryer [source-verified]
Where no persisted dryer asset exists, estimateDrying/dryerBatchFuelGallons can move moisture without posting fuel cash, so a farm without a dryer still gets drydown for free.

**Fix:** Require a persisted dryer asset (or post the fuel through automation-effects.ts#dryerBatchFuelGallons with an insufficient-funds gate) before estimateDrying mutates lot moisture.

**Positive regression:** A farm with no dryer cannot dry a lot until it acquires one; fuel cash is debited exactly once per batch.

**Negative regression:** A forged dryer flag cannot skirt the gate; a failed charge leaves moisture unchanged.

### Low — 24 h fan cap requires multi-call planning [source-verified]
aerateGrainLot bounds exposure at 24 h per call, so a full cure needs several calls; this is a planning/friction gap rather than a dead mechanic.

**Fix:** Document the per-call cap in the tool description and expose remaining hours-to-target in status so the agent can plan repeated calls.

**Positive regression:** Status reports remaining aeration hours; repeated calls converge to the daily equilibrium.

**Negative regression:** A single call never exceeds the cap; a repeated call on an already-equilibrated lot is a no-op with no extra fan cost.

## Resolved since the prior audit

- **Evening moisture hint — RESOLVED.** drying.ts#aeratedMoisturePct (:662) and weather.ts#relativeHumidityForDay (:429) now derive moisture from daily weather; the old hint-only path is gone. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- drying.ts#aerationEquilibriumMoisturePct (:644), #aeratedMoisturePct (:662), #estimateDrying (:132), #aerateGrainLot (:1234), #heatDamageShare (:1059) **[source-verified]**
- weather.ts#relativeHumidityForDay (:429), #dailyWeather; drying.ts#MAX_DRYING_AIR_TEMP_C=60 (:1036) **[source-verified]**
- automation-effects.ts#dryerBatchFuelGallons (:400-452) **[source-verified]**
- storage-logistics.ts and observe-alerts.ts (weather-linked moisture/alerts) **[source-verified]**

