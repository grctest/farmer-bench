# 06 — Hazards

**Stage question:** do condition drift and heat-hazard triggers fire, and do warnings precede losses?

## What works

- **Health and mortality bands run every tick.** `thermalReserveForHerd` takes `thermalBandsForDay`, folds in the wind-chill cold leg, applies `mitigateThermalLoad`, then multiplies health/mortality by `thermalLoadMultiplier` (`livestock-tick.ts:233-290`). At tMax ≥35 the band adds mortality and +1 health penalty; humidity adds a health load; at 32–35 it adds +0.5 health.
- **Condition drift sees heat.** `updateLivestock` calls `conditionDrift({ ..., thermalStress: update.stressLoad })` (`src/farmbench/engine/livestock.ts:311-329`); the tick sets `stressLoad` from `thermalHealthPenalty / 4` (`livestock-tick.ts:1658-1663`). `lat.md/nutrient-herd-detail.md#Reserves and mortality` documents the same 0.2 thermal drift share.
- **Notices are raised.** On Night, `HERD_ATTRITION` reports `realized loss … (…, heat N, …)`, `HUSBANDRY_DISCIPLINE` reports "heat stress at X C: intake down to 0.7x …", and `THERMAL_SHELTERED` reports the active shelter (`livestock-tick.ts:300-310`, `:952-965`, `:990-1004`). `runtime-observed`: day 96 at seed 1 (`tMax 38.4`) produced a `HERD_ATTRITION` with `heat 12000`, and the unmitigated arm's health fell to `93.15` vs `96.47` with a barn.
- **Worker heat hazard is live.** `heatInjuryFactor` (`src/farmbench/engine/safety-system.ts:73`) adds 8% per °C above `HEAT_STRESS_TEMP_C = 32`, and `labor-system.ts:862` applies it to the Night labor risk. `lat.md/environmental-systems.md#Worker safety` documents the same.
- **Reachability.** In the 365-day seed-1 probe, the unmitigated dairy herd had 45 `HERD_ATTRITION` notices and lost all 20 head; the sheltered arms had 13 attrition notices and kept 18 head. Heat-loss events are reachable in one season.

## Broken or missing for an AI agent

1. **The heat-loss `enablingTool` points at the wrong remedy.** The `HERD_ATTRITION` notice always sets `enablingTool: 'manage_predation action=install controlId=electric_fence'` (`livestock-tick.ts:962-964`), even when the loss is `heat 12000` and predation is `0`. The agent is told to install a fence instead of `manage_livestock action=shelter`.
2. **Forward heat warnings are species-gated.** `observe-alerts.ts` emits a heat window for layers (`:2018`), feedlots (`:2045`) and broilers (`:3519`), but not for dairy, beef cow-calf, sheep or swine. The default opening farm has only a layer flock, so the gap is not visible at seed 1 unless the agent buys the other species.
3. **Forecast noise can suppress the warning before the hot day.** The layer alert compares `max(today, forecast)` to 32 °C. `runtime-observed` at seed 1: on day 95 the next day was 38.4 °C, but the noisy forecast was 28.7 °C and today was 31.4 °C → **no alert**; on day 158, tomorrow was 38.5 °C → **no alert**. The next morning's actual tMax is what causes the loss. On day 142 the alert fired with a message "forecast tMax 30.6C (32C intake threshold)" because today's 32.8 °C triggered `max(today, forecast)` — the message reports the wrong number and the wrong day.
4. **There is no heat warning at fertility onset (27 °C).** Heat warnings and `heatDanger` start at 32 °C while `heatFertilityFactor` is already falling at 27 °C.
5. **`HERD_ATTRITION` is a persisted estimate, not a booked cash loss.** `realizedLossCents` is persisted on the herd and reported in the notice, but no ledger posting corresponds to it; the real damage is through head loss, value write-down, health, condition and lower yield. The word "realized loss" invites an agent to over-attribute a cash figure.
6. **No before-loss notice.** The tick emits the heat notice during the same Night that applies the loss; the only forward signal is the weather forecast and the species-gated heat window.

## How to fix

- **Make `HERD_ATTRITION` point to heat mitigation when heat is the dominant cause.** In `src/farmbench/engine/livestock-tick.ts:952-965`, pick `enablingTool` from the largest term (`heat > 0 && heat >= predation && heat >= parasites` → `'manage_livestock action=shelter'`), or include both tools in the message.
- **Add a generic herd heat-window alert.** In `src/farmbench/engine/observe-alerts.ts`, remove the species gates for the heat-window check (or add the missing species) and use a 2–3 day horizon with the same forecast-uncertainty disclosure as `forecastOutlook`. Base it on `tMaxC >= 32` for intake/health and optionally `>= 27` for breeding herds.
- **Fix the message.** Report the actual triggering day and value (today vs tomorrow) rather than always labelling the forecast number; use `Math.max(today, forecast)` for the trigger but print both.
- **Expose `heatIntakeFactor`/`thermalHealthPenalty`** on the observation so the agent can act before the Night tick (see [01-orientation.md](01-orientation.md)).
- **Rename `realizedLossCents` to `estimatedLossCents`** in the notice, or post the equivalent ledger write-down, so the word matches the accounting.

## Evidence

- `source-verified`: `src/farmbench/engine/livestock-tick.ts:233-310`, `:895-1004`, `:1658-1663`; `src/farmbench/engine/livestock.ts:311-329`; `src/farmbench/engine/safety-system.ts:70-76`; `src/farmbench/engine/labor-system.ts:862`; `src/farmbench/engine/observe-alerts.ts:2018-2075`, `:3519-3578`.
- `runtime-probed`: 365-day seed-1 attrition counts (45 unmitigated vs 13 sheltered); day-96 health difference (93.15 vs 96.47); observation alert probe at days 94, 95, 142, 143, 150, 158, 161.
- `runtime-observed`: `HERD_ATTRITION` message and `HUSBANDRY_DISCIPLINE` heat string.
- Design recall: `lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`, `lat.md/environmental-systems.md#Worker safety`.

