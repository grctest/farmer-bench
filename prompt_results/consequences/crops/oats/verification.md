# Verification — `oats`

## Fixed evidence setup

Seed `42`; ruleset `standard`; scenario "standard diversified farm"; observability `full`;
livestock `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365
(730 year-boundary). Seed sweep and `realism_v1` cool-site/wet-harvest seams: **not re-probed**.
No tests, lint, typecheck, `lat check` or provider.

## Verified in source

1. `oats.json`: GDD 4.4/29/1100, plant Mar 20–Apr 25 (opt Apr 1–15), harvest Jul 5–25, ceiling 90,
   400¢/bu, seed 2.5 bu/ac, 0.85 stand, N 60, flags `stubble_crop`, `storage_sensitive`,
   `straw_yielding`.
2. `core/units.ts`: `BUSHEL_WEIGHT_POUNDS.oats = 32`.
3. `seed-populations.ts`: `SEED_BUSHEL_CROP.oats = 'oats'`; count row 15,500 seeds/lb; band
   500k–1.8M planted.
4. `grain-handling.json:71-92`: oats profile with `test_weight_lb_per_bu` 32, safe storage 12–13%,
   high mould-risk notes.
5. `timing-curves.ts`: calibrated `spring_grain` 91–115 with late tier from 122 (0.01/day); oats
   replant trigger threshold 1,054,000 / target 1,240,000 / deadline 130 (`:533-539`); final
   planting day 120.
6. `registry-work-order-planting.ts`: integer `seedUnits` requirement (`:882-905`); population
   factor `min(1, seedUnits/targetUnits)` (`:996-1003`).
7. `intercropping.ts:64-70`: `oats_nurse` companion profile (0.9 competition, 20 kg/ha N, 1800 kg/ha
   forage).
8. `crop-completion-harvest.ts:1520-1557`: straw lot from the `straw_yielding` flag.

## Could not verify

- Runtime seeding/harvest/storage behaviour.
- Every feed/contract outlet.
- Alert coverage.

## Queries used

Greps for `oats`, `SEED_BUSHEL_CROP`, `BUSHEL_WEIGHT_POUNDS`, `REPLANT_TRIGGERS`,
`effectivePlantingSeedRate`, `seedUnits`, `oats_nurse`, `straw_yielding`; reads of `oats.json`,
`grain-handling.json`, `units.ts`, `seed-populations.ts`, `timing-curves.ts`,
`registry-work-order-planting.ts`, `intercropping.ts`.

## Arithmetic

- Seed population: 2.5 bu/ac × 32 lb/bu × 15,500 seeds/lb = 1,240,000 seeds/ac → matches
  `REPLANT_TRIGGERS.oats.targetPlantsPerAcre`.
- Thin-stand threshold 1,054,000 = 1,240,000 × 0.85 (`timing-curves.ts:533-539`).
