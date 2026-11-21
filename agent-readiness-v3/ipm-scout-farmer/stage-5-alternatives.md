# Stage 5 — Alternatives

Are beneficial releases and mechanical weed control non-chemical options with real costs and real settlement?

## Intended behavior

`lat.md/precision-agronomy.md#Beneficial insects` says releases are paid, bounded field records that suppress named guilds for a window and reach crop quality through `fieldPestQuality`. `lat.md/compliance-trade.md#Application label checks` and `src/farmbench/engine/application-constraints.ts#weedToolDecision` describe a "cheapest effective tool" ladder: small weeds suit a weeder, medium row-crop weeds a hoe, large weeds need herbicide, with `WEED_TOOL_ECONOMICS` pricing each option.

## What works now

- **Beneficial release is fully functional and settled.** Probe: `release_beneficials {fieldId:'F-001', beneficialId:'lady_beetle'}` → OK, `costCents 72000` (40 ac × 1,800¢/ac), `suppression 0.65`, and a `BEN-0-71-1` record appended to `field.beneficials` with a ledger posting and cash debit (`src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`, `#releaseBeneficials`). The factor reaches settlement through `beneficialFieldFactor(field, clock)` passed into `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:819`).
- **Spraying trades off against beneficials.** Completion filters releases whose `untilDay` is past, so broad-spectrum chemistry ends an active biological program (`src/farmbench/engine/crop-operations.ts:625-642`). That is a genuine strategic tradeoff, not a notice.
- **The mechanical path is reachable and guarded.** `start_work_order {operation:'weed', tool:'weeder'}` → OK (`WO-002`); `activate_work_order` evaluates `weedToolDecision` and refuses large weeds with `WEED_TOO_LARGE_FOR_MECHANICAL` (probe, `src/farmbench/tools/registry-work-order-activation.ts:484-515`). On an allowed pass, completion calls `mechanicalSeedbankAfter` and mutates `field.weedSeedbank` (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `:939-977`).

## What is broken or missing now

- **The non-chemical ladder is effectively unreachable on seed 1 (IPM-15, High).** The opening field has `weedSeedbank` undefined (~0.15), but nightly agronomy escalates it by `+0.06/day` whenever a crop is growing without weed control (`src/farmbench/engine/agronomy.ts:690-703`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `:884-895`). It reaches the `large` threshold (≥0.5) in about six crop-days and saturates at 1.0 in ~15. Probe: after planting + 12 days the field read `weedSeedbank 1`, and activating the weeder order was refused `WEED_TOO_LARGE_FOR_MECHANICAL`. The "small weeds suit the free weeder" branch (`WEED_STAGE_SMALL_MAX = 0.25`) is available for roughly two days after planting, before a stand is worth weeding. The persona's non-chemical alternative is therefore mostly a dead end, and the saturated seedbank also applies the maximum 0.2 quality penalty in `fieldPestQuality` until chemistry is used.
- **Mechanical "real costs" are advisory only (IPM-8, Medium).** `WEED_TOOL_ECONOMICS`, `weedToolEconomics` and `weedLadderCostOrdering` (`src/farmbench/engine/application-constraints.ts:1216-1240`) have no production callers. A weeding work order charges only normal machine fuel/wear and operator time, not the published 800¢/ac weeder or 1,400¢/ac hoe cost or their labour hours. The cost ladder exists in data but never reaches the ledger, so the "cheapest effective tool" economics are not actually compared.
- **Beneficial suppression is not pest-specific in settlement (IPM-12, Medium).** `beneficialFieldFactor` takes the strongest active release's efficacy across *all* releases without checking `targetPestIds` (`src/farmbench/engine/beneficials.ts#beneficialFieldFactor`, `:131-153`). The pest-aware helper `beneficialSuppression` (`:156-182`) is used only to populate the `release_beneficials` response (`src/farmbench/tools/registry/field-work.ts:1225`), never in `fieldPestQuality`. Probe implication: `lady_beetle` (targets soybean aphid) suppresses gray-leaf-spot damage on corn just as strongly as its labelled target.
- Beneficials do not carry across crop years (`releaseBeneficials` filters on `releasedYearIndex`), so the stage-6 "chemistry keeps working across seasons" lens has no biological analogue; that is consistent with the docs.

## Exact fixes

1. **IPM-15:** slow `advanceWeedSeedbank` escape growth (e.g. ≤0.02/day with a stage gate that only starts after emergence) or let `weedStageFromSeedbank` treat ≤0.5 as mechanically controllable, so a weeder/hoe window actually exists. Add a seed-1 regression that a weeder order can complete before seedbank saturation.
2. **IPM-8:** charge `weedToolEconomics(tool).costCentsPerAcre × acres` and `.labourHoursPerAcre` at weeding-work-order completion (or booking) and expose `weedLadderCostOrdering()` in `get_profit_levers`; then the "cheapest effective tool" comparison becomes real.
3. **IPM-12:** pass the dominant pest's id into settlement and use `beneficialSuppression(field, dominantPestId, clock)` as the factor in `fieldPestQuality` instead of the guild-blind `beneficialFieldFactor`.
