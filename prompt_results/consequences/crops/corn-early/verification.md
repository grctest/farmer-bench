# Verification — `corn_early`

## Fixed evidence setup

Seed `42`; ruleset `standard`; scenario "standard diversified farm"; observability `full`;
livestock `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365
(730 for year-boundary). Prompt's seed sweep and `realism_v1` frost-pocket runs: **not re-probed**.
No tests, lint, typecheck, `lat check` or provider were run.

## Verified in source

1. Catalog: `corn_early.json` GDD 10/30/1250, plant Apr 10–May 25 (opt Apr 15–May 5), harvest
   Sep 5–Oct 15, ceiling 195, 460¢/bu, 33,500 seeds/ac, 0.955 stand, N reference 150.
2. `seed-populations.ts`: `SEED_BUSHEL_CROP.corn_early = 'corn'`; band 25k–45k.
3. `timing-curves.ts`: calibrated window 105–125 with late tiers from 126; `REPLANT_TRIGGERS` has
   no `corn_early`; `FLOWERING_HEAT_RULES` has no `corn_early` but `floweringHeatGroup` maps it to
   corn.
4. `yield.ts`: `waterStressCropIdFor` maps `corn_early → corn`.
5. `drying.ts`: `grainHandlingCropIdFor` maps `corn_early → corn`; no `corn_early` grain-handling
   profile exists in `grain-handling.json`.
6. `calibrated-finance.ts`: APH 187.2, final planting day 155.
7. `varieties.json`: `corn_early_95rm` has `crop_id: corn`, maturity −8, yield 96%, disease 55%,
   seed premium −4%.
8. `crop-completion.ts`: stand target uses catalog GDD 1250; variety disease resistance scales pest
   weight.

## Could not verify

- Frost-escape comparison `corn` vs `corn_early` at seed 42 (no runtime).
- Alert coverage and every sale outlet.
- Replay/idempotency.

## Queries used

Symbol greps over `src/farmbench` for `corn_early`, `REPLANT_TRIGGERS`, `floweringHeatGroup`,
`waterStressCropIdFor`, `grainHandlingCropIdFor`, `varietySeedCostCentsPerAcre`; reads of the five
crop JSONs, `grain-handling.json`, `varieties.json`, `timing-curves.ts`, `phenology.ts`,
`crop-completion.ts`.

## Arithmetic

- −8-day maturity offset is a variety trait (`varieties.json:8`); the crop-level earliness is the
  1250 vs 1425 GDD target and the earlier calendar windows.
- APH 187.2 = 195 × 0.96 (`calibrated-finance.ts:130-152`).

## Enhancement pass

Re-verified against current source (seed 42, standard ruleset, 365-day horizon; runtime not
re-probed):

- `timing-curves.ts:522-580` (`REPLANT_TRIGGERS`; no `corn_early`), `:592-594`;
  `crop-zones.ts:1587-1612` - thin-stand advice remains unreachable for the hybrid.
- `registry-work-order-harvest.ts:263-265`, `:326-370`, `:629-635` - dated-window gate and warning
  are bypassed by the zoned path used in standard mode.
- `timing-curves.ts:351-359`, `:433-450`; `crop-completion.ts:826-831` - no early-planting tier.
- `field-history.ts:669-685`, `:694-698`, `:750-782`; `crop-completion.ts:821-833` - unharvested
  carryover unreachable for the hybrid.
- `crop-completion.ts:420-427`, `:1063`; `catalog/varieties.ts:40-52`; `varieties.json:4-13` -
  SKU alias reachability and pest-weight arithmetic.
- `calibrated-finance.ts:130-133`, `:135-160` - the 0.96 APH duplication is documented intent, so
  E-06 is invalidated.

Could not re-verify: runtime frost escape `corn` vs `corn_early`, alert coverage, replay.

Queries used: `grep`/`read` for `corn_early`, `REPLANT_TRIGGERS`, `hasReplantTriggerForCrop`,
`CALIBRATED_PLANTING_WINDOWS`, `calibratedPlantingYieldFactor`, `resolveVarietyTraits`,
`varietiesForCropFromCatalog`, `grainHandlingCropIdFor`, `floweringHeatGroup`, `waterStressCropIdFor`,
`RMA_CROP_PROFILES`, `UNHARVESTED_HISTORY_MARKERS`, `withPlantingHistoryQuality`,
`createZonedHarvestWorkOrder`.

Evidence-class summary: all enhancement claims source-verified; committed-artifact: catalog values
(`corn_early.json`, `varieties.json`); runtime-probed: none; historical: none relied on.

Note: the prompt's implementation-map files `lat.md/agent-readiness.md`,
`lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` do
not exist in the current tree (stale references); `lat.md/crops.md` and `lat.md/crop-operations.md`
were used instead.
