# Stage 4 — Housing guide

Check: Find live callers of `HOUSING_GUIDE_MATRIX` and `eggPremiumMultiplier`; does guide compliance pay?

## What works

`HOUSING_GUIDE_MATRIX` (`src/farmbench/engine/housing.ts:177-...`) sets `freerange` 1.12 egg premium and 20 welfare points; `eggPremiumMultiplierFor` (`:288-290`) reads it and is called by `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:240-254`) at `:585-588`, multiplied into cash at `:975-982`. `getHousingGuide` (`:277-285`) publishes the matrix and `foundation.ts:240-316` reads guide rows. [[lat.md/community-welfare#Housing and pasture]]

## What is broken or missing for an AI agent

The prompt-cited symbol `eggPremiumMultiplier` does not exist; the live helper is `eggPremiumMultiplierFor`. A doc/search-driven agent using the old name finds nothing.

## How to fix

Update stale citations to `housing.ts#eggPremiumMultiplierFor` and note the 1.12 value is authoritative at sale.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
