# Verification

## Run identity

Seed 1 (repeat 2, 3 specified), `standard` (realism_v1 where zoned/regime matters),
full observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365 days (730 for legacy).

## Non-re-probed statements (explicit)

- **No runtime probe was run.** No minimal fixed-seed public-dispatcher probe was
  authorized; no calls or hashes are recorded.
- **No tests, lint, typecheck, `lat check`, full checks or live providers were run.**
- All verdicts are source-derived.

## Source-derived checks

| Check | Result | Symbol |
|---|---|---|
| Weather is deterministic from seed/day/regime | pass | `weather.ts#dailyWeather` |
| Weather is independent across years | **fail (low)** — day-keyed draws | `weather.ts#dailyWeather` |
| Compound campaigns have a live caller | pass | `events.ts:868` |
| Compounding is emergent from settlement order | pass | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Soil water bounded | pass | `soil.ts#updateSoilWithFlux` |
| Pest pressure bounded | pass | `pests.ts#pestAddBasisPoints` |
| Rotation inoculum feeds yield factor | pass | `crop-quality.ts:672-673` |
| Perennial legacy bounded 0.6..1.2 | pass | `perennial-blocks.ts#perennialBlockFactor` |
| Tile blowout creates a priced repair | pass | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Burst repair clears stamp and cost marker once | pass | `water-rights.ts#clearBurstFromField` |
| Frost gate parity asserted | pass | `water-operations.ts#frostHarvestGateForField` → `weather.ts#assertFrostHarvestGateParity` |
| Deep-compaction carryover settles | **fail (medium)** — display only | `soil-grading.ts#deepCompactionCarryover` |

## Replay and year-boundary assertions

- Weather replay is deterministic for the same seed/day/regime.
- Pest pressure, field history, perennial `yieldHistory`, `frostInjuryPct` and
  `burstUntilDay` persist across rollover (no silent clear).
- `hailSwathIntensity` is seeded by day and computed from stable field-id geometry,
  so the swath replays identically and still spares out-of-band fields.
- **Open assertion:** `deepCompactionCarryover`'s carried factor is never written
  back, so the claimed annual persistence at the year boundary is not settled (W1).

## Enhancement pass

Re-verified against current source on the enhancement pass (no runtime re-probe;
no dispatcher probe authorized):

- **Re-verified in source:** W1 (`soil-grading.ts:145,203`,
  `observe-alerts.ts:2418-2451` - `settlementInput: true` with no writer), W3
  (`weather.ts:1553-1554`).
- **Corrected:** W2 - core claim true (`water-rights.ts:965-969`), but the
  "January burst" regression is unreachable because `overdue` needs
  `day > 280` (`water-rights.ts:927,972`); W4 - day-keyed draws confirmed
  (`weather.ts:369-449`) and the scope extended to `convectiveCellForDay`,
  `hailSwathIntensity` and storm-gust.
- **Invalidated:** none. **New:** none.

Queries used:
`grep deepCompactionCarryover|DEEP_COMPACTION_ANNUAL_PERSISTENCE|deepCompaction`,
`grep winterisationStatus|winterisedYearIndex|winterisedDay`,
`grep hailSwathIntensity`,
`grep function dailyWeather|function weatherForRunDay|function resolveWeatherForDay`,
`grep WINTERISATION_DEADLINE_DAY`, plus reads of `soil-grading.ts`, `weather.ts`,
`water-rights.ts`, `agronomy-field-weather.ts` and `observe-alerts.ts`.

Evidence-class summary: all enhancement claims are **source-verified**; none are
runtime-probed. Counts: 2 confirmed / 2 corrected / 0 invalidated / 0 new.
