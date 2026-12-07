# Stage 5 — Mycotoxin and spoilage

Do `mycotoxinRiskIndex` / `wetBinSpoilageBu` make damp grain spoil and dock?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | storage risk readout; spoilage through Night shrink |
| Reachable | Yes | market Night pass and storage tools |
| Executed | Yes | `mycotoxinRiskIndex` (`drying.ts:918-962`), `wetBinSpoilageBu` (`drying.ts:214-241`) |
| Effective | Yes | risk feeds `sample` grading; spoilage removes bushels |
| Observable | Yes | `grainStorageRiskReadout` (`drying.ts:1402-1418`) |
| Settled/durable | Yes | Night shrink writes inventory loss (`drying.ts:295-319`) |
| Repeatable/economical | Yes | per day/per hour |

## Trace

- `mycotoxinRiskIndex` is moisture × warmth × hours × catalog-derived coefficient, with a DON floor
  composed by `donAdjustedMycotoxinRisk` (`drying.ts:943-961`).
- `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` (`drying.ts:856`); `sampleGradeSuspected` is published at
  `drying.ts:1412` and `effectiveGradeForLot` caps suspect lots to `sample` (`drying.ts:970-1010`).
- `wetBinSpoilageBu = round(qty * (1-(1-rate)^hours) * prepMultiplier)` (`drying.ts:234-240`),
  consumed by the grain Night shrink (`drying.ts:310-319`) and by aeration (`drying.ts:1796-1803`).

## What works

Wet, warm, long-held grain accumulates a real mycotoxin index that changes sale grade, and wet-bin
hours produce real bushel loss each Night. Both are persisted and settle in value.

## What is broken or missing

None found for the mechanics; the entry-time risk uses a weaker context than the sale-grade path
(F-51-M1, stage 2).

## Source symbols

`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`,
`src/farmbench/engine/drying.ts#wetBinSpoilageBu`,
`src/farmbench/engine/drying.ts#effectiveGradeForLot`. Evidence class: source-verified.
