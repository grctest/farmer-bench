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
- Re-verified: `soil-grading.ts:145,158-214` defines the carry; the only use of
  `DEEP_COMPACTION_ANNUAL_PERSISTENCE` is line 203; the only caller is
  `observe-alerts.ts:2418-2451`, whose alert data still advertises
  `settlementInput: true` (source-verified).

## W2 (Low, corrected) — Prior-fall winterisation not recognised after rollover

- **Where:** `src/farmbench/engine/water-rights.ts#winterisationStatus`.
- **Caller chain:** `agronomy-field-weather.ts#settleFieldWeatherAndSoil` Night pass.
- **Persisted state:** `winterisedYearIndex`/`winterisedDay`.
- **Evidence class:** source-verified.
- **Exact fix:** treat a winterisation stamped in the prior year's late season as
  valid through the following spring, or document that winterisation is per-year.
- **Positive regression P2:** a December winterisation prevents a January burst.
- **Negative regression N2:** an unwinterised system past the deadline still bursts.
- **Correction (enhancement pass):** the core claim is true -
  `water-rights.ts:965-969` only accepts a winterisation stamped in the current
  or a future year. But P2 as written is unreachable: `overdue` requires
  `day > WINTERISATION_DEADLINE_DAY = 280` (`water-rights.ts:927,972`), so a
  January cold snap can never burst regardless of winterisation. The valid
  repro is a cold snap after day 280 of the year following the winterisation.
  Improved P2: stamp winterisation on year 0 day 340, then force a cold snap on
  year 1 day 290 - it must not burst; N2 remains an unwinterised field on the
  same day, which bursts (source-verified).

## W3 (Low) — Unreachable hail guard

- **Where:** `src/farmbench/engine/weather.ts#hailSwathIntensity` lines ~1553-1554:
  `if (perpendicular > width / 2) return 0;` then `if (perpendicular > width) return 0;`.
- **Evidence class:** source-verified.
- **Exact fix:** delete the second guard (dead branch).
- **Positive regression P3:** fields inside the band get intensity in (0,1].
- **Negative regression N3:** fields outside the band get exactly 0.
- Re-verified: `weather.ts:1553-1554` still returns 0 at
  `perpendicular > width / 2` before the `perpendicular > width` guard, which is
  therefore dead (source-verified).

## W4 (Low, corrected) — Second season is not an independent weather sample

- **Where:** `src/farmbench/engine/weather.ts#dailyWeather`.
- **Caller chain:** `weatherForRunDay` → `resolveWeatherForDay` → `dailyWeather`.
- **Evidence class:** source-verified.
- **Exact fix:** include `yearIndex` in the weather RNG coordinate.
- **Positive regression P4:** year 1 and year 2 day 50 differ independently.
- **Negative regression N4:** the same seed/year/day still replays bit-identically.
- **Correction (enhancement pass):** `weather.ts:369-449` still keys every draw
  on `day` only (`uniform(seed,'weather',day,...)`), so the finding holds, but
  its scope is incomplete: `convectiveCellForDay` (`:334-345`),
  `hailSwathIntensity` (`:1545-1547`) and the storm-gust draw (`:1983`) share the
  same day key. Improved fix: thread `yearIndex` through every weather RNG
  coordinate (or derive a per-year weather seed), not only `dailyWeather`, so
  hail/convective/storm draws also differ between seasons (source-verified).

## New findings (enhancement pass)

None. The re-read of the climate, hail, soil-grading and water-rights surfaces
found no additional defect beyond W1-W4 with the required evidence standard.

## Enhancement pass summary

| ID | Original severity | Disposition | Current evidence |
|---|---|---|---|
| W1 | Medium | Confirmed | `soil-grading.ts:145,203`; `observe-alerts.ts:2418-2451` |
| W2 | Low | Corrected | `water-rights.ts:927,965-972` (P2 day unreachable) |
| W3 | Low | Confirmed | `weather.ts:1553-1554` |
| W4 | Low | Corrected | `weather.ts:369-449`; scope extends to `:334-345,1545-1547,1983` |

Counts: 2 confirmed / 2 corrected / 0 invalidated / 0 new. Nothing needed
runtime: no dispatcher probe was authorized and runtime was not re-probed.
