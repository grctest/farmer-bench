# Verification - corn (early hybrid)

Runtime: **not re-probed**. No dispatcher probe, test, lint, typecheck, `lat check`
or provider was run. All checks are source-derived or committed-artifact.

## Run identity

Seed `1` (repeats `2`, `3` specified), ruleset `standard`, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 for next-season). No seeded draws executed.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Catalog identity | GDD 10/30/1250, window Apr 10-May 25, optimum Apr 15-May 5, harvest Sep 5-Oct 15, 195 bu/ac, flags row/stubble/storage | `catalog/data/crops/corn_early.json` |
| 2 | Own calibrated planting window | 105-125 | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` :345-... |
| 3 | Alias to corn for seed bushel weight | yes | `seed-populations.ts#SEED_BUSHEL_CROP` :93
| 4 | Alias to corn for water-stress Ky | yes | `yield.ts#waterStressCropIdFor` :222-246 |
| 5 | Alias to corn for grain-handling/drying | yes | `drying.ts#grainHandlingCropIdFor` :420
| 6 | Alias to corn for elevator/market quote | yes | `elevator.ts` :479; `markets.ts` :781
| 7 | Alias to corn for postharvest and harvest settlement | yes | `postharvest.ts` :198; `crop-completion.ts` :418, :469; `crop-completion-harvest.ts` :514
| 8 | Ceiling not replaced by corn's 220 | yes - yield potential reads the catalog row's own `yield_ceiling` | `crop-completion.ts` :1036; `yield.ts#yieldPotential` :17-25
| 9 | Variety yield factor | 0.96 on `corn_early_95rm` | `varieties.json`; `crop-completion.ts#resolveVarietyTraits` :452
| 10 | Disease rating | 55% -> pest weight 0.835 | `varieties.json`; `crop-completion.ts` :1061-1071
| 11 | Seed premium | -4% applied at seed purchase | `inputs.ts` :245
| 12 | Replant trigger | absent for corn_early | `timing-curves.ts#REPLANT_TRIGGERS` :522-580
| 13 | Harvest window gate | not enforced for corn_early | `registry-work-order-harvest.ts` :324-360
| 14 | RMA final planting | 155 vs corn 151; catalog hybrid window ends 145 | `calibrated-finance.ts` :143, :158
| 15 | Rotation-quality identity | corn and corn_early not unified | `crop-quality.ts` :1612-1640, :1685-1712

## Replay and year-boundary assertions

- Harvest summaries are keyed by field/crop/year and are idempotent; a repeated
  completion cannot re-post seed or crop effects.
- A mature unharvested hybrid stand persists across day 365 with its stand and
  soil state; no phantom grain or straw lot is created.
- No unharvested marker exists for the hybrid, so the next season sees no carryover
  haircut (E-01).

## Explicit non-reprobed statements

- The frost-escape comparison (same frost event against `corn` and `corn_early`)
  was not run; it is an arithmetic claim from the 1,250 vs 1,425 GDD targets and
  the earlier windows.
- 365/730-day stand, yield and storage trajectories are source-derived only.
- Catalog magnitudes are `confidence: low` estimates.
