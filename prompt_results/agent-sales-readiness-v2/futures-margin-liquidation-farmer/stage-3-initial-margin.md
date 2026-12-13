# Stage 3 - Initial margin

Does `FUTURES_INITIAL_MARGIN_RATE` actually debit cash when a position opens
via `buy_futures`?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Rate | `FUTURES_INITIAL_MARGIN_RATE = 0.08` | `src/farmbench/engine/markets.ts:127` |
| Margin amount | `max(1, round(notional * rate))` | `src/farmbench/tools/registry/markets.ts:1173-1177` |
| Affordability | refuses when cash < margin + fee, points at the operating line | `src/farmbench/tools/registry/markets.ts:1178-1187` |
| Posting | margin debit / cash credit | `src/farmbench/tools/registry/markets.ts:1226-1241` |
| Fee | exchange fee posted separately | `src/farmbench/tools/registry/markets.ts:1242-1247`, `src/farmbench/engine/markets.ts:176-206` |
| NAV | margin is an asset at par in both bases | `src/farmbench/engine/scoring.ts:159`, `:1099` |

## Trace

Opening a position moves cash into the `margin` account (NAV-neutral) and
charges a fee (NAV-reducing). The size is derived from the engine term-structure
quote and the requested quantity, never from a caller price.

## What works

- Real, balanced cash debit with an upfront affordability check.
- Margin asset is recognised by NAV so equity is not lost in translation.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
