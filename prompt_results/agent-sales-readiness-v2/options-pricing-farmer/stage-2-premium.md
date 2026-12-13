# Stage 2 - Premium

Does `optionPremiumCentsPerUnit` compute intrinsic plus time value, or just a
flat catalog premium?

**Verdict: Functional - the suspect seam is only half true.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Two-argument form | flat catalog floor `strike * premium_pct`, times standing factor | `src/farmbench/engine/options.ts:50-64`, `:138-164` |
| Live form | with underlying and days remaining, routes to `quoteOptionPremiumCents` | `src/farmbench/engine/options.ts:144-164` |
| Live caller | `openOptionPosition` always supplies underlying, days, standing | `src/farmbench/engine/options.ts:233-296`, `src/farmbench/tools/registry/advanced-systems.ts:995-1005` |
| Intrinsic | call `max(0, S-K)`, put `max(0, K-S)` | `src/farmbench/engine/options.ts:88-94` |
| Floor | premium never below the catalog percentage | `src/farmbench/engine/options.ts:103-110` |
| Standing | ±10% premium spread, neutral 50 is 1.0 | `src/farmbench/engine/options.ts:124-136` |

## Trace

The flat catalog number is the *documented floor*, not the quote the agent
pays: the open path supplies the engine close and days remaining, so the
premium is `max(catalogFloor, round(intrinsic + timeValue))` scaled by
standing. A deep out-of-the-money option near expiry therefore trades at the
floor, while an in-the-money one carries real intrinsic.

## What works

- The live premium links to the underlying close and the calendar.
- Caller marks cannot enter; standing comes from persisted reputation
  (`advanced-systems.ts:993`).

## What is missing

- The underlying is always spot; options with a deferred expiry carry no
  forward/curve adjustment (OP-2, Low).

## Fix

Price the underlying at the contract expiry through `futuresQuoteCents` when a
futures curve exists for the crop.

## Evidence class

source-verified.
