# Stage 3 — Stand kill

The persona expects a frost event to kill a tender stand through a real factor that mutates the stand. A kill path does exist and mutates state, but it is uncalibrated to the point of being effectively unreachable, and the graded damage that the factor is designed to apply is discarded.

## What works

- `frostKillFactor` (`src/farmbench/engine/timing-curves.ts:207-219`) is a real, finite-checked curve: returns 1 when `minTempC >= hardinessC`; otherwise `max(0, 1 - gap/slope)` with slope 12 for hardened (winter wheat) tissue and 6 for non-hardened. [[lat.md/crops#Planting timing and weather losses]]
- Its production caller `frostKillGate` (`src/farmbench/engine/agronomy.ts:266-277`) adds the structural buffer and the armed-night buffer to the nightly low before calling the factor.
- A lethal result genuinely mutates the stand: at `agronomy.ts:1054-1056,1109-1122` a stand with `killFactor <= 0` is set to `stage:'failed'`, `dailyQuality:0`, `deathCause:'frost'`, `cumulativeQuality <= 0.02`. That is real state mutation, not a notice; a failed stand can be cleared and replanted (the scripted driver's replant branch at `src/farmbench/runner/scripted.ts:431-443`).
- Sub-zero nights that do not kill still affect quality through a separate live channel: `thermalQuality = min(heatStressFactor(...), frostStressFactor(localWeather.tMinC, 0))` (`agronomy.ts:892-898`), where `frostStressFactor` (`src/farmbench/engine/yield.ts:70-79`) is `max(0, 1 - (0 - tMinC)/5)`. [[lat.md/crops#Yield and harvest]]
- The `frost` *event* is real and active-state driven (`agronomy.ts:526-530`) and truly changes field air temperature to `min(-2, mean)` (`:557-559`), which feeds soil temperature (`:697`) and GDD (`:777`).

## What is broken or missing for an AI agent

- **F-01: the hard-kill threshold is effectively unreachable.** For tender crops, `hardinessThresholdC` returns 0 (`agronomy.ts:160-173`), so `frostKillFactor` reaches 0 only when `tMinC + buffer <= -6` (slope 6). Growing-season monthly tMin normals are +5 to +18 °C (`weather.ts:77-85`) with only ±1 °C daily spread (`weather.ts:119-120`). Even the structure/arming buffers (+1…+4 °C and +3 °C) push the threshold further down. A frost stand-kill therefore almost never fires in a normal season; the persona's core mechanic is inert in practice.
- **The `frost` event does not kill stands.** The kill gate reads `localWeather.tMinC` (`agronomy.ts:1047`), not the event-forced `fieldAirTemp` (`:557-559`). So a named frost event only slows development; it does not trigger `deathCause:'frost'`. The design docs group frost under weather losses and field weather ([[lat.md/weather#Field weather]], [[lat.md/crops#Planting timing and weather losses]]), which overstates what the event does.
- **F-02: the factor's graded damage is thrown away.** `killFactor` has exactly one use — the `<= 0` check at `agronomy.ts:1054`. The value between 0 and 1 (e.g. 0.4 for a −3.6 °C night) never reduces yield or quality; the only graded frost effect is the unrelated `frostStressFactor(tMin, 0)` channel. The helper is wired, but only its binary end is used.
- **No stand-level frost record.** There is no persisted "frost damage last night" reconciliation on the stand beyond `deathCause` when it dies, so an agent cannot audit why a sub-lethal frost mattered.

## How to fix

- Recalibrate the kill threshold to tender-crop reality: give tender crops a positive hardiness (e.g. 0…2 °C) and/or raise the slope so a forecastable spring/fall frost (tMin ≈ −1…−3 °C) can reach `killFactor <= 0`; keep winter grains hardened. Add a fixed-seed assertion that at least one tender stand is killed by frost in a shoulder-season window.
- Feed the frost event into the kill gate: use the event-forced `fieldAirTemp`/tMin when a `frost` event is active so "frost event" and "frost kill" mean the same thing.
- Apply the continuous factor: multiply `thermalQuality` (or a dedicated `frostFactor`) by `frostKillGate(...)` so partial damage settles into quality, and reserve `stage:'failed'` for `killFactor <= 0`.
- Persist `frostKillFactor`/`frostDeathCause` on the stand and echo them in `buildObservation` for auditability.

## Evidence

Source-verified: `timing-curves.ts:207-219`; `agronomy.ts:160-173,266-277,526-530,557-559,697,777,892-898,1046-1056,1109-1122,1150`; `yield.ts:70-79`; `weather.ts:77-85,119-120`; `scripted.ts:431-443`. [[lat.md/crops#Planting timing and weather losses]] [[lat.md/weather#Field weather]] Runtime probe unavailable (environment EIO), see folder README.
