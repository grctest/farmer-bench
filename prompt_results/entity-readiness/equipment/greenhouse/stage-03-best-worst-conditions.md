# Stage 3 — Best and worst conditions

**Stage verdict: Partially functional.** Best (warm/humid target) and worst (humidity, cold/heat nights) are represented: night advance integrates weather, drifts humidity toward the target and charges mode-scaled energy, and `greenhouseDiseaseFactor` applies a real quality penalty above the 78 % humidity threshold. But the disease penalty reads only stored humidity — `degreeHours` and the live-weather blended factor are observation-only (GH-05) — so a cold night or heat spike cannot worsen settlement disease, and `buildObservation` omits disease pressure (GH-06).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Warm/humid/ventilated setpoints | `greenhouse-climate.ts#setGreenhouseClimate` (`:93`) with `mode`, `setpointC`, `targetHumidityPct` | source-verified | Effective |
| Disease factor rises above 78 % RH | `greenhouse-climate.ts#greenhouseDiseaseFactor` (`:128-140`), `MOLD_HUMIDITY_THRESHOLD = 78` (`:23`) | source-verified | Effective |
| Biologicals reduce disease (≤0.5) | `greenhouse-climate.ts:133` | source-verified | Effective |
| Night integrates outside temp and drifts humidity | `greenhouse-climate.ts#advanceGreenhouseNight` (`:210-255`), inside calc `:223-228`, humidity `:229-240` | source-verified | Executed |
| Overnight `degreeHours` accumulated | `greenhouse-climate.ts:253` | source-verified | Effective (GH-05) |
| Live-weather disease blend exists | `greenhouse-climate.ts#greenhouseDiseaseFactorForDay` (`:147-167`) | source-verified | Observable only (GH-05) |
| Disease reaches crop quality settlement | `engine/agronomy.ts:995-998` inside `fieldPestQuality` args | source-verified | Effective |
| Heat/cold night changes energy cost | `greenhouse-climate.ts#greenhouseEnergyFactorForDay` (`:170-185`) used at `:246-247` | source-verified | Effective |
| Alerts for humidity / overdue scout | `greenhouse-climate.ts#greenhouseAlerts` (`:338-375`) appended by `observe-views.ts:2153` | source-verified | Observable |
| `buildObservation` omits disease pressure | `observe.ts:592-596`, `observe-views.ts:1412-1420` | source-verified | Observable (GH-06) |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse` action `climate` (mode/setpointC/targetHumidityPct), action `beneficials` for biological suppression, action `status` for the weather-blended `diseaseFactor` (`greenhouse.ts:56-155`). Schema keys as in stage 2.
- **Registration / availability predicate:** single registry entry (`registry.ts:118,432-441`), phase `M/A/E`; night changes are not tool-driven but system-driven.
- **Handler:** `greenhouse.ts:56-78` (climate), `:94-117` (beneficials), `:118-155` (status publishes `greenhouseDiseaseFactorForDay(seed, day, climate)` at `:140-144`).
- **Engine mutation:** `advanceGreenhouseNight` (`greenhouse-climate.ts:210-274`) loops every field with a seam (`:217-220`), computes inside temperature from mode vs outside mean (`:222-228`), drifts humidity toward `targetHumidityPct` blended with outside RH (`:229-240`), charges energy (`:241-249`) and writes `humidityPct` + `degreeHours` via `withClimate` (`:250-254`).
- **Scheduler/Night caller:** live at `engine/labor-system.ts#runNightDomainPasses` (`:602`) from `createLaborSystem` on both owner-only (`:658-666`) and hired-crew (`:1070`) paths; owner-only farms therefore also drift humidity and pay climate energy.
- **Persisted state + invariants:** `humidityPct` bounded 0–100 and `degreeHours ≥ 0` (`invariants-extra.ts:864-868`); state survives ticks (`tick.ts:103`).
- **Observation/alert:** `greenhouseAlerts` high-humidity (`:353-359`) and scout-due (`:361-372`); status tool disease factor (`:137-144`); `buildObservation` field view shows only humidity/mode/setpoint (`observe-views.ts:1412-1420`) — no disease factor or `degreeHours` (GH-06).
- **Ledger/NAV settlement:** energy via `chargeGreenhouseEnergy` (`greenhouse-climate.ts:188-208`) posts `utilities` debit / `cash` credit and recomputes cash; skips posting when cash < cost (`:195`). Disease penalty reaches graded lot value via `agronomy.ts:995-998` → harvest/grade path.

## Seven gates

Exposed **pass**. Reachable **pass**. Executed **pass** (live night caller). Effective **partial** (humidity drives quality; `degreeHours`/weather blend do not — GH-05). Observable **partial** (alerts exist; observation omits disease pressure — GH-06). Settled **partial** (energy may be skipped on insufficient cash). Repeatable **partial** (no fault-driven worst case — GH-02).

Top findings: **GH-05 (Medium)**, **GH-06 (Medium)**, **GH-02 (High)**. Economic note: with `CLIMATE_ENERGY_CENTS.heat = 2_400` and weather factor up to 2 (`greenhouse-climate.ts:16-20,170-185`), the worst-case warm/cold cycle is expensive; profitability **not verifiable** from source.
