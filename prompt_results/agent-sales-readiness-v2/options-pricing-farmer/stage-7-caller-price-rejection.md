# Stage 7 - Caller-price rejection

Is a caller-supplied premium or mark rejected in favour of the engine-derived quote?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Open uses the engine underlying | `src/farmbench/tools/registry/advanced-systems.ts:730-734` | source-verified | Pass |
| Open reports ignored price args | `advanced-systems.ts:746-748`, `:865-874` | source-verified | Pass |
| Settle ignores caller underlying price | `advanced-systems.ts:924-939` | source-verified | Pass |
| Settle ignores caller `exercise` | `advanced-systems.ts:935-939` | source-verified | Pass |
| Settle reports ignored args | `advanced-systems.ts:1025-1033` | source-verified | Pass |
| Price aliases are enumerated | `IGNORED_SALE_PRICE_ARGS` `src/farmbench/engine/markets.ts:151-168` | source-verified | Pass |

## Trace

- `open_option` never reads `premiumCents`, `markValueCents` or `underlyingPriceCents` from the caller; the premium comes from `openOptionPosition` with the market price.
- `settle_option` reads only `positionId`; both `underlyingPriceCents` and `exercise` are echoed in `ignoredArgs`.
- `floorPriceCentsPerUnit` is caller-supplied but is a structured-marketing term, not a mark.

## What works

No caller value can set the option premium, mark or settlement price, and ignored inputs are disclosed.

## What is broken

No defect found.

## How to fix

Nothing.
