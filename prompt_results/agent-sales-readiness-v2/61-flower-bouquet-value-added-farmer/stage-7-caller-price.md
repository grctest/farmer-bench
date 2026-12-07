# Stage 7 - Caller price

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Ignored price aliases | `priceCents`, `price`, `salePriceCents`, `premiumCents`, ... | `src/farmbench/engine/markets.ts:156` (`IGNORED_SALE_PRICE_ARGS`) | source-verified |
| Finished-good-specific aliases | `pricePerKg`, `priceCentsPerKg`, `unitPriceCents`, ... | `src/farmbench/tools/registry/markets.ts:131` (`FINISHED_GOOD_PRICE_ARGS`) | source-verified |
| Direct sale echoes ignored keys | union of both sets plus `grade`/`gradeId` | `src/farmbench/tools/registry/market-channels.ts:857` | source-verified |
| Product sale echoes ignored keys | same union | `src/farmbench/tools/registry/markets.ts:824` | source-verified |
| Processing echoes ignored keys | `grade`, `priceCents`, `priceCentsPerKg`, `valueCents` | `src/farmbench/tools/registry/value-added-processing.ts:133` | source-verified |

## Trace

Caller price-like keys never reach settlement. They are collected into `ignoredArgs` and returned in the tool response, while the price remains the engine register price (or the register price times the channel premium and standing).

## What works

The forged-price probe is satisfied by source inspection: attempting `priceCentsPerKg` or `grade` on any of the three tools changes no ledger input and is reported back as ignored.

## What is broken

Nothing.

## Fix

None.
