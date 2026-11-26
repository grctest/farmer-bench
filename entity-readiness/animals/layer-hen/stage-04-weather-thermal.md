# Stage 4 — Weather and thermal conditions, good and bad

**Stage verdict: Partially functional.** Seeded daily temperature/humidity reach the tick and the observation; thermal load changes intake, health and mortality; photoperiod/molt production factors are real state. Two gaps: the heat-intake discipline is opt-in via a management seam (LH-07), and there is no explicit upstream **heat-window alert for a herd** — the agent sees current-day `heatDanger`/THI and a generic field forecast (LH-07). Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `dailyWeather` reaches the tick via one regime-aware source | source-verified | `livestock.ts:366-374` (`weatherForRunDay`); `weather.ts#weatherForRunDay`, `#dailyWeather` | pass |
| Thermal-stress factor consumed by `advanceHerdForTick` | source-verified | `livestock-tick.ts:727-743` (`thermalReserveForHerd`), `1080-1085` (stressLoad), `1021` (thermalMortality) | pass |
| Hot spell reduces intake and egg output, raises mortality | source-verified | `livestock-ration.ts:727-731`; `livestock-husbandry.ts:410-427`; `livestock-tick-helpers.ts:435-446` | partial (managed only) |
| `buildObservation` tells agent a heat window is coming | source-verified | `observe-views.ts:1610-1633` (current heatDanger/THI), `:1477-1507` (field forecast); `observe-alerts.ts:760+` (no herd heat-window alert) | **partial (LH-07)** |
| Seasonality via `layerFeedIndex` | source-verified | `livestock-ration.ts:882-891` + test-only callers | **fail live (LH-06)** |
| `layerProductionFactor` photoperiod + molt is real state | source-verified | `poultry.ts:394-463`; consumed `livestock-tick-helpers.ts:350-353, 541-549` | pass after `registerPoultryCycle` |
| Cold/photoperiod drop pushes molt | source-verified | `poultry.ts#setLayerLightProgram:323-354`, `#startForcedMolt:357-391`, `#advanceLayerProgramNight:466-520` | pass (forced molt only; no automatic cold-triggered molt) |

## Public tool / action and exact schema

- `manage_poultry action=light` with `herdId|herd_id`, `hours` (8–18) and `action=molt` with `herdId` (`tools/registry/poultry.ts:33-106, 150-181`).
- `get_weather_forecast` — observation tool (`tools/registry/observe.ts:425`); `get_climate` regime read (`tools/registry/advanced-systems.ts`).
- `manage_livestock action:shelter` (`shelterKind`), `action:microclimate` (`brooderTempC`, `predatorProofed`) (`tools/livestock/livestock.ts:17`).
- Schema admission: `hours`, `brooderTempC`, `shelterKind`, `predatorProofed` in `tools/input-schema-fallbacks.ts:52-59, 650-681`.

## Registration / availability predicate

`manage_poultry` is registered once with no availability predicate (`tools/registry/poultry.ts:23-27`); its `light`/`molt` actions require a `poultryCycle` on the herd (`poultry.ts:329-344`, `:362-371`) — a purchased flock must first call `manage_poultry action:register`. Weather reads are provider-visible and always available. Dispatcher validation/normalisation as in stage 1.

## Handler

`setLayerLightProgram` clamps 8–18 h and writes `batch.photoperiodHours` (`poultry.ts:323-354`). `startForcedMolt` requires a `laying` batch, 2,500¢ cash, writes `moltYearIndex/moltDay`, docks shell quality ≥60, posts a ledger cost, increments `moltCount` (`:357-391`). `layerLayMultiplier` maps light to [0,1] relative to 14 h, multiplies shell quality and age (`:394-407`).

## Engine mutation

The tick reads `runWx` once (`livestock.ts:368-374`) and passes it into `thermalReserveForHerd`; heat/cold mortality and health penalties enter `settleMortality` and `adjustedHealthPct` (`livestock-tick.ts:727-743, 1011-1031, 1092-1114`). `layerProductionFactor` is consumed per tick when `herd.poultryCycle` exists (`livestock-tick-helpers.ts:350-353`), scaling egg units by `(layingHead/head) × multiplier` (`:541-549`). Night resolves hatch, rearing→laying and 45-day molt recovery (`poultry.ts:466-520`, `labor-system.ts:598-599`).

## Scheduler / Night caller

`createLivestockSystem` per phase; `runNightDomainPasses` runs `advanceHatcheryNight`, `advanceLayerProgramNight`, `advancePredationNight` (`labor-system.ts:583-613`) on both hired and owner-only farms (`:649-673`, `:1070`).

## Persisted state + invariants

`runWx` is derived, not stored; the persisted thermal state is `herd.healthPct`, `conditionScore`, `tickMortalityDebt`, `thermallyStressed` fields, `poultryCycle.batches[].photoperiodHours`, `moltDay`, `shellQualityPct`. `assertPoultryState` bounds batches, phases and photoperiod 8–18 (`invariants-livestock.ts:228-260`); `assertStateInvariants` runs per tick.

## Observation / alert

`projectHerdBlocks` publishes `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold` from current weather (`observe-views.ts:1610-1633`); `poultryAlerts` publishes low-light, molt and shell alerts with enabling hints (`poultry.ts:523-602`, merged at `observe-views.ts:2153`). No forward-looking heat-window alert exists for livestock (`observe-alerts.ts` has no heat/thermal alert for herds).

## Ledger / NAV settlement

Forced molt posts 2,500¢ `livestock` debit / `cash` credit (`poultry.ts:52-72, 381`); heat-driven head loss writes down `herd.valueCents` via `herdValueAfterMortality` (`livestock.ts:509-515`, `livestock-health.ts:224-229`) and therefore NAV (`scoring.ts:469-473`, `:393-394`). Reduced intake lowers egg lots and cash at sale.

## Exact source symbols

`weather.ts#dailyWeather`, `#weatherForRunDay`; `livestock.ts#createLivestockSystem:332`; `livestock-tick.ts#thermalReserveForHerd` caller `:729`, `#settleMortality` caller `:1011`; `livestock-ration.ts#heatIntakeFactor:727`, `#layerFeedIndex:882`; `livestock-husbandry.ts#herdDiscipline:154`; `poultry.ts#layerProductionFactor:435`, `#startForcedMolt:357`, `#advanceLayerProgramNight:466`, `#poultryAlerts:523`; `observe-views.ts#projectHerdBlocks:1564`.

## Gaps

- **LH-07 (Medium)** — heat intake/ration penalties are behind `herdUnderManagement`; no herd heat-window forecast alert. Fix: apply the baseline heat factor to every layer at `tMaxC >= 32` in `advanceHerdForTick`, and add a forecast-driven `heat_window` alert with `enablingTool: manage_livestock action:shelter` in `observe-alerts.ts`.
- **LH-06 (Medium)** — seasonal cost index is fixture-only.
- Note: there is **no automatic photoperiod-triggered molt**; molt only occurs through the paid `manage_poultry action:molt`. A photoperiod drop changes `layerLayMultiplier` immediately (lightFactor), which is a real production drop, not a molt state.
