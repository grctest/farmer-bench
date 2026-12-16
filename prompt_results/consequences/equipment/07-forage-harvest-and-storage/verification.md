# Verification - forage harvest and storage

## Source-derived checks (performed)

- `equipment.json`: baler (75 hp, 1.5 m), forage cutter (75 hp, 4.6 m, 5.5 ac/h,
  scope alfalfa/cover_mix), roller (75 hp, 6.1 m), mulcher (75 hp, 4.6 m, 8 ac/h);
  none in `starting_fleet`.
- `forage.ts`: `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2`,
  `WET_BALING_SEVERE_MOISTURE_PCT`, `FORAGE_TEST_COST_CENTS = 4,500`,
  `forageLotSaleBlockReason`, `advanceForageNight`, `forageBaleQualityFactor`,
  `forageCutWindow` all exist.
- `forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG` and `FORAGE_TEST_TURNAROUND_DAYS`.
- `waste-system.ts`: unsafe-forage block and once-per-lot/year disposal duty.
- `livestock-nutrition.ts#consumeStoredForage`: consumes by product id and unit
  only, with no safety gate (the basis of F-07-01).

## Positive/negative scenarios (source-derived)

- N: bale wet -> combustion loss, blocked sale. P: dry/move -> recovers value band.
- N: rain on the window -> grade drop. P: bale in window -> early premium.
- N: feed an unsafe lot -> consumed (F-07-01). P (expected after fix): refused.
- N: full storage -> refusal leaves windrow. P: free capacity -> bale stored.

## Replay / year-boundary assertions

- Forage records bounded with monotonic sequences; resolved tests pruned; no
  day-365 reset of lot quality, cover legacy or machine debt.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
