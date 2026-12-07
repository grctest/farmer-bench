# Findings and fixes — potato

## Resolved since prior audit

No prior `prompt_results/` for potato were found; nothing to reconcile.

## Findings

### T1 — Root lots can never clear their wet-holding clock (Medium)

- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/drying.ts:119` (`clearWetClockIfDry`), which only clears for
  `handling_class === 'grain' || 'oilseed'` (`drying.ts:126`–`134`); potato's profile is `root`
  with `safe_storage_moisture_pct: null` (`grain-handling.json:270`–`289`).
- Why it matters: a potato lot keeps `wetHoldingHours`/`wetHoldingLimitHours` indefinitely, so Night
  shrink keeps charging wet-bin spoilage even after a proper cure and cool-down. The catalog's root
  storage (4–10 °C, 90–95% RH) is never consulted by the clearing predicate.
- Fix: extend `clearWetClockIfDry` to root/produce profiles using their temperature/RH limits, or
  clear the clock on a successful cure/cellar-temperature check.
- Positive regression: a cured lot at 7 °C / 92% RH clears its wet clock.
- Negative regression: a lot at 25 °C / 95% RH keeps the clock.

### T2 — Catalog water peak `tuber bulking` maps to `tuber_initiation_bulking` at flowering (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:272` (`potato && stage === 'flowering' →
  tuber_initiation_bulking`), catalog `potato.json:70` (`water_sensitivity_peak: "tuber bulking"`).
- Why it matters: the harsher 1.25 Ky is applied at flowering (tuber initiation), while the catalog
  names bulking. If bulking is the true peak, the calibrated band is applied to the wrong stage.
- Fix: map the grain-fill/bulking machine stage to a `tuber_bulking` Ky key, or correct the catalog
  peak with provenance.
- Positive regression: withhold water at bulking and assert the 1.25 band applies.
- Negative regression: withhold water at emergence and assert the 1.1 overall band.

### T3 — Hundredweight lots flow through bushel-named settlement parameters (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/elevator.ts:916`, `:1034`.
- Why it matters: potato is priced per cwt at 1,200¢/cwt, but the parameters are
  `quantityBu`/`priceCentsPerBu`.
- Fix: rename to unit-neutral names or pass an explicit unit.
- Positive regression: settle 550 cwt at 1,200¢/cwt and assert the cwt product.
- Negative regression: assert no bushel conversion is applied.
