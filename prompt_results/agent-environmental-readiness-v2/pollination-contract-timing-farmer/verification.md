# Verification - pollination contract timing

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- Offers are GDD-projected from real stands, with a nectar-season fallback
  (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:95`, `:204`).
- Acceptance reserves colonies, persists a contract and posts a deposit
  (`registry-apiary-contracts.ts:451`, `:490`).
- Bloom overlap is measured against realised flowering with `stageForGdd`
  (`src/farmbench/engine/bees.ts:1466`).
- Settlement requires a live flowering delivered colony and pays a fee factor
  (`src/farmbench/engine/bees.ts:1573`, `:1644`).
- Booking fallback is 25% of fee times contracted hives
  (`src/farmbench/engine/bees.ts:1663`, `src/farmbench/engine/apiary-booking-fee.ts`).
- Acceptance relocates hives by seam rewrite with no cost/stress (F38-1); the deposit posting is a
  cash inflow behind a cash-sufficiency gate (F38-2).

## What was not verified

- Realised settlement cents and profitability for seed 42.
- Whether the invariant actually accepts a `booking` settlement with a deposit (runtime).

## Search queries used

- `rg nextPollinationOffer|pollinationOffers` in `src/farmbench/tools/livestock`
- `rg stageForStandGdd|stageForGdd|gddForDay src/farmbench/engine/phenology.ts`
- `rg ApiaryPollinationContract|activePollinationContractColonyIds|POLLINATION_BOOKING_FEE_SHARE src/farmbench`
- `rg accept_contract` in `src/farmbench/tools/livestock/registry-apiary-contracts.ts`

## Evidence summary

Seven stage matrices, five findings, all source-verified. Counts: Critical 0, High 0, Medium 3,
Low 2.

## Note on renamed symbols

The notes name `src/farmbench/engine/phenology.ts#stageForStandGdd`; it exists at
`src/farmbench/engine/phenology.ts:588` alongside `stageForGdd` (`:465`). The settlement path uses
`stageForGdd`, not `stageForStandGdd`.
