# Stage 7 - Caller-price rejection

Is a caller-supplied curve price rejected in favour of the engine quote?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| buy_futures signature | handler reads crop, deliveryDay, qty, side, supplier/refuge-ish options - never a price | `src/farmbench/tools/registry/markets.ts:1120-1146` |
| roll_futures | description: prices are never caller-supplied; handler reads positionId/deliveryDay | `src/farmbench/tools/registry/advanced-systems.ts:1485-1497` |
| Price args | rejected/echoed by the dispatcher unless audited | `src/farmbench/tools/input-schema-fallbacks.ts:770-813`, `src/farmbench/runner/dispatcher.ts:162-188` |
| Curve tool | read-only; no price input | `src/farmbench/tools/registry/quotes.ts:149-156` |

## Trace

No futures tool accepts a price argument. A caller can pick a delivery day and
quantity, which changes the *engine* quote, but cannot set the quote itself.
Price-like keys on these tools are echoed in `ignoredArgs` and never settle.

## What works

- Entry, mark, roll and close prices are all engine-derived.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
