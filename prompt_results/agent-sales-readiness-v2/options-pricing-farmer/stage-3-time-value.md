# Stage 3 - Time value

Does `optionTimeValueCents` use a real square-root-of-time factor from days to expiry?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Total life is computed | `src/farmbench/engine/options.ts:299-303` | source-verified | Pass |
| Remaining days are computed | `options.ts:304-307` | source-verified | Pass |
| Factor is `sqrt(remaining/total)` | `options.ts:308` | source-verified | Pass |
| Volatility scales it | `options.ts:313-314` | source-verified | Pass |
| Sign follows long/short | `options.ts:309`, `:315` | source-verified | Pass |
| Mark uses the same curve | `optionMarkValueCents` `options.ts:320-330` | source-verified | Pass |

## Trace

- Pure helper: no ledger, no state mutation.
- Called by `quoteOptionPremiumCents` (`:94-107`) and `optionMarkValueCents` (`:328`).
- Night mark persists the result through `optionNightMark` (`options.ts:348-368`, `market-system.ts:1859-1880`).

## What works

The decay is a genuine square root of remaining fraction, zero at expiry, and the open quote reuses the same helper so entry and mark decay consistently.

## What is broken

No defect in the sqrt factor itself. Time value is proportional to the stored premium, so a deep-ITM option still carries time value even though most of its price is intrinsic. Low.

## How to fix

Optionally split time value onto the excess over intrinsic, and clamp it so an option cannot be worth less than intrinsic.
