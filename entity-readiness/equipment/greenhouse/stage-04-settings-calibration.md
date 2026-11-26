# Stage 4 — Settings and calibration

**Stage verdict: Partially functional.** `setGreenhouseClimate` writes real persisted values (`mode`, `setpointC`, `targetHumidityPct`) into `field.greenhouseClimate`, and those stored values — not a caller label — drive `advanceGreenhouseNight` and the settlement disease factor. Out-of-range/missing values fail safely with `VALIDATION_ERROR`. But the stage's irrigation and lighting/energy setpoints do not exist, and `engine/water.ts#waterSystemStatus` is absent (GH-12); the weather-blended factor shown in status is observation-only (GH-05).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Setpoints written to field seam | `greenhouse-climate.ts#setGreenhouseClimate` (`:115-124`) via `withClimate` (`:48-59`) | source-verified | Executed |
| Stored values drive night advance | `advanceGreenhouseNight` reads `climate.mode`, `setpointC`, `targetHumidityPct` (`:223-240`) | source-verified | Effective |
| Stored humidity drives disease | `agronomy.ts:995-997` calls `greenhouseDiseaseFactor(field.greenhouseClimate)` | source-verified | Effective |
| Missing setpoints default safely | `targetHumidityPct = climateTargetHumidity(state, fieldId)` (`:42-45`, default 70); handler defaults `numberArg(...,18/70)` (`greenhouse.ts:62-63`) | source-verified | Reachable |
| Out-of-range rejected | `greenhouse-climate.ts:102-114` | source-verified | Reachable |
| Current settings observable | `manage_greenhouse status` (`greenhouse.ts:118-155`); field observation (`observe-views.ts:1412-1420`) | source-verified | Observable |
| Cost observable | status publishes `diseaseFactor` but not energy cost; energy constants `CLIMATE_ENERGY_CENTS` (`:16-20`) | source-verified | Observable (partial) |
| Irrigation / lighting setpoints | absent from `setGreenhouseClimate` signature (`:93-99`) | source-verified | Exposed (GH-12) |
| `engine/water.ts#waterSystemStatus` | no such file/symbol; real helpers `water-rights.ts:1185`, `water-operations.ts:81` | source-verified | Documentation (GH-12) |
| Caller cannot declare perfect climate for free | no state/climate argument read; energy charged from `climate.mode` (`greenhouse-climate.ts:241-249`) | source-verified | Effective |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse action=climate` with `fieldId|field_id`, `mode`, `setpointC`, `targetHumidityPct` (`greenhouse.ts:56-78`); provider fallback keys include `humidityPct` (unused) and omit `verb` (GH-11).
- **Registration / availability predicate:** `registry.ts:118,380,432-441`; phase `M/A/E`; no prerequisite; dispatcher validates shape/schema at `dispatcher.ts:1156,1169`.
- **Handler:** `greenhouse.ts:62-70` defaults `setpointC = numberArg(input,'setpointC',18)` and `targetHumidityPct = numberArg(...,70)`, calls the engine with all three.
- **Engine mutation:** `greenhouse-climate.ts:93-125` validates mode ∈ enum, `Number.isFinite(setpointC) && 2 ≤ setpointC ≤ 40`, `Number.isFinite(targetHumidityPct) && 30 ≤ … ≤ 95`; patches the seam with `mode`, `setpointC`, `targetHumidityPct`.
- **Scheduler/Night caller:** `advanceGreenhouseNight` (`labor-system.ts:602`) consumes `mode` for inside temperature (`:224-228`), `setpointC` for heating/vent demand (`:181-184`, `:246-247`) and `targetHumidityPct` for humidity drift (`:230-238`). `greenhouseDiseaseFactor` (`agronomy.ts:995`) consumes stored `humidityPct`.
- **Persisted state + invariants:** `field-state.ts:47-57`; `assertGreenhouseState` bounds setpoint 2–40 and target humidity 30–95 (`invariants-extra.ts:861-868`).
- **Observation/alert:** `manage_greenhouse status` reports mode/setpoint/humidity/target/degreeHours/stickyCount/beneficialReleases/diseaseFactor (`greenhouse.ts:127-145`); `buildObservation` reports humidity/mode/setpoint only (`observe-views.ts:1412-1420`); humidity alert at `greenhouse-climate.ts:353-359`.
- **Ledger/NAV settlement:** setpoint changes post nothing; the resulting mode is charged nightly by `chargeGreenhouseEnergy` (`greenhouse-climate.ts:188-208`) at `CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay` (`:241-249`), a balanced `utilities`/`cash` posting. Protected-structure base energy posts separately via `advanceProtectedNight` (`protected-cultivation.ts:224-249`, guarded against double-posting at `greenhouse-climate.ts:256` and `automation.ts:551-560`).

## Seven gates

Exposed **partial** (irrigation/lighting setpoints absent — GH-12). Reachable **pass**. Executed **pass**. Effective **pass** (stored truth drives night and quality). Observable **partial** (settings visible; energy cost and disease pressure not in `buildObservation`). Settled **pass** (single nightly posting with duplicate guards). Repeatable **pass** (setpoints re-writable; bounds stable across ticks).

Top findings: **GH-12 (Low)**, **GH-05 (Medium)**, **GH-11 (Low)**.
