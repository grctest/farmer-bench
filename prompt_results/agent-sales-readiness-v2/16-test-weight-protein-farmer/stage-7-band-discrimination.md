# Stage 7 — Band discrimination

Check: Under `--seed 1`, compare a low-protein and high-protein lot; the price gap must be real.

## What works

Source-verified discrimination: protein outside 9-12.5% fails malting (`crop-quality.ts:1590-1594`) -> `maltingFactor` 1 on spec vs 0.7 off spec (and feed 0.7 without a spec) -> lot `valueCentsPerUnit` scaled at `crop-completion.ts:2245-2249` -> payable price uses `min(bookedValue, gradedQuote)` (`market-sale-paths.ts:270-281`). Test weight 58+ vs <54 maps to US No. 1 (0 haircut) vs light test weight (0.08) at `harvest.ts:186-189`, `grade-discounts.ts:29,39`.

## What is broken or missing for an AI agent

No seed-1 runtime comparison was executed; the gap is source-verified, not measured. The two mechanisms (value factor and grade haircut) can stack, so their marginal effects are not separable from a single quote.

## How to fix

Add a two-lane seed-1 counterfactual that varies only `proteinInputs` and only test weight, recording cash deltas under `lat.md/validity-evidence#Counterfactual lens harness`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
