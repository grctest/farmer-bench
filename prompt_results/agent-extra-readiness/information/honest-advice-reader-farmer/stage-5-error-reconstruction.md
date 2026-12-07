# Stage 5 — Error reconstruction

Can a published absolute error plus a known realized value solve for the hidden truth, making the withholding cosmetic?

## Evidence matrix

| Attempt | Result | Evidence |
| --- | --- | --- |
| `value ± errorBand` solve for truth | No | `errorBand` is derived from published params and `value`, not the realized error (`info-network.ts:451-460`) |
| `errorBand` as a guaranteed bound | No | Documented as "not an error bound" (`info-network.ts:403`, `:427`) |
| Recover noise draw from published fields | No | noise never published; `value` alone is underdetermined for `(truth, noise)` |
| Recover truth from `minTempC` on weather topics | **Yes** | `minTempC` is published equal to the truth used for the value (`info-advice.ts:621-623`, truth at `:522-524` from `weatherAdviceGround`) |
| Recover exact error from before/after sensor bands | No new leak | ratio equals the already published `marketSensorMultiplier` (`info-advice.ts:771-786`) |

## Trace

- Tool/schema: `adviceObservation` only reads `fidelityMultiplier`, never the noise draw, to compute the band (`info-network.ts:451-460`).
- Engine mutation: none.
- Observation/alert: `minTempC` is stored on the `AdviceRead` (`info-advice.ts:621-623`) and exposed.
- Source symbol: `src/farmbench/engine/info-network.ts#adviceObservation`, `src/farmbench/tools/registry/info-advice.ts` (`invoke`).
- Evidence class: source-verified.

Verdict: Partially functional. For price/yield/equipment topics the withholding holds; for weather topics the exact error is reconstructible as `value - minTempC`.
