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

## Enhancement pass

Re-verified every finding against current `src/farmbench` (no runtime re-probe; seed 42, standard
ruleset, "standard diversified farm", horizon 365 unless noted).

- **Re-verified:** O-01 (`field-history.ts:669-685` no caller; `:694-698` markers are pumpkin and
  dry_bean only; `:750-782` host-group comparison and oats is `sorghum_small_grain` per
  `crop-quality.ts:1612-1623`), O-02 (`registry-work-order-planting.ts:882-905`;
  `crop-completion.ts:718-734`), O-04 (`timing-curves.ts:369-374`, `:433-450`;
  `crop-completion.ts:826-831`; zoned path `crop-zones.ts:480`), O-05
  (`timing-curves.ts:956-971`, `:1019-1029`), O-06 (`timing-curves.ts:369-374`, `:424`),
  O-07 (`drying.ts:905-909`; `harvest.ts:275-297`; `crop-quality.ts:2637-2673`).
- **Re-graded:** O-03 Medium -> Low (harvest delay is already priced; the gate is limited to
  `dry_bean`/`sugar_beet`/year-offset crops at `registry-work-order-harvest.ts:326-343`).
- **New:** NEW-01 replant deadline 130 (`timing-curves.ts:535-539`) vs final planting day 120
  (`:956-971`) with no coverage readout in `get_replant_advice` (`observability.ts:2706-2752`).
- **Confirmed at the artifact level:** `oats.json` (32 lb/bu basis 2.5 bu/ac seed, Mar 20-Apr 25
  planting, Apr 1-15 optimum, Jul 5-25 harvest, 90 bu/ac, 400¢/bu, N 60, flags), `core/units.ts:29-37`,
  `seed-populations.ts:89-98`, `grain-handling.json:71-92`, `intercropping.ts:64-70`,
  `crop-completion-harvest.ts:1520-1557`.
- **Could not re-verify:** runtime planting/harvest/storage behaviour, every feed/contract outlet,
  and full alert coverage - unchanged from the original pass; runtime not re-probed.

Queries used in this pass: grep for `withPlantingHistoryQuality`, `UNHARVESTED_HISTORY_MARKERS`,
`unharvestedCarryoverFitnessFactor`, `ROTATION_PATHOGEN_HOST_GROUPS`, `withFieldHistory`,
`wetHoldingHours`; reads of `field-history.ts:640-799`, `crop-completion.ts:480-849`,
`registry-work-order-planting.ts:740-1029`, `registry-work-order-harvest.ts:180-429`,
`timing-curves.ts:40-159,340-469,920-1029`, `drying.ts:100-179,1240-1419`,
`crop-quality.ts:1600-1719,2540-2769`, `crop-completion-harvest.ts:120-179,1260-1369`, `oats.json`,
`grain-handling.json`.

Evidence classes: source-verified for every finding and the new one; committed-artifact for the
catalog values. No runtime-probed or historical claims were added.
