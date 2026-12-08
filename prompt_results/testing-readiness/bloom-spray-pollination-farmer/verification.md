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

## Enhancement pass

Re-verified against current source (no runtime; no dispatcher probe; `lat` CLI not run):

- Re-confirmed the five targeted behaviours: `contractBloomSpray` from persisted work orders
  (`apiary-gates.ts:144-175`); 25% share constant (`apiary-booking-fee.ts:1-2`) used by deposit and
  settlement (`registry-apiary-contracts.ts:438-440`, `bees.ts:1650-1676`); `pollinationFactor`
  (`bees.ts:690-715`); honey storage grading (`apiary-quality.ts:310-392`,
  `bees-winter-storage.ts:107-143`); grade-capped settlement (`market-sale-paths.ts:474`, `674-709`).
- Confirmed: `beekeeperFallout` still docks 25% only when hives are adjacent, bloom-sprayed and
  uncoordinated (`apiary-quality.ts:1009-1026`), and the zero-delivery booking share is documented intent.
- Invalidated: none of the stage conclusions; the five targeted behaviours hold.
- New: NEW-01 (accept/cancel repeats the booking-fee deposit - same root cause as F100-03 in
  `agent-readiness-v6/pollination-service-apiary`), NEW-02 (cancel drops a pre-existing seam assignment).
- Could not re-verify: exact cash deltas over a run (runtime not re-probed).

Reads used: `engine/apiary-gates.ts`, `engine/apiary-booking-fee.ts`, `engine/bees.ts`,
`engine/apiary-quality.ts`, `engine/bees-winter-storage.ts`, `engine/market-sale-paths.ts`,
`engine/agronomy-field-weather.ts`, `tools/livestock/registry-apiary-contracts.ts`,
`tools/livestock/registry-apiary-harvest.ts`.

Evidence classes: source-verified only. No committed-artifact, runtime-probed or historical claims were
added.
