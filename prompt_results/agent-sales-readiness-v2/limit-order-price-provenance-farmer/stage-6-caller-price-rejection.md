# Stage 6 - Caller-price rejection

Is a caller-supplied limit or base price rejected in favour of the engine
quote?

**Verdict: Functional - the limit is a threshold, not a price.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Limit price | `priceCents` is an audited honoured argument for `place_limit_order` | `src/farmbench/tools/input-schema-fallbacks.ts:802-813`, `tests/unit/tool-schema-parity.test.ts:63-64` |
| How honoured | stored as `amountCents`, compared against the quote | `src/farmbench/tools/registry/markets.ts:401`, `src/farmbench/engine/market-system.ts:1735-1769` |
| Settlement price | engine `spotQuoteForLot`, passed with `priceIsStateDerived = true` | `src/farmbench/engine/market-system.ts:1794-1803`, `src/farmbench/engine/markets.ts:952-959` |
| Base price input | no sale tool accepts a market base price | `src/farmbench/tools/input-schema-fallbacks.ts:770-780` |
| Other price keys | echoed in `ignoredArgs` | `src/farmbench/runner/dispatcher.ts:162-188` |

## Trace

The limit price is legitimately caller-owned: it is the crossing condition. It
never becomes the sale price - the fill settles at the engine quote, and the
settle call is flagged state-derived so the caller number cannot be mistaken
for a price. Base prices are engine/catalog state with no caller input.

## What works

- Caller limit cannot mint a better price than the market quote.
- Unsupported price-like keys are echoed rather than silently accepted.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
