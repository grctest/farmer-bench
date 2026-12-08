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
- **Re-verified:** `WATER_STRESS_KY` still has no pumpkin key (`yield.ts:195-217`),
  `waterStressCropIdFor('pumpkin')` returns `undefined` (`yield.ts:222-246`), and the Night pass
  falls back to the legacy water channel when it is undefined (`agronomy.ts:1939-1947`).
  (source-verified)

### PK2 [INVALIDATED] (Medium) — Produce lots can never clear their wet-holding clock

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
- **Invalidated:** no wet-holding clock is ever stamped on a pumpkin lot: `wetHoldingClockAtHarvest` requires a numeric safe-storage moisture (`drying.ts:1275-1283`) and the produce profile publishes `safe_storage_moisture_pct: null` (`grain-handling.json:247-268`), at both stamping sites (`crop-completion-harvest.ts:1491-1509`, `tools/registry/storage.ts:2127-2158`). Produce holding is priced by `produceHoldingLoss` with the 10-13 °C band and chilling injury (`crop-quality.ts:753-801`), so there is no clock to clear.

### PK3 — Frost injury caps at 40% and never kills the lot (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/crop-quality.ts:2128` (`Math.min(40, nights * 4)`).
- Why it matters: a hard, repeated frost still leaves 60% of the fruit value-bearing with only a
  grade C ceiling; whether that matches the intended produce loss curve is unverified.
- Fix: confirm the 40% cap is intentional and document it, or add a kill threshold.
- Positive regression: 10 frost nights yield exactly 40% injury and a C ceiling.
- Negative regression: 2 frost nights yield 8% injury and no ceiling.
- **Re-verified:** the cap is `Math.min(40, nights * 4)` at `crop-quality.ts:2128` and the ceiling ladder is `:2132-2137`; the 40 cap is explicitly documented as intentional in the JSDoc (`:2116-2121`), so only the calibration question remains. (source-verified)

## New findings (enhancement pass)

### NEW-01 — The pumpkin unharvested marker can never be produced (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `field-history.ts:669-685` (`withPlantingHistoryQuality`, no caller anywhere in `src/`),
  `field-history.ts:694-698` (`UNHARVESTED_HISTORY_MARKERS`), `crop-completion-harvest.ts:150-170`
  (harvest history always carries `yieldPerAcre`), `scheduler/carry-over.ts:47-61`.
- Why it matters: the marker rule is "a planting row without a harvest yield", but no current path
  writes a yield-less history row. Planting does not write history, termination clears the stand
  without writing history, and harvest rows always include a yield. So the pumpkin marker, the
  rollover alert (`observe-alerts.ts:1063-1066`) and the next-season fitness haircut
  (`field-history.ts:750-782`) are unreachable in a fresh run even though `lat.md/crops.md:45`
  advertises them for pumpkin.
- Fix: call `withPlantingHistoryQuality` from `applyPlantCompletion` (one row per crop-year) so an
  abandoned stand leaves the documented marker; keep harvest overwriting the row with its yield.
- Positive regression: plant pumpkin, never harvest, cross the year boundary -> the
  `field:unharvested` alert names pumpkin and a pumpkin successor's planting fitness is 0.94.
- Negative regression: harvested pumpkin -> no marker, fitness 1, and rotation reads the harvested
  row exactly as today.

### NEW-02 — Pumpkin is valued at the 0.8 spot fallback at harvest but hard-gated from sale without a contract (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `crop-completion-harvest.ts:734-747`; `timing-curves.ts:1069-1090`
  (`CONTRACT_SALE_STRICT_CROPS` contains pumpkin); `market-sale-paths.ts:566-593`.
- Why it matters: same root cause as potato NEW-01 - the harvest books a 0.8× fallback value while
  the shared settlement path refuses the lot with `no_contract` until a buyer contract exists. The
  advertised fallback price is unreachable for pumpkin.
- Fix: choose one authority - either allow the priced fallback (`spot_fallback`) or stop booking it
  at harvest. Do not leave both.
- Positive regression: harvest pumpkin with no contract -> the lot sells at 0.8× spot with the
  fallback shown on the ticket.
- Negative regression: sample/chilled lots remain refused everywhere, and a contracted lot earns the
  full band exactly once.

## Enhancement pass summary

| Finding | Disposition | Fix assessment |
|---|---|---|
| PK1 | Confirmed (Medium) | Valid as written |
| PK2 | Invalidated - produce lots never carry a wet-holding clock | Wrong target (no clock exists) |
| PK3 | Confirmed (Low); cap is documented intentional | Valid as written (documentation already present; calibration open) |
| NEW-01 | New (Medium) - unharvested marker unreachable | - |
| NEW-02 | New (Medium) - contract fallback vs strict sale gate | - |
