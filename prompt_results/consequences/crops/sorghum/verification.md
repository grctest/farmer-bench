# Verification — sorghum

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 year-boundary), `realism_v1` for hot/dry and frost-tail seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `sorghum.json` → 1300 GDD at 10/38 C, plant May 15–Jul 5 (opt May 25–Jun 20), harvest Sep 15–Oct 31, 110 bu/ac, 450¢/bu, 70,000 seeds/ac, 0.85 stand, N ref 100, flags `stubble_crop,storage_sensitive`; handling 56 lb/bu, safe 13–13.5%, severe 18%.
2. Ky [source-verified]: `WATER_STRESS_KY.corn.overall = 1.3` (`yield.ts:200`) vs `WATER_STRESS_KY.sorghum = {overall:0.65}` (`yield.ts:211`); resolution `waterStressCropIdFor:237`, `waterStressStageFor:282`, consumption in `etDeficitYieldFactor`.
3. Price/profile identity [source-verified]: `grainHandlingCropIdFor('sorghum') === 'sorghum'` (`src/farmbench/engine/drying.ts:421-423`); sorghum test-weight guard `src/farmbench/engine/crop-quality.ts:2788-2789`.
4. Rotation [source-verified]: host group `sorghum_small_grain` (`src/farmbench/engine/crop-quality.ts:1658`).
5. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).
6. Header scope [source-verified]: `HEADER_MISMATCH_LOSS_PCT` (18% field loss + 5% dockage) in `src/farmbench/engine/harvest.ts#headerMismatchOutcome`.

## Replay and year-boundary assertions (to run when authorized)

- Same hot dry site with `sorghum` and `corn`: assert sorghum loses a smaller yield fraction for the same ET deficit.
- Jul 5 planting: assert the stand cannot reach maturity before the seeded Oct frost tail.
- Day 365 diff: no reset of stand, seedbank, lot quality, ledger or NAV.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
