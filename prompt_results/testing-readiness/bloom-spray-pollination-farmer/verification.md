# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no test runner or model provider used). The `lat` CLI is not installed, so
`lat check` was not run and `lat.md` was not modified.

## What was verified

- Cited source files exist: `engine/apiary-gates.ts`, `engine/apiary-booking-fee.ts`,
  `engine/bees.ts`, `engine/apiary-quality.ts`, `engine/bees-winter-storage.ts`,
  `engine/market-sale-paths.ts`, `tools/livestock/registry-apiary-contracts.ts`,
  `tools/livestock/registry-apiary-harvest.ts`, `engine/state/invariants-livestock.ts`.
- Named symbols exist: `contractBloomSpray`, `POLLINATION_BOOKING_FEE_SHARE`,
  `pollinationFactor`, `advanceHoneyStorage`, `apiaryStorageQuality`,
  `settledLotPriceCents`, `beekeeperFallout`.
- `bees.ts` imports `contractBloomSpray` (`:13`) and the booking share (`:11`),
  and calls the breach derivation at settlement (`:1612`).
- `apiary-booking-fee.ts` is a two-line dependency-free module holding the 25%
  constant, as documented in `lat.md/livestock.md:69-73`.
- Storage climate is persisted back to each apiary entry (`bees.ts:1439-1442`).

## What was not verified

- No 365-day run, bun test, check chain, model provider or lat CLI.
- No runtime attempt of a real spray-then-settle sequence; breach and fee dock
  are a source proof from `bees.ts:1609-1667` and `apiary-quality.ts:1009-1026`.
- Exact cash values were not enumerated.

## rg / grep queries used

- `contractBloomSpray|POLLINATION_BOOKING_FEE_SHARE|pollinationFactor|advanceHoneyStorage|apiaryStorageQuality|settledLotPriceCents`
- `beekeeperFallout|pollinatorNoticeActive|bloomSprayBreach|breach|feePosted`
- `storageTempC|storageHumidityPct|storageDays|settleApiaryWinterAndStorage|honeyMoisturePct`
- `booking|pollination|honey storage|grade A|bloom` in `lat.md`

## Evidence summary

All claims `source-verified`. No runtime or committed-artifact claims.
