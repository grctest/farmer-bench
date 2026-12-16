# Verification - honey bees

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`);
observability `full`; detail `herd`; perturbation `baseline`; difficulty `standard`; stance
`pragmatist`; horizon 365 (730 winter/carry-over). No runtime probe authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/bees.ts#updateColony`, `MITE_HEALTH_DEBIT_PER_TICK`, `#disposeColony`,
  `#sellHiveColony`, `#createApiarySystem`, `#pollinationFactor`,
  `#resolveHoneyOversupply`, `HONEY_OVERSUPPLY_DISCOUNT_SHARE`, `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK`.
- `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD`.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`.
- `src/farmbench/engine/apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`, `#splitGate`,
  `#contractBloomSpray`.
- `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#buyerChannelGate`,
  `#apiaryObservationProjection`.
- `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` and once keys.
- `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` (`sell_hive`).

## Replay / year-boundary assertions

- Colony high-water ids, mite/taint/grade, contract history and buyer standing survive day 365.
- A lost colony id is never reused.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
