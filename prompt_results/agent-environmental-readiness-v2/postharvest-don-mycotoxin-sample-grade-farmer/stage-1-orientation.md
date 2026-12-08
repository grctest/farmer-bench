# Stage 1 - Orientation

Does the lot readout expose moisture, temperature, wet-holding hours and field DON risk before sale?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Lot sales slice | `saleableLots` rows | `src/farmbench/engine/observe-views.ts:793-859` | source-verified |
| Moisture disclosed | `quality.moisturePct` | `src/farmbench/engine/observe-views.ts:846` | source-verified |
| Wet-holding hours disclosed | `wetHoldingHours`, `wetHoldingLimitHours` | `src/farmbench/engine/observe-views.ts:851-852` | source-verified |
| Field DON folded in | `{ donRiskPct: lot.donRiskPct }` | `src/farmbench/engine/observe-views.ts:813` | source-verified |
| Temperature disclosed / used | **No** - index uses literal `20` | `src/farmbench/engine/observe-views.ts:811` (also `observe-views-slices.ts:318`) | source-verified |
| Sample suspicion flag | `sampleGradeSuspected` at threshold | `src/farmbench/engine/observe-views.ts:849-850` | source-verified |
| Authoritative quote alongside | `spotQuoteForLot` | `src/farmbench/engine/observe-views.ts:823` | source-verified |

## Per-stage trace

- **Tool / schema:** `get_observation` sales slice (and related storage views).
- **Registration / availability:** observe domain, every phase.
- **Handler:** `readGrainLotQuality` plus `mycotoxinRiskIndex`.
- **Engine mutation:** none (read-only).
- **Scheduler / Night caller:** lot moisture/wet hours are written by storage and harvest systems.
- **Persisted state / invariants:** `moisturePct` in [0,100], `wetHoldingHours` >= 0, `donRiskPct` in [0,100] (`state/invariants-foundation.ts:146`).
- **Observation / alert:** the row reports the index and sample suspicion.
- **Ledger / NAV:** none.

## Notes

Moisture, wet-holding hours and field DON are exposed, but the "temperature" leg is a literal `20`, so the disclosed index is not the lot's actual-temperature index. See MYC-01.
