# Event loss bound

## Scope

`eventLossCents` must be bounded by the campaign parameters.

## Design expectation

- `lat.md/events-markets.md#Event magnitude and breadth` — `eventMagnitude` is capped by `EVENT_MAGNITUDE_CEILING` (1.5); `eventLossCents` caps overlapping `compoundFactor` at 2 and "never exceeds the quoted exposure".

## Source path checked

- `src/farmbench/engine/events-breadth.ts#eventMagnitude`, `#eventLossCents`, `#EVENT_MAGNITUDE_CEILING`.
- Live callers: `src/farmbench/engine/events.ts` (fire repair cost, 120,000c exposure) and `src/farmbench/engine/non-crop-insurance.ts` (asset loss, also clamped by the caller to `asset.valueCents`).

## Runtime probe (100,000c exposure, hail, high)

| Input | Result | Bound |
|---|---|---|
| Plain | 75,000c | ≤ exposure |
| `compoundFactor: 2` | 150,000c | 1.5× exposure |
| `compoundFactor: 50` | 150,000c | clamped to factor 2 |
| `compoundFactor: 0.2` | 75,000c | below 1 ignored |
| Negative exposure | `RangeError` | rejected |
| `eventMagnitude('derecho','high',1)` | 1.4 (then `min(1, magnitude)` in loss) | magnitude ceiling 1.5 |

## Assessment

`eventLossCents` is numerically bounded: exposure is validated as a non-negative safe integer, magnitude is clamped via `Math.min(1, eventMagnitude(...))`, and `compoundFactor` is clamped to `[1, 2]`. The worst case is 2× exposure.

The documentation claim "never exceeds the quoted exposure" does not match the code: `compoundFactor > 1` and a magnitude above 0.5 can raise the product above exposure (150,000c vs 100,000c in the probe). The live `events.ts` fire path passes a fixed 120,000c exposure and its caller treats the result as a cost; the non-crop path applies `Math.min(..., asset.valueCents, policy.sumInsuredCents)` after the call. No cash-minting exploit was observed, but the documented guarantee is wrong.

## Verdict

**Pass on boundedness; documentation mismatch (Low).** Either add a final `Math.min(exposureCents, ...)` clamp or correct `lat.md/events-markets.md` to document the 2× compound ceiling.
