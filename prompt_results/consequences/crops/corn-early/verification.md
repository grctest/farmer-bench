# Verification — corn_early

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 year-boundary), `realism_v1` for frost pockets. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `src/farmbench/catalog/data/crops/corn_early.json` → 1250 GDD at 10/30 C, plant Apr 10–May 25 (opt Apr 15–May 5), harvest Sep 5–Oct 15, 195 bu/ac, 460¢/bu, 33,500 seeds/ac, 0.955 stand, N ref 150, flags `row_crop,stubble_crop,storage_sensitive`.
2. Variety [source-verified]: `corn_early_95rm` seed cost 9,408¢/ac vs `corn-95rm` 9,800¢/ac = −4%; disease resistance 0.55; yield potential 0.96 (`src/farmbench/engine/varieties.ts:33-51`).
3. Calibrated window [source-verified]: `CALIBRATED_PLANNING_WINDOWS`-style entry `corn_early` optimal 105–125, 10 °C gate, late tiers 126–140 @0.005/day, 141+ @0.015/day (`src/farmbench/engine/timing-curves.ts:321-330`).
4. Alias [source-verified]: `grainHandlingCropIdFor('corn_early') === 'corn'` (`drying.ts:421`), `waterStressCropIdFor('corn_early') === 'corn'` (`yield.ts:230`), seed bushel crop `corn` (`src/farmbench/catalog/seed-populations.ts:93`).
5. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`src/farmbench/engine/field-history.ts:689`).
6. Harvest horizon [source-verified]: `requiredHarvestHorizonDays('corn_early')` falls to the 365 default (`src/farmbench/engine/run-config.ts:101-109`).

## Replay and year-boundary assertions (to run when authorized)

- Day 365 diff: stand stage/GDD, pest pressure, lot moisture/grade, ledger and NAV unchanged by rollover.
- 730-day second season: harvest posts once; no duplicate lot for the same field-year.
- Frost comparison: same frost event on `corn` and `corn_early` at identical late plant dates → hybrid maturity earlier, no silent re-alias of identity.

## Explicit non-re-probed statements

- No dispatcher path success is asserted.
- Economic figures are catalog/variety inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
