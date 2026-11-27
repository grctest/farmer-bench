# Stage 4 — Weather and thermal, good and bad

**Stage verdict: Partially functional.** Seeded daily weather reaches the herd tick; heat intake and cold wind-chill/shelter relief change health, mortality and gain, and cold/heat notices are published at Night. But the heat response is suppressed for unmanaged herds and consumes only temperature (not persisted ventilation or stocking density), and a ventilation or water intervention does not change the thermal term on the next tick. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Daily temperature/humidity/forecast seeded and published | source-verified | `engine/weather.ts#dailyWeather`, `#weatherForRunDay`, `lat.md/weather.md:9-17` | pass |
| `heatIntakeFactor` consumes persisted temperature, ventilation, density | source-verified | `livestock-ration.ts:727-731` signature `(tMaxC)` only; caller `livestock-husbandry.ts:411` passes `weather.tMaxC`; no density/ventilation parameter | **fail (SW-07)** |
| Reduced intake flows into gain and welfare | source-verified | `livestock-husbandry.ts:420-421` (`gainMultiplier`, `yieldMultiplier`); `finalizeHerdTick` → `avgWeightKg`, `healthPct` | pass when managed |
| Heat event published in observation before mortality | source-verified | `observe-views.ts:1613-1629` heat-stress index/threshold; `observe-alerts.ts:966` frozen-water; no herd-specific heat-window alert in `observe-alerts.ts` | partial |
| Ventilation/water intervention changes persisted thermal state next tick | source-verified | `thermalReserveForHerd:163-249` uses weather + `shelterKind`; water affects reserve/`waterQuality.frozenFraction` only (`:237-245`); ventilation via optional automation asset (`automation-effects.ts:460`) | **fail (SW-07)** |
| Cold drafts on young pigs modeled | source-verified | `livestock-husbandry.ts:173-180` newborn exposure; `thermalReserveForHerd:186-202` wind chill + shelter | pass |
| Heat wave imposes a persisted deficit without care seam | source-verified | `livestock-husbandry.ts:180` quiet no-op | **fail (SW-05)** |

## Public tool / action and exact schema

- `manage_livestock action:shelter` with `shelterKind: open|windbreak|shelter|barn`; `action:microclimate` (`livestock.ts:17`; keys in `input-schema-fallbacks.ts`).
- `manage_water action:fill|thaw|test|treat` (`livestock.ts:36-54`; handler `registry-livestock.ts:1005+`); `waterQuality` fields validated in `invariants-livestock.ts:52-76`.
- `buy_automation asset:ventilation_controller` (`automation-assets.ts:18,89`) is the only "ventilation" lever and is capital-gated.
- `get_forecast` / `get_climate` expose forecast and regime to the agent (`weather.md:13-17,25-29`).

## Registration / availability predicate

`manage_livestock`/`manage_water` gated on herd existence; `buy_automation` ungated but cash-gated; heat-dome event arming via `events.ts`/`weather-compound-disasters.ts` registered in events domain.

## Handler

`thermalReserveForHerd` computes `thermalBandsForDay`, `coldStressIndex`, `mitigateThermalLoad`, `waterFreezeFraction`; `herdDiscipline` computes `heatIntakeFactor` at ≥32 °C; at Night `dHealth`/`dMortality` are applied through `adjustedHealthPct` (`livestock-tick.ts:299-319`).

## Engine mutation

`herd.healthPct`, `herd.avgWeightKg` (via gain), `herd.waterQuality.frozenFraction`, `herd.shelterKind`, `herd.mortalityHead`/death movement, Night notices `THERMAL_SHELTERED`, `COLD_STRESS_DANGER`, `HUSBANDRY_DISCIPLINE`.

## Scheduler / Night caller

`runTick:80` → `createLivestockSystem:332` → `advanceHerdForTick:536` (thermal block `:735-743`, discipline `:595-625`); `runNightAutomations` (`automation.ts:519`) applies optional ventilation assets with `applyAutomationEffect` (`automation-effects.ts:268,460`).

## Persisted state + invariants

`invariants-livestock.ts:52-76` bounds waterQuality; `:113-121` bounds shelterKind; `invariants.ts:854+` checks non-negative herd reserves and safe-integer quantities.

## Observation / alert

`observe-views.ts:1613-1654` publishes per-herd heat index, `thermalThreshold`, `heaterEffective`; `observe-alerts.ts:966` frozen-water alert; `observe.ts#buildObservation:1669` assembles alerts/notices; `heat dome` readiness in `observe-views.ts:1125-1186`.

## Ledger / NAV settlement

Thermal loss reduces head/health → `livestockNavValueCents` delta (`scoring.ts:387-394`); a death writes a disposal clock through `appendHerdMovement` (`livestock-tick.ts:1174-1189`); no direct cash posting for heat itself.

## Exact source symbols

`weather.ts#weatherForRunDay`, `#dailyWeather`; `livestock-tick.ts#thermalReserveForHerd:163`, `#advanceHerdForTick:536`, `#adjustedHealthPct:299`; `livestock-ration.ts#heatIntakeFactor:727`, `#mitigateThermalLoad:747`; `livestock-husbandry.ts#herdDiscipline:154` (`:406-427`); `livestock-depth.ts#coldStressIndex`; `automation-effects.ts:268,460`; `observe-views.ts:1613`.

## Gaps

- **SW-05 (High)** — unmanaged herd sees no heat deficit; the "bad heat" branch requires a feed/care seam.
- **SW-07 (Medium)** — ventilation and density are absent from the thermal function; no same-tick thermal change from a ventilation intervention.
