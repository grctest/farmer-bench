# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/insurance.ts:295-310`, `src/farmbench/tools/registry/observe.ts:1270-1280`, `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` (134).

## What works

The insurance tools and observation disclose the crop's RMA profile: coverage ladder, producer premium per acre, projected price, APH basis and the final-planting/claim calendar. `RMA_CROP_PROFILES` is read by the enrollment handler (validating the crop id against its keys) and by the observation, so terms are visible before purchase.

## What is broken

The status read does not show the harvest-price assumption beside the projected price, so the agent cannot see the revenue-guarantee range before buying.

## Fix

Publish `projectedPriceCentsPerBu`, `harvestPriceCentsPerBu` and the resulting guarantee range on the policy status row.
