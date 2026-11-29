# Stage 4 — Forced treatment (mite-seasonality farmer)

**Purpose.** Does treating with honey on the hive condemn lots and dock standing?

## What works

`forcedTreatmentCondemnsLot(supersOn) === true` when supers are on (`operational-rule-helpers.ts:94-96`; runtime probe true), and `forcedTreatmentStandingHit() = 5` (`:39,53-55`; probe 5). `manageBeesTreat` with `force: true` and honey present zeroes `colony.honeyKg`, sets `chemicalResidueViolation`, books a balanced shrinkage/loss at catalog honey value and subtracts 5 from buyer standing (`registry-livestock-bees-actions.ts:578-625`), with the guard previewing `condemns` and `standingHit` (`tools/livestock/bees.ts:55,83`). `source-verified` + `runtime-probed`; `lat.md/compliance-trade.md#Food safety`.

## What is broken / missing

No open finding. Condemnation is a real settlement, not a notice.

## How to fix

No fix required.
