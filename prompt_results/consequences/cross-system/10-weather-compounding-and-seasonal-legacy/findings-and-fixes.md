# Findings and fixes

Severity-ranked. All findings are **source-verified**; none were runtime-probed.

## Resolved since prior audit

No prior audit output existed for
`prompt_results/consequences/cross-system/10-weather-compounding-and-seasonal-legacy/`
at run time. Overlapping audits in sibling consequence folders are **historical**
only and were not used as current proof.

## W1 (Medium) — Deep-compaction carryover has no settlement writer

- **Where:** `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`; only
  caller `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`.
- **Caller chain:** observation → alert display. No rollover/agronomy pass writes
  `carry.carried` back to `field.deepCompaction`.
- **Persisted before/after:** `field.deepCompaction` unchanged across the year
  boundary despite `DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9`.
- **Ledger effect:** none (display only), while `soilGradingQualityFactor` reads
  the undecayed value.
- **Evidence class:** source-verified.
- **Exact fix:** in the crop-year rollover pass, write
  `field.deepCompaction = deepCompactionCarryover({...}).carried` before
  `soilGradingQualityFactor` runs; keep `COMPACTION_PROJECTION_ID` advisory.
- **Positive regression P1:** compaction 0.8 at day 365 becomes 0.72 at day 1 of
  the next year and the yield drag falls accordingly.
- **Negative regression N1:** the advisory `soil:compaction_projection` never
  changes persisted compaction.

## W2 (Low) — Prior-fall winterisation not recognised after rollover

- **Where:** `src/farmbench/engine/water-rights.ts#winterisationStatus`.
- **Caller chain:** `agronomy-field-weather.ts#settleFieldWeatherAndSoil` Night pass.
- **Persisted state:** `winterisedYearIndex`/`winterisedDay`.
- **Evidence class:** source-verified.
- **Exact fix:** treat a winterisation stamped in the prior year's late season as
  valid through the following spring, or document that winterisation is per-year.
- **Positive regression P2:** a December winterisation prevents a January burst.
- **Negative regression N2:** an unwinterised system past the deadline still bursts.

## W3 (Low) — Unreachable hail guard

- **Where:** `src/farmbench/engine/weather.ts#hailSwathIntensity` lines ~1553-1554:
  `if (perpendicular > width / 2) return 0;` then `if (perpendicular > width) return 0;`.
- **Evidence class:** source-verified.
- **Exact fix:** delete the second guard (dead branch).
- **Positive regression P3:** fields inside the band get intensity in (0,1].
- **Negative regression N3:** fields outside the band get exactly 0.

## W4 (Low) — Second season is not an independent weather sample

- **Where:** `src/farmbench/engine/weather.ts#dailyWeather`.
- **Caller chain:** `weatherForRunDay` → `resolveWeatherForDay` → `dailyWeather`.
- **Evidence class:** source-verified.
- **Exact fix:** include `yearIndex` in the weather RNG coordinate.
- **Positive regression P4:** year 1 and year 2 day 50 differ independently.
- **Negative regression N4:** the same seed/year/day still replays bit-identically.
