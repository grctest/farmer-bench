# Verification — soybean

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 rotation), `realism_v1` for pollination/late-autumn moisture. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `soybean.json` → 1200 GDD at 10/30 C, plant May 10–Jun 25 (opt May 20–Jun 5), harvest Sep 25–Nov 15, 70 bu/ac, 1,150¢/bu, 140,000 seeds/ac, 0.875 stand, N ref 30, N credit 40, `light` pollination, flags `row_crop,stubble_crop,pollination_dependent,storage_sensitive`; 60 lb/bu, safe 11–13%, severe 18% (`grain-handling.json`).
2. Ky [source-verified]: `WATER_STRESS_KY.soybean = {overall:0.85, R1_R2:0.5, R3_R5:1.1}` (`src/farmbench/engine/yield.ts:201`), stage mapping at `yield.ts:263-266`.
3. Rotation [source-verified]: `legumeNCreditForCrop` (`src/farmbench/engine/crop-zones.ts:1505`); `rotationQualityCreditEligibleSuccessor` (`src/farmbench/engine/crop-quality.ts:636`); +2% predecessor credit except canola (`refinedRotationQualityFactor`).
4. Specialty [source-verified]: `IP_BACKED_SOYBEAN_PROGRAMMES` (`src/farmbench/engine/timing-curves.ts:1114`); programme gates in `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`.
5. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).
6. Sale [source-verified]: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`); `cropQualityRefusal`/`saleRefusalFor` (`src/farmbench/engine/crop-quality.ts`, `market-sale-paths.ts:157`).

## Replay and year-boundary assertions (to run when authorized)

- Day 365 diff: stand, pathogen pressure, N credit, lot grade/moisture, ledger, NAV unchanged by rollover.
- 730-day rotation: credit banked once per crop-year; no double credit on replant/replay.
- Consecutive soybean: pressure rises, credit not inflated.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic numbers are catalog sums, not realized run results.
- Seeds 2/3 and 730-day runs were not executed.
