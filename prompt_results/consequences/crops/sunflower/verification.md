# Verification — sunflower

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 year-boundary/rotation), `realism_v1` for pollination/head-rot seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `sunflower.json` → 1200 GDD at 6.7/38 C, plant May 1–Jun 15 (opt May 10–30), harvest Oct 1–Nov 10, 2,200 lb/ac, 25¢/lb, 22,000 seeds/ac, 0.9 stand, N ref 50, `fs25_boosted` pollination, flags `row_crop,stubble_crop,pollination_dependent,storage_sensitive`, rotation interval 2; handling 28–32 lb/bu, safe 8–10%, severe 15%.
2. Ky [source-verified]: `WATER_STRESS_KY.sunflower = {overall:0.85, flowering:1.15}` (`src/farmbench/engine/yield.ts:207`).
3. Sclerotinia share [source-verified]: host-group comment and table (`src/farmbench/engine/crop-quality.ts:1646-1663`); `sclerotiniaDiseasePressure` (`src/farmbench/engine/pests.ts:655`); `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2092`).
4. Unit truth [source-verified]: pound lot preserved by `harvestToInventory` (`src/farmbench/engine/harvest.ts`); test weight is a quality band, not a conversion.
5. Contract fallback [source-verified]: `sunflower` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1059`), factor 0.8 (1111).
6. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).

## Replay and year-boundary assertions (to run when authorized)

- Hived vs unhived same seed: assert higher realized pounds with hives at a real hive cost.
- Dry-bean predecessor vs clean: assert Sclerotinia pressure and grade lower for the successor.
- 2,200 lb at 25¢/lb settles as pounds × cents (no bushel conversion).
- Day 365 diff: no reset of stand, pressure, lot quality, ledger or NAV.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
