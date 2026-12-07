# Stage 5 - Heat carry and argument trust

Question: do warm degree-hours reach crop quality on heat nights, and are forged mode or humidity arguments ignored?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Degree-hours accrued nightly | Yes, `max(0, inside - 10)` added each seam-night | `src/farmbench/engine/greenhouse-climate.ts:469` | source-verified |
| Settlement reads the seam | Yes, per protected field in agronomy | `src/farmbench/engine/agronomy.ts:1662-1669` | source-verified |
| Degree-hours affect settlement | Yes, but only as added **disease pressure** in heat mode | `src/farmbench/engine/greenhouse-climate.ts:279-288` | source-verified |
| Bounded | Yes, degree pressure capped at 1 over 600 degree-hours; extra term capped at 0.25 | `src/farmbench/engine/greenhouse-climate.ts:31,281-288` | source-verified |
| Positive quality path from heat | No - the factor only ever returns >= 1 (more loss) | `src/farmbench/engine/greenhouse-climate.ts:285-288` | source-verified |
| Caller-supplied mode trusted at settlement | No - settlement reads stored `greenhouseClimate` | `src/farmbench/engine/agronomy.ts:1662-1669` | source-verified |
| Forged mode rejected at the tool | Yes, must be vent/heat/closed | `src/farmbench/engine/greenhouse-climate.ts:176-178` | source-verified |
| Forged humidity argument trusted | Target humidity is caller-set but range-checked 30-95 and persisted; settlement uses the persisted value, not the argument | `src/farmbench/engine/greenhouse-climate.ts:195-201,242-253` | source-verified |
| Weather source | Regional `dailyWeather`, not the field's `fieldWeather` | `src/farmbench/engine/greenhouse-climate.ts:243,277` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_greenhouse action=climate` sets `mode`, `setpointC`, `targetHumidityPct`.
- **Registration / availability:** registry (`src/farmbench/tools/registry.ts:134`).
- **Handler:** `setGreenhouseClimate` (`src/farmbench/engine/greenhouse-climate.ts:167`).
- **Engine mutation:** persisted on the field seam (`:202-211`).
- **Scheduler / Night caller:** degree-hours written by `advanceGreenhouseNight` (`src/farmbench/engine/greenhouse-climate.ts:469`) from the labor Night pass (`src/farmbench/engine/labor-system.ts:510`).
- **Persisted state / invariants:** `degreeHours >= 0`, target 30-95 (`src/farmbench/engine/state/invariants-extra.ts:1024-1025`).
- **Observation / alert:** field view publishes `degreeHours` and a stored-humidity `diseaseFactor` (`src/farmbench/engine/observe-views.ts:2308-2314`).
- **Ledger / NAV:** energy cost in the same Night pass (`src/farmbench/engine/greenhouse-climate.ts:454-462`).
- **Source symbol:** `greenhouseSettlementDiseaseFactor` (`src/farmbench/engine/greenhouse-climate.ts:265`), consumed at `src/farmbench/engine/agronomy.ts:1664`.
- **Evidence class:** source-verified.

## What works

The stored seam, not the request, drives settlement: a caller cannot pass a fake humidity or mode into the quality path. Degree-hours are bounded and the cold-night term is gated to heat mode, so a ventilated seam with low degree-hours pays nothing. The humidity blend at settlement reuses the same `dailyWeather` curve as the Night pass, so observation and settlement agree.

## What is broken or missing

1. **Heating is penalized, not rewarded.** The documented purpose ("carries accumulated warm degree-hours into crop quality ... so a cold heating night is not merely an observation", `lat.md/crops.md:127`) is implemented as a penalty: `greenhouseSettlementDiseaseFactor` returns `humidityFactor + heatingLoad * degreePressure * 0.25` (`src/farmbench/engine/greenhouse-climate.ts:285-288`). Heat mode costs 6x vent energy and also raises disease pressure, so it is strictly dominated. There is no positive quality or frost-protection settlement tied to degree-hours.
2. **Degree-hours are mode-blind.** They accrue in every mode (`:469`), so cheap vent-mode warmth can be converted into heat-night pressure by switching modes for a single night.
3. **No field microclimate.** Settlement reads the regional `dailyWeather` (line 277), so heating load and outside RH ignore the site profile.

## Fixes

- Either make warm degree-hours a bounded **quality credit** (e.g. a small `1 - k * degreePressure` improvement to the disease factor when the crop is warm-loving) or stop claiming a positive heat benefit and document heat mode as a frost-protection cost only. Add a frost-kill avoidance term keyed to `inside` so heat has a real payoff on freeze nights.
- Accrue degree-hours only in heat mode, or tag each increment with the mode that produced it and price only heat-mode increments.
- Use `weatherForField` with the field's microclimate profile in both `greenhouseSettlementDiseaseFactor` and `advanceGreenhouseNight`.
