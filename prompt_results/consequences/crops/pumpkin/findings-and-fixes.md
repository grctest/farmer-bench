# Findings and fixes — pumpkin

## Resolved since prior audit

No prior `prompt_results/` for pumpkin were found; nothing to reconcile.

## Findings

### PK1 — Pumpkin has no calibrated drought entry (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:195` (`WATER_STRESS_KY` has no pumpkin key);
  `yield.ts:236`–`245` (`waterStressCropIdFor` returns `undefined` for pumpkin); catalog
  `pumpkin.json:70` (`water_sensitivity_peak: "fruit set"`).
- Why it matters: the catalog advertises fruit set as the drought-sensitive peak, but pumpkin gets
  no ET-deficit Ky overlay at all and falls back to the legacy `waterStress` channel. Drought at
  fruit set is therefore not priced by the calibrated agronomy used for the other crops.
- Fix: add a `pumpkin` Ky entry (e.g. `{ overall: 1.0, 'fruit set': 1.25 }`) and map the machine
  flowering/fruit-set stage in `waterStressStageFor`.
- Positive regression: withhold water at fruit set; assert the calibrated `etDeficitFactor` is
  consumed and below 1.
- Negative regression: a well-watered pumpkin stand asserts factor 1.

### PK2 — Produce lots can never clear their wet-holding clock (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/drying.ts:119` (`clearWetClockIfDry`), which only clears for
  `handling_class === 'grain' || 'oilseed'` (`drying.ts:126`–`134`); pumpkin's profile is `produce`
  with `safe_storage_moisture_pct: null` (`grain-handling.json:248`–`267`).
- Why it matters: a wet pumpkin lot keeps `wetHoldingHours`/`wetHoldingLimitHours` forever, so Night
  shrink keeps charging wet-bin spoilage even after the fruit is properly surface-dried or cooled.
  The catalog's produce storage (10–13 °C, 70–75% RH) is not consulted by the clearing predicate.
- Fix: extend `clearWetClockIfDry` to produce/root profiles using their temperature/RH limits rather
  than a grain moisture ceiling, or clear the clock on a successful holding-temperature check.
- Positive regression: hold a produce lot at 11 °C / 72% RH and assert the wet clock clears.
- Negative regression: hold at 25 °C / 90% RH and assert the clock persists.

### PK3 — Frost injury caps at 40% and never kills the lot (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/crop-quality.ts:2128` (`Math.min(40, nights * 4)`).
- Why it matters: a hard, repeated frost still leaves 60% of the fruit value-bearing with only a
  grade C ceiling; whether that matches the intended produce loss curve is unverified.
- Fix: confirm the 40% cap is intentional and document it, or add a kill threshold.
- Positive regression: 10 frost nights yield exactly 40% injury and a C ceiling.
- Negative regression: 2 frost nights yield 8% injury and no ceiling.
