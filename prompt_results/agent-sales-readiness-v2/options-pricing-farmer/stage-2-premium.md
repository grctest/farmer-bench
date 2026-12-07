# Stage 2 - Premium

Does `optionPremiumCentsPerUnit` compute intrinsic plus time value, or just a flat catalog premium?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Intrinsic value is computed from the underlying | `quoteOptionPremiumCents` `src/farmbench/engine/options.ts:87-90` | source-verified | Pass |
| Time value is added | `options.ts:91-107` | source-verified | Pass |
| Catalog premium is a floor | `options.ts:74-77`, `:108-111` | source-verified | Pass |
| Standing widens/narrows premium | `standingPriceFactor` `options.ts:118-129` | source-verified | Pass |
| Open path passes live underlying and days | `src/farmbench/tools/registry/advanced-systems.ts:730-773`; `openOptionPosition` `options.ts:201-261` | source-verified | Pass |
| Flat catalog form is still reachable | two-argument early return `options.ts:145-153` | source-verified | Only for read/fallback callers |

## Trace

- Public tool: `open_option` (`domain: options`, phase `*`).
- Handler: `advanced-systems.ts:699-878`; underlying from `marketPrice(market, contract.underlying_crop_id)` (`:730-734`), days from expiry (`:741-745`).
- Engine: `optionPremiumCentsPerUnit` -> `quoteOptionPremiumCents`.
- Persisted state: `premiumCentsPerUnit` on the position (`options.ts:250`).
- Ledger: long debits marketing and credits cash; short debits cash and credits marketing (`advanced-systems.ts:793-830`).

## What works

The named suspect seam is **not present**: with a live market and days remaining, the premium is `max(catalogFloor, intrinsic + timeValue)` scaled by standing.

## What is broken

The time-value base is the catalog premium, not the underlying or strike notional, so time value is a percentage of an arbitrary catalog number. It is internally consistent with the mark but not a real option model. Low.

## How to fix

Document the model explicitly (or replace it with a notional-based volatility term). Keep the two-argument form only for pure catalog reads.
