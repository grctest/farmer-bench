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

### S2 — Legacy `waterStressFactor` remains exported beside the live Ky path (Low)

- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/engine/yield.ts:94`, `src/farmbench/validity/authority-map.ts:136`.
- Why it matters: two water-stress entry points could be double-applied by a future caller; the
  authority map already records it as advisory with no production caller.
- Fix: remove the export or rename to `advisoryWaterStressFactor`.
- Positive regression: grep shows no production import; legacy call returns advisory value only.
- Negative regression: applying both multipliers lowers yield twice and fails a band test.
