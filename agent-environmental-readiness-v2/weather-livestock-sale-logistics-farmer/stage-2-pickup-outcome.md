# Stage 2 — Pickup outcome

**Design intent.** `lat.md/weather.md#Daily weather` supplies rain/heat; the persona expects heavy rain and extreme heat to cause missed processor pickups.

**Exposed / reachable / functional.** `processorPickupOutcome` (`livestock-health.ts:279-345`) computes `precipExcess = max(0,(precipMm-8)/20)`, `heatExcess = max(0,(tMaxC-32)/8)`, `weatherSeverity = min(1, max(...))`; base miss probability 0.03 rises by 0.04 on low welfare and by `weatherSeverity*0.25`. A **forced miss** occurs when `precipMm >= 28 || tMaxC >= 38` (`:305-307`). The nightly livestock system calls it with real `weatherForRunDay` weather and herd-derived welfare (`livestock.ts:572-612`), and a miss cuts the receivable, reschedules, emits `PROCESSOR_PICKUP_MISSED` and docks processor reputation (`:613-659`).

**Reachability probe (seed 1, 365 days, `dailyWeather`):** max precip 46 mm, 2 days ≥ 28 mm, max tMax 32.8 °C, 0 days ≥ 38 °C, 3 days ≥ 32 °C. So rain-forced misses are genuinely reachable; the heat-forced arm is **unreachable** on the specified seed even under the `heat` regime (+2.5 °C → ≈35.3 °C) or `drought` regime (+1.5 °C). The softer heat severity band (>32 °C) is reachable on 3 days.

**Broken / missing.** The forced-heat threshold (38 °C) is above any reachable air temperature under the shipped generator and climate offsets for seed 1, making half the documented weather trigger dead in practice. Weather severity also rises on any rain >8 mm, but the agent sees no indication that a given scheduled day is weather-exposed.

**Fix.** Recalibrate the forced-heat trigger to a reachable band (e.g. ≥35 °C with the existing +2.5 °C heat regime) or drive the forced miss from a catalog extreme (`heat_dome`/`heat_wave` event flag) instead of a bare `tMaxC` ceiling; publish the computed `weatherSeverity`/`forcedMiss` in observation.
