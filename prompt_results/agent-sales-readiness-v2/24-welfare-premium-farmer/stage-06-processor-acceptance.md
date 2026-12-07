# Stage 6 - Processor acceptance

Check `processorDeliveryAcceptance`; does a low score reject or reprice a load?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Gate | welfare below floor -> reason | `src/farmbench/engine/livestock-processing.ts:964-999` | source-verified |
| Price multiplier | welfare premium minus weight penalty | `src/farmbench/engine/livestock-processing.ts:1000-1016` | source-verified |
| Markets outlet | rejection honoured | `src/farmbench/tools/registry/markets.ts:1636-1662` | source-verified |
| Markets payout | transport welfare x standing, not acceptance multiplier | `src/farmbench/tools/registry/markets.ts:1712-1727` | source-verified |
| Depth outlet | acceptance multiplier consumed | `src/farmbench/tools/livestock/registry-livestock-depth.ts:765` | source-verified |

## Trace

A low score is a hard rejection at the processor outlet (reasons include the welfare floor),
and transport settlement applies the welfare multiplier again. The acceptance
`priceMultiplier` itself is discarded at the markets outlet, so the weight penalty never prices
there.

## Verdict

Partially functional (F24-1).
