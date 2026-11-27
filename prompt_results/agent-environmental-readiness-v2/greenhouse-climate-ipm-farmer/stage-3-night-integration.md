# Stage 3 — Night integration

**Verdict: Works.** Outside weather is consumed, humidity drifts past the 78% mould threshold in vent mode, and energy varies with weather.

**Design intent.** `lat.md/weather.md#Daily weather` expects outside temperature/humidity to drive the seam; `lat.md/crops.md#Greenhouse climate and IPM` expects disease pressure from humidity.

**Source-verified trace (S).**
- `advanceGreenhouseNight` (`greenhouse-climate.ts:313-407`): reads `dailyWeather(seed, clock.day)` (`:349`), computes inside temperature from mode/setpoint/fault (`:351-357`), and humidity as `clamp(30..98, humidity + (target−humidity)*0.25 + (outsideRH−humidity)*exchange + (fault?6:0))` with `exchange = vent ? 0.35 : 0.12` (`:358-370`). A vent night on a humid outside day can push inside RH above 78.
- `greenhouseDiseaseFactorForDay` (`:215-235`) independently blends stored humidity with live outside RH using the same mode exchange; `greenhouseDiseaseFactor` (`:196-208`) is 1 at ≤78, else `1 + min(1,(h−78)/20) − min(0.5, releases*0.15)`, floored at 1.
- `greenhouseEnergyFactorForDay` (`:272-288`) scales nightly energy by heating/vent demand; seeded rare faults (`:327-347`, chance 0.004/night, 7-day duration) push inside to outside+3 and humidity +6.

**Runtime probe (R).** `greenhouseDiseaseFactor({humidityPct:85}) = 1.35`; with `beneficialReleases:2` → `1.05`. `MOLD_HUMIDITY_THRESHOLD = 78` probe-confirmed.

**What works / gaps.** Weather integration and mould drift are real and pest-suppression is quantified. Gap: fault randomness is seeded (not caller-controlled) but the agent only learns of it via `greenhouseAlerts`/status next day; no pre-night forecast of fault risk is published.

**Fix.** Include `faultRiskPctPerNight` in status so an agent can price expected service cost (Low: `tools/registry/greenhouse.ts:186`).
