# Stage 3 - Time value

Does `optionTimeValueCents` use a real square-root-of-time factor from days to
expiry?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Factor | `sqrt(remaining / totalDays)` | `src/farmbench/engine/options.ts:318-352` |
| Remaining/total | absolute-day arithmetic over expiry and opening | `src/farmbench/engine/options.ts:330-344` |
| Scale | premium per unit × quantity × volatility/100 | `src/farmbench/engine/options.ts:345-351` |
| Sign | positive for long, negative for short | `src/farmbench/engine/options.ts:340`, `:350` |
| Mark use | `optionMarkValueCents = intrinsic + time value` | `src/farmbench/engine/options.ts:354-365` |
| Night use | `optionNightMark` persists the mark | `src/farmbench/engine/options.ts:382-403`, `src/farmbench/engine/market-system.ts:2089-2118` |

## Trace

The time share is a genuine square root of the remaining fraction of the option's life: it is 1 at the open instant (remaining equals total) and 0 at expiry, so the mark decays non-linearly toward intrinsic. The volatility input defaults to 20% and is never caller-supplied on the open path (`volatilityPct` is echoed, `advanced-systems.ts:975-983`), so the mark cannot be inflated by a caller.

## What works

- Real sqrt-of-time decay shared by premium and mark.
- Non-negative remaining is clamped; expired options have zero time value.

## What is missing

- Volatility is a hard-coded default (20) rather than a catalog or realized-vol authority; the mark and open premium share it, so they agree, but the number is provisional.

## Fix

Add a catalog volatility per contract (or a realized-vol read) and thread it through both the quote and the mark.

## Evidence class

source-verified.
