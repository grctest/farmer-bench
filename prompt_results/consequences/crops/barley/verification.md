# Verification — barley

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 Fusarium/rotation), `realism_v1` for zone/weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `barley.json` → 1100 GDD at 4/28 C, plant Mar 20–Apr 25 (opt Mar 25–Apr 10), harvest Jul 5–Aug 10, 95 bu/ac, 450¢/bu, 90 lb/ac seed, 0.85 stand, N ref 80, flags `stubble_crop,storage_sensitive,straw_yielding`; handling 48 lb/bu, safe 12–13%, severe 15%.
2. Protein [source-verified]: `barleyProteinPctFromNitrogen` = `9.5 + (effectiveN − 60) × 0.022` clamped 7–16%, top-dress 1.6 / side-dress 1.2 (`src/farmbench/engine/crop-nutrients.ts`); malting band 9–12.5% in `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1930`) and `lat.md/crops.md:110`.
3. Sale gate [source-verified]: `settledLotPriceCents` caps malting with germination < 95% to feed and DON ≥ reject risk to sample (`src/farmbench/engine/market-sale-paths.ts:476+`); `cropQualityRefusal`/`saleRefusalFor` (157).
4. Contract mode [source-verified]: `barley` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1056`); factor 0.8 (1111).
5. Spray window [source-verified]: `CROP_SPRAY_WINDOWS` + `cropSprayWindowAlert` (`src/farmbench/engine/pests.ts`), stated in `lat.md/crops.md:98`.
6. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).

## Replay and year-boundary assertions (to run when authorized)

- Excess N → protein > 12.5% → feed at every outlet.
- Wet lot + hot bin → DON/germination decay → sample/feed, never malting.
- Day 365 diff: no reset of stand, pressure, stubble, lot grade, ledger or NAV.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
