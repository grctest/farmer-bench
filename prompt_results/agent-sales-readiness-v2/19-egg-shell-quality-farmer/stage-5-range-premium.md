# Stage 5 — Range premium

Check: Check `RANGE_EGG_PREMIUM_PCT`; is it applied to eggs sold, or only scored on paper?

## What works

`RANGE_EGG_PREMIUM_PCT` (`src/farmbench/engine/grazing.ts:100`) is `eggPremiumMultiplierFor('freerange') - 1` and is consumed at `grazing.ts:921` inside the range-vs-confined fixture, which computes an `eggRevenueCents` comparison. The **live sale** uses `eggPremiumMultiplierFor` directly (`registry-livestock-sales.ts:252-253`).

## What is broken or missing for an AI agent

This is the suspected dead/advisory seam, confirmed for this constant: it is a fixture-only derivation, not a sale-path reader. It is not cosmetic overall because the identical value reaches cash via the other helper, but the two can drift if one is edited.

## How to fix

Derive the sale premium from `RANGE_EGG_PREMIUM_PCT` too (single constant), or delete the constant and have the fixture call `eggPremiumMultiplierFor`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
