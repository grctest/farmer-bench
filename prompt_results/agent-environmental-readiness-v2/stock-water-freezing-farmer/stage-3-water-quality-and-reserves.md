# Stage 3 — Water quality and reserves: do thirst tiers and freezing drive losses?

Purpose: verify frozen water reduces usable reserves and mortality settles. **Verdict: working.**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57.

## Source verification

- `reserveQualityReport` (`livestock-reserves.ts:344-345`) discounts usable water by frozen fraction; `dailyMortality` settles losses `[source-verified]`.
- `livestock-tick.ts:886` applies effective heating before the reserve draw `[source-verified]`.
- `checkStockWater` records trough checks (`water-operations.ts:441+`) `[source-verified]`.

## What works

Unheated frozen water genuinely shrinks usable reserves and can drive mortality; heaters preserve the reserve.

## What is broken or missing for an AI agent

- **M4:** the check that reports water status uses neutral weather, so the reported frozen share can understate the settlement value `[source-verified]`.

## How to fix

Make `checkStockWater` regime-aware. See `findings-and-fixes.md` M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
