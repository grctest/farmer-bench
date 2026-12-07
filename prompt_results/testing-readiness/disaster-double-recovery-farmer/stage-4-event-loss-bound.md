# Stage 4 — Event loss bound

Requirement: `eventLossCents` must be bounded by the campaign parameters.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `eventLossCents` (`src/farmbench/engine/events-breadth.ts:128-149`); `stockOutImpact` (`events-breadth.ts:110-125`) | source-verified |
| Reachable | Used by event application (`src/farmbench/engine/events.ts:929`) and non-crop insurance (`src/farmbench/engine/non-crop-insurance.ts:646`) | source-verified |
| Executed | Loss = `exposure * min(1, magnitude) * factor` (`events-breadth.ts:144-148`) | source-verified |
| Effective | Magnitude clamped to 1; `compoundFactor` clamped to `[1, 2]` (`events-breadth.ts:138-148`) | source-verified |
| Observable | Returned to callers as a cents figure | source-verified |
| Settled/durable | Consumed by the event damage path, not persisted as a caller value | source-verified |
| Repeatable/economical | Pure function; no caller-supplied multiplier above 2 | source-verified |

## Trace

`eventLossCents` rejects a negative or non-integer exposure (`events-breadth.ts:135-137`), clamps the compound factor to at most 2, and multiplies by a magnitude already capped at 1 (`events-breadth.ts:138-148`). Loss is therefore bounded by `2 * exposureCents`. `stockOutImpact` bounds price and availability by the event magnitude and days out (`events-breadth.ts:118-124`). The 2x compound ceiling is the documented overlap bound (`src/farmbench/engine/events.ts:1442-1447`).

No finding: this stage is fully functional.
