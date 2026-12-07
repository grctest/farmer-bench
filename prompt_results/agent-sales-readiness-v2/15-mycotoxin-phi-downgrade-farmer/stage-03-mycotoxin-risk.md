# Stage 3 - Mycotoxin risk

Find live callers of `mycotoxinRiskIndex`; does wet holding raise a risk that
reaches grading?

## Trace

`mycotoxinRiskIndex(moisture, grainTempC, storageHours, context)`
(`src/farmbench/engine/drying.ts:918`) = `wetness * warmth * hours *
coefficient`, composed with field DON through `donAdjustedMycotoxinRisk`
(`crop-quality.ts:1873`).

Live callers (searched `src/`):

- `effectiveGradeForLot` via `ownMycotoxinRiskIndexForCoStorage`
  (`drying.ts:1144-1158`, `:970-1064`): risk >= `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`
  (50) returns `sample`.
- `sell_spot` (`markets-tool-sell-spot.ts:573`) feeds `settlementGradeCapForLot`
  (`:583-603`).
- `grainStorageRiskReadout` (`drying.ts:1369`) and `preSaleStorageRiskView`.
- `bin-entry.ts:162`.
- Observation risk (`observe-views.ts:809`).

Wet holding therefore raises risk, and risk reaches grade (`sample`) and thus
the 15% settlement haircut. The contexts differ, though: the sale path passes the
catalog profile but not `donRiskPct` (`markets-tool-sell-spot.ts:581`), the
observation passes `donRiskPct` but no profile (`observe-views.ts:813`), and
`grainStorageRiskReadout` passes neither (`drying.ts:1369`). DON still reaches a
refusal separately through `settledLotPriceCents` -> `cropQualityRefusal`
(`market-sale-paths.ts:524-548`, `crop-quality.ts:2312-2320`).

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Risk formula | moisture/temp/hours | drying.ts:918-962 | source-verified |
| Don composition | `donAdjustedMycotoxinRisk` | crop-quality.ts:1873-1885 | source-verified |
| Threshold | 50 -> sample | drying.ts:856, 1063 | source-verified |
| Sale caller | sell_spot | markets-tool-sell-spot.ts:573-603 | source-verified |
| Effective grade | `effectiveGradeForLot` | drying.ts:970 | source-verified |
| Context mismatch | profile vs don vs neither | markets-tool-sell-spot.ts:581; observe-views.ts:813; drying.ts:1369 | source-verified |

## Assessment

Risk is live and consequential. Two readouts can disagree on the same lot
(F15-3).
