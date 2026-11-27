# Stage 5 — Quality multiplier

Check: Find live callers of `honeyQualityMultiplier`; does it reach the settlement price?

## What works

The prompt-cited exported `honeyQualityMultiplier` does not exist. The live private helper `honeyQualityMultiplier(state)` (`registry-livestock-sales.ts:192-210`) is called at `:510-511`, folded into `productQualityMultiplier` (`:530-538`) and multiplied into revenue (`:975-982`). The canonical grade authority is `gradeMultiplier` (`market-sale-paths.ts:316-320`), applied at `registry-apiary-harvest.ts:247-250` and `registry-livestock-bees-storage.ts:69-74`.

## What is broken or missing for an AI agent

A search for the named symbol returns only a response field at `registry-livestock-sales.ts:1246` (`honeyGradeMultiplier`), not a callable helper. Doc/prompt citations using the old name are stale.

## How to fix

Cite `registry-livestock-sales.ts#honeyQualityMultiplier` (private) and `market-sale-paths.ts#gradeMultiplier` (public) explicitly.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
