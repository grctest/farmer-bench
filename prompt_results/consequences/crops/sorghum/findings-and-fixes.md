# Findings and fixes — sorghum

## Resolved since prior audit

No prior `prompt_results/` for sorghum were found in this workspace; nothing to reconcile.

## Findings

### S1 — Catalog water peak `boot` is not represented in the Ky table (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:207` (`sorghum: { overall: 0.65 }`),
  `yield.ts:275` (`if (cropId === 'sorghum') return 'overall'`), catalog
  `sorghum.json:70` (`water_sensitivity_peak: "boot"`).
- Why it matters: the catalog advertises boot as the sensitive stage, but the explicit curve has a
  single band, so boot drought is priced identically to any other stage and
  `waterStressKyStage` telemetry is always `overall`.
- Fix: either add a `boot_anthesis`-style key to the sorghum Ky entry and map it in
  `waterStressStageFor`, or document in the catalog that the published curve is single-band.
- Positive regression: plant in-window, withhold water at boot, assert `waterStressKyStage` is
  `boot` and Ky > 0.65.
- Negative regression: same seed at vegetative stage, assert Ky stays 0.65.
- **Re-verified:** `WATER_STRESS_KY.sorghum` is `{ overall: 0.65 }` (`yield.ts:207`) and every
  sorghum stage maps to `overall` (`yield.ts:278`, not `:275` as originally cited);
  `sorghum.json:70` still says `boot`. (source-verified)

### S2 — Legacy `waterStressFactor` remains exported beside the live Ky path (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:94`, `src/farmbench/validity/authority-map.ts:136`.
- Why it matters: two water-stress entry points could be double-applied by a future caller; the
  authority map already records it as advisory with no production caller.
- Fix: remove the export or rename to `advisoryWaterStressFactor`.
- Positive regression: grep shows no production import; legacy call returns advisory value only.
- Negative regression: applying both multipliers lowers yield twice and fails a band test.
- **Re-verified:** `waterStressFactor` is still exported at `yield.ts:94` with an explicit advisory JSDoc, and `authority-map.ts:135-142` still classifies it `advisory-no-caller`. (source-verified)

## New findings (enhancement pass)

### NEW-01 — The "multi-day" heat dome kills sorghum on a single hot day (High)

- Severity: High
- Evidence: source-verified
- Location: `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`events.ts:531`), consumed by the stand kill gate
  `agronomy.ts:1902-1913` and the heat loss overlay `agronomy.ts:1810-1822`; sorghum threshold
  38 °C (`timing-curves.ts:646-652`); the gate is also exposed by `tools/registry/events.ts:137` and
  `observe-views.ts:1772`.
- Why it matters: the code comment claims "at least five consecutive days above the crop's
  flowering-heat threshold" (`agronomy.ts:1908-1910`), but the constant is 1, so one night after a
  single day above 38 °C during flowering sets the stand to `failed` with `deathCause: 'heat'` and
  `cumulativeQuality <= 0.02`. Sorghum's 38 °C threshold makes this reachable in a normal July/August
  hot spell, converting a one-day spike into total stand loss. Same canonical issue as
  `heat-dome-extreme/H-01`.
- Fix: split the two concepts - keep a per-event dome arming threshold (multi-day, from the event
  definition) and the per-crop heat-loss threshold (`FLOWERING_HEAT_RULES[crop].thresholdC` and
  `minimumHotDays`); do not raise the shared constant blindly because `agronomy.ts:1816` uses it for
  the flowering loss overlay too (see the cross-report collision note).
- Positive regression: one 39 °C day at flowering -> heat loss applied, stand alive; five
  consecutive days -> the dome kill fires.
- Negative regression: 30 °C days at flowering -> no kill and no heat loss for sorghum.

## Enhancement pass summary

| Finding | Disposition | Fix assessment |
|---|---|---|
| S1 | Confirmed (Low); stage-map line corrected to `yield.ts:278` | Valid as written |
| S2 | Confirmed (Low) | Valid as written |
| NEW-01 | New (High) - one hot day satisfies the "multi-day" heat dome | - |

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
