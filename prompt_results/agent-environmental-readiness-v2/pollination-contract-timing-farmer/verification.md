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

## Enhancement pass

Re-verified the 5 findings against current `src/farmbench`; no runtime, provider, test suite or
lat CLI was run.

- **Re-verified:** F38-1 (`registry-apiary-contracts.ts:477-489` vs
  `registry-livestock-bees-actions.ts:130-151,1288-1293`,
  `registry-apiary-upkeep.ts:119-150`), F38-2 (`registry-apiary-contracts.ts:441-450`,
  `490-508`; `ledger.ts:63,357-373`; `bees.ts:1650-1676,1739-1756`), F38-3
  (`registry-apiary-contracts.ts:52-66,188,332-351`), F38-4
  (`registry-apiary-contracts.ts:89-118`; `bees.ts:1466`; `phenology.ts:465`), F38-5
  (`bees.ts:1641-1648,1691-1693,1717-1725`).
- **New:** NEW-01 - `cancel_contract` (`registry-apiary-contracts.ts:265-317`) removes the
  contract and seams but never reverses the deposit posting made at acceptance (`:490-508`), and
  the offer/colonies become available again, so accept/cancel is repeatable.
- **Could not be re-verified:** realised settlement cents and profitability for seed 42, and
  whether the livestock invariant accepts a booking settlement carrying a deposit - runtime not
  re-probed (seed 42, current ruleset, "standard diversified farm", 365 days).
- **Queries used:** `grep repositionCost|hiveMoveStress|requireStandPlan` in
  `src/farmbench/tools/livestock`, `grep accountBalanceCents|normalBalance|CHART_OF_ACCOUNTS` in
  `src/farmbench/engine/ledger.ts`, plus reads of `registry-apiary-contracts.ts`, `bees.ts`,
  `registry-apiary-upkeep.ts` and `registry-livestock-bees-actions.ts`.
- **Summary:** confirmed 5, corrected 0, invalidated 0, new 1.
