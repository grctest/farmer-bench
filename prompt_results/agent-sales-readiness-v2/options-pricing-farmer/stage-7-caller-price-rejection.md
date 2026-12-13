# Stage 7 - Caller-price rejection

Is a caller-supplied premium or mark rejected in favour of the engine-derived
quote?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Open | caller `volatilityPct`, `exercise`, `floorPriceCentsPerUnit` echoed in `ignoredArgs` | `src/farmbench/tools/registry/advanced-systems.ts:968-983`, `:1101-1113` |
| Settle | caller `underlyingPriceCents` and `exercise` echoed, never used | `src/farmbench/tools/registry/advanced-systems.ts:1187-1202` |
| Mark source | engine `marketPrice` | `src/farmbench/tools/registry/advanced-systems.ts:1194-1198` |
| Price keys | shared rejected-price policy | `src/farmbench/tools/input-schema-fallbacks.ts:770-813`, `src/farmbench/runner/dispatcher.ts:162-188` |
| Out-of-series expiry | capped to the listed series and echoed | `src/farmbench/tools/registry/advanced-systems.ts:1006-1028` |

## Trace

Every price-like input on the option tools is either absent from the handler surface or explicitly echoed in `ignoredArgs`. The premium comes from the engine close and the calendar; the settlement mark from `marketPrice`. An agent cannot set its own payout.

## What works

- Caller marks are rejected and reported, not silently dropped.
- Requested expiry beyond the series is capped and reported.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
