# Stage 6 — Crop loss and quality

**Status:** PARTIAL — whole-field pass, zoned path weaker (F-01, F-02, F-07)

## Claim

A severe `potato_late_blight` outbreak visibly lowers potato yield and grade on
the whole-field harvest, and the downgrade is persisted on the lot and read by
every sale outlet. The profile's own `maxYieldLossPct = 0.5` does **not** feed
`pestSettledValueFactor` for a disease profile; loss comes from
`potatoBlightQuality` (yield) plus `potatoBlightTimingAdjustment` (grade/value).

## Evidence matrix

| Channel | Anchor | Effect at pressure 1 | Class |
|---|---|---|---|
| Daily yield quality | `crop-quality.ts:131` `potatoBlightQuality(1)` = `clamp(1−0.6p, 0.4, 1)` = 0.4; multiplied into `pestQ` at `agronomy.ts` (~1793) | Wildly lowers `cumulativeQuality` → `biologicalYield` × cumulative quality at harvest | source-verified |
| Infection-pressure divisor | `agronomy.ts` `fieldPestQuality` `diseaseFactor = 1 + 0.5×infectionPressure` | Max 1.5 divisor | source-verified |
| Protectant timing | `crop-quality.ts:2222` `potatoBlightTimingAdjustment` | Unsprayed p≥0.55 → `valueFactor 0.6`, grade `sample`; p≥0.3 → `0.85`, `US No. 2`; in-window spray → `clamp(1−0.1p,0.9,1)`, `US No. 1` (or `US No. 2` if p>0.6) | source-verified |
| Potatoes cure grade | `crop-quality.ts:161` `potatoCureOutcome` | `blight ≥ 0.55` → `sample`; `storability < 0.55` → `sample`; `blightPenalty = 0.3×blight`; practice value factor `0.75 + 0.25×storability` | source-verified |
| Lot persistence | `crop-completion-harvest.ts` `harvestToInventory(...)` with `grade = worstGrade([...diseaseGrade...])`, `settledValueFactor × diseaseFactor`, plus `pestEconomics` | Persisted on the lot | source-verified |
| Every sale outlet reads persisted grade | `drying.ts:1474` `effectiveGradeForLot`; `markets.ts:882`; `tools/registry/markets.ts:1271`; `logistics.ts:1870`; `market-channels.ts:212` | Sale price/acceptance uses lot grade, not caller labels | source-verified |
| Zoned lot | `crop-zone-commit.ts#settleZonedHarvest` | Only `harvestQualityOverlay`→`potatoCureOutcome` grade; timing adjustment skipped (F-01) | source-verified |

## Trace

- Yield: daily `qualityProduct` includes `pestQ = fieldPestQuality(...) ×
  potatoBlightQuality(blightPressure)`; harvest computes biological yield from
  `yieldPotentialPerAcre × cumulativeQuality`; a full-season pressure-1 potato
  field therefore settles far below the 550 cwt/ac ceiling.
- Grade: harvest applies `diseaseGrade` from the protectant-window timing rule
  and `quality.grade` from `potatoCureOutcome`, takes `worstGrade`, and writes
  the lot. `effectiveGradeForLot` (with DON floor) is used by spot, contract,
  logistics and channel sale tools.
- Note: `pestValueFactor` is forced to 1 for disease profiles
  (`settlementProfile.kind === 'disease'`), so the 0.5 published `maxYieldLossPct`
  is used by the economic threshold only, never as a direct harvest haircut.
  See F-07.
