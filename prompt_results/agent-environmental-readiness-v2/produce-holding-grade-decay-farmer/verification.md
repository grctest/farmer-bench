# Verification

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**. No dispatcher probe, model provider, test suite, check chain or lat CLI was run.

## What was verified

- `produceHoldingProfileForCrop` resolves by persisted crop id and `handling_class === 'produce'` (`src/farmbench/engine/crop-quality.ts:714-721`).
- `produceHoldingLoss` prices base holding time plus bounded chill/heat/dry/wet shares, and returns a grade of `chilled`, `rotted` or null (`src/farmbench/engine/crop-quality.ts:753-801`).
- The produce branch of `advanceStoredCropQuality` runs on the Night agronomy pass and writes `valueCents`, optional `grade`, `storageLossPct` and `chillingPct` to the lot (`src/farmbench/engine/crop-quality.ts:1367-1412`; `src/farmbench/engine/agronomy.ts:2137-2144`).
- `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` is applied to root monthly loss at Night (`src/farmbench/engine/crop-quality.ts:1443-1467`).
- `hold_produce` validates physical temperature/RH, persists them, and returns projected loss/grade without writing the decay itself (`src/farmbench/tools/registry/storage.ts:2504-2599`).
- The decay write-down has no ledger parameter or posting; `settleAgronomyCharges` covers only burst-pipe and weed charges (`src/farmbench/engine/agronomy-charges.ts:11-89`).
- NAV sums `lot.valueCents` (`src/farmbench/engine/scoring.ts:565-569`), and spot pricing reads `effectiveGradeForLot`/`settledLotPriceCents` (`src/farmbench/engine/markets.ts:763-794`).

## What was not verified

- No paired clamp-vs-warm 365-day counterfactual and no fixed-seed profit delta.
- No runtime confirmation that every outlet prices the decayed grade identically.
- No test or check chain was run, per the audit brief.

## rg queries used

- `produceHoldingLoss|produceHoldingProfileForCrop|ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER|harvestQualityOverlay|produceHolding`
- `advanceStoredCropQuality`
- `clampCondition|clampHoldDays|ventilationOn|cellarTemperatureC|cellarHumidityPct`
- `function settleAgronomyCharges|export function settleAgronomyCharges|storage|inventory|produce|quality` scoped to `crop-operations.ts`
- `lot\.grade|effectiveGradeForLot|settledLotPriceCents|spotQuoteForLot` scoped to `market*.ts`

## Evidence summary

- `source-verified`: 3 findings (0 High, 2 Medium, 1 Low).
- `committed-artifact`: not used.
- `runtime-probed`: none.
- `historical`: none.

## Evidence classes by stage

| Stage | Class |
|---|---|
| 1 Orientation | source-verified |
| 2 Profile | source-verified |
| 3 Decay | source-verified |
| 4 Clamp | source-verified |
| 5 Profit | not verifiable; no runtime probe |
