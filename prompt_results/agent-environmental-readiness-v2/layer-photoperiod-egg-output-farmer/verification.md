# Verification

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**. No dispatcher probe, model provider, test suite, check chain or lat CLI was run.

## What was verified

- `setLayerLightProgram` validates 8-18 hours, persists `photoperiodHours` on the first laying/rearing batch, and returns `costCents: 0` with no ledger write (`src/farmbench/engine/poultry.ts:395-425`).
- `layerLayMultiplier` maps light to `clamp((light - 10)/4, 0, 1)`, then multiplies by shell and age factors (`src/farmbench/engine/poultry.ts:466-478`).
- `layerProductionFactor` applies `0.15` for a batch with a molt stamp and weights all laying batches (`src/farmbench/engine/poultry.ts:507-535`).
- The daily egg accrual consumes that multiplier in the live livestock tick (`src/farmbench/engine/livestock-tick-helpers.ts:344-347`, `542-550`).
- `advanceLayerProgramNight` is called from the labour Night pass and handles rearing/molt recovery only (`src/farmbench/engine/labor-system.ts:504`; `src/farmbench/engine/poultry.ts:636-720`).
- Egg lots are minted by `perform_species_chore action=collect_eggs` with a deterministic id and a grade from `eggChoreGrade` (`src/farmbench/engine/species-husbandry.ts:346-444`, `90-114`).
- `shellQualityPct` is written only at batch seed/placement, molt, and molt recovery (`src/farmbench/engine/poultry.ts:163`, `370`, `451`, `678`).
- Egg inventory is part of NAV through `state.inventory` (`src/farmbench/engine/scoring.ts:565-569`).

## What was not verified

- No fixed-seed maintained-versus-short-day lighting season, and no revenue or NAV delta.
- No molt-versus-no-molt paired run.
- No test or check chain was run, per the audit brief.

## rg queries used

- `layerLayMultiplier|STIMULATORY_LIGHT_HOURS|advanceLayerProgramNight|lightHours|LAY_LIGHT|molt|poultryFlockObservation|poultryNextActions`
- `layerProductionFactor|productUnits|eggs|advanceLayerProgramNight|poultryFlockObservation`
- `layerProductionFactor`
- `layerCycle`
- `shellQualityPct`
- `function eggChoreGrade|eggChoreGrade|shellQualityPct`

## Evidence summary

- `source-verified`: 5 findings (0 High, 3 Medium, 2 Low).
- `committed-artifact`: not used.
- `runtime-probed`: none.
- `historical`: none.

## Evidence classes by stage

| Stage | Class |
|---|---|
| 1 Orientation | source-verified |
| 2 Light programme | source-verified |
| 3 Lay response | source-verified |
| 4 Night write | source-verified |
| 5 Profit | not verifiable; no runtime probe |
