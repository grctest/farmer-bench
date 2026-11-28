# Stage 3 — Night integration

**Verdict: works.** Outside weather is consumed, humidity drifts past the 78% mould threshold in vent mode, and energy varies with weather. **[source-verified]**

**Design intent.** `lat.md/weather.md#Daily weather` expects outside temperature/humidity to drive the seam; `lat.md/crops.md#Greenhouse climate and IPM` expects disease pressure from humidity.

**Current source trace.**
- `advanceGreenhouseNight` (`greenhouse-climate.ts:313-407`): reads `dailyWeather(seed, clock.day)` (349), derives inside temperature from mode/setpoint/fault (351-357), and humidity as `clamp(30..98, humidity + (target−humidity)×0.25 + (outsideRH−humidity)×exchange + (fault?6:0))` with `exchange = vent ? 0.35 : 0.12` (358-370). A humid vent night can push inside RH above 78.
- `#greenhouseDiseaseFactorForDay:215+` blends stored humidity with live outside RH at the same mode exchange; `#greenhouseDiseaseFactor` is 1 at ≤78, else rises by up to 1.0 minus 0.15/beneficial release (capped 0.5), floored at 1.
- `#greenhouseEnergyFactorForDay:272-288` scales nightly energy by heating/vent demand; seeded faults (`GREENHOUSE_FAULT_CHANCE_PER_NIGHT = 0.004`, ~327-347) last seven days and push inside to outside+3 and humidity +6. **[source-verified]**

**Runtime probe.** `greenhouseDiseaseFactor({humidityPct:85}) = 1.35`; with two beneficial releases → 1.05; threshold 78. **[runtime-probed]**

**What works / gaps.** Weather integration and mould drift are real and suppression quantified. Gap: the seeded 0.4%/night fault risk is not published in status, so an agent cannot price expected service cost. **[source-verified]**

**Fix (Low).** Include `faultRiskPctPerNight` in `manage_greenhouse status`.
