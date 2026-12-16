# Verification — strawberry planting

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for stand-loss/second season), `realism_v1` for weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Profile [source-verified]: `PERENNIAL_PROFILES.strawberry` (`src/farmbench/engine/perennial-blocks.ts:183-198`) → 400 chill, dormant 340–60, thin 90–150, bearing 1, biennial 0.05, target 75, 600,000¢/ac establishment, 12,000 prune, 18,000 thin, 14,000 lb/ac at 110¢.
2. Identity [source-verified]: `isPerennialCropId`; absent from `CROP_IDS`; `PERENNIAL-<fieldId>` structure (`perennial-blocks.ts:274`).
3. Provisional register [source-verified]: `FAST_BEARING_PERENNIAL_PROVISIONAL` (`perennial-blocks.ts:206-213`); haircut fallback 50 (215) overridden by `SOURCE_REGISTER` tolerance through `findSource` (217-231); stamped at harvest (1054-1079); re-disclosed at sale (1234-1245).
4. Bearing gate [source-verified]: age gate (`perennial-blocks.ts:980-981`) passes at age 1, establishment-day guard (982-987) still blocks same-day harvest; once-per-year stamp (975-979) and duplicate-lot guard (1000-1003).
5. Sale/disposal [source-verified]: `sellPerennialFruitLot` (1125-1248), refusal grades (295), disposal (337;1257).
6. Horizon disclosure [source-verified]: `get_perennial_profiles` `inHorizonSaleOutlet` (`src/farmbench/tools/registry/perennial-blocks.ts:590-591`), `get_perennial_status` `paybackBeyondHorizon` (669-690).

## Replay and year-boundary assertions (to run when authorized)

- Establish and harvest the same day → NOT_BEARING; next day → allowed.
- Sold lot: assert `provisionalHaircutPct` equals the register tolerance and `provisionalUnhaircutValueCents` cannot be recovered.
- Duplicate harvest/sale/removal: no second lot, ledger line or salvage.
- Day 365/730: care stamps, history, age, condition, provisional tags unchanged by rollover.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are profile inputs, not realized outcomes.
- Seeds 2/3 and multi-year runs were not executed.
