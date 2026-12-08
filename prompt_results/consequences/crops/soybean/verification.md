# Verification — `soybean`

## Fixed evidence setup

Seed `42`; ruleset `standard`; scenario "standard diversified farm"; observability `full`;
livestock `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365
(730 for rotation/year-boundary). Seed sweep and `realism_v1`: **not re-probed**. No tests, lint,
typecheck, `lat check` or provider.

## Verified in source

1. `soybean.json`: GDD 10/30/1200, plant May 10–Jun 25 (opt May 20–Jun 5), harvest Sep 25–Nov 15,
   ceiling 70, 1150¢/bu, 140,000 seeds/ac, 0.875 stand, N credit 40, N reference 30, flags include
   `pollination_dependent` and `storage_sensitive`.
2. `seed-populations.ts`: `SEED_BUSHEL_CROP.soybean = 'soybeans'` (60 lb/bu); band 90k–220k.
3. `timing-curves.ts`: calibrated window 140–156 with late tiers 157–166 (0.004/day), 167+ (0.012/day);
   RMA final planting day 166; soybean in `CONTRACT_DISCOUNTED_CROPS`? (not listed) and
   `IP_BACKED_SOYBEAN_PROGRAMMES` present.
4. `bees.ts`: soybean sensitivity `light` (0.25).
5. `crop-completion-harvest.ts`: 40 lb/ac N credit applied to soil, half nitrate/half ammonium,
   consecutive-soybean guard.
6. `field-history.ts`: legume predecessor quality credit +2%; bounded 4-season history; unharvested
   markers only pumpkin/dry_bean.
7. `grain-handling.json`: soybean profile, 60 lb/bu test weight, safe storage 11–13%.
8. `drying.ts`: `effectiveGradeForLot` applies persisted DON/germination/bruise/moisture/refusal.

## Could not verify

- `realism_v1` pollination and late-autumn moisture seams.
- Every food-grade/high-oleic outlet.
- Replay/idempotency across the year boundary.

## Queries used

Greps for `soybean`, `pollinationSensitivity`, `legumeNCreditForCrop`,
`legumePredecessorQualityCredit`, `UNHARVESTED_HISTORY_MARKERS`, `IP_BACKED_SOYBEAN_PROGRAMMES`;
reads of `soybean.json`, `grain-handling.json`, `bees.ts`, `yield.ts`, `field-history.ts`,
`crop-completion-harvest.ts`.

## Arithmetic

- Seed population: 140,000 seeds/ac × 0.875 = 122,500 final stand (inside the 90k–220k planted band).
- N credit: 40 lb/ac × 1.12085 = 44.834 kg/ha.

## Enhancement pass

Re-verified with current source (`grep`/`read` only; no bun/harness/provider/lat CLI, no dispatcher probe):

- `field-history.ts:694-698`, `:669-685`, `:711-722`, `:750-782` - unharvested markers are pumpkin/dry_bean only, `withPlantingHistoryQuality` has no caller, and the live fitness factor reads `field.fieldHistory` from `crop-completion.ts:821-825`.
- `withFieldHistory` callers (`crop-completion-harvest.ts:158-169`, `crop-completion.ts:1562-1571`, `crop-operations.ts:1438-1443`, `field-history.ts:408-435`): all pass a yield, so no unharvested marker row can exist today.
- `registry-work-order-harvest.ts:260-265`, `:326-370`, `:629-635` - zoned harvest runs before the dated-window gate and the catalog-window warning; soybean is not in the dated branch.
- `timing-curves.ts:51-58`, `:433-450`; `crop-completion.ts:826-831` - calibrated planting factor applies late tiers only.
- `crop-completion-harvest.ts:576-641` - wet/shatter loss and the soil-only legume N credit.
- `bees.ts:630`, `:655-657`, `:690-709` - soybean pollination sensitivity is `light` (0.25).
- `scheduler/index.ts:1055-1091`, `crop-zone-commit.ts:488-500`, `crop-zones.ts:1071-1092` - zoned harvest settlement inputs (NEW-01).

Could not be settled from source: pollination effect on realized yield (needs-runtime). Evidence-class
summary for this pass: source-verified for all dispositions; runtime-probed: none; historical: none.

