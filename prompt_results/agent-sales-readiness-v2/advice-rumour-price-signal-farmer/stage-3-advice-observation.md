# Stage 3 - Advice observation

Does `adviceObservation` produce a seeded noisy signal with the documented bias
and lag?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Value | `truth * (1 + bias) + noise * (1 - accuracy) * |truth|` | `src/farmbench/engine/info-network.ts:445-484` |
| Error band | derived from published bias/accuracy, rounded to 0.25-unit buckets, fidelity-floored | `src/farmbench/engine/info-network.ts:462-480` |
| Conflict flag | `sellsRecommendation` exposed as `conflictOfInterest` | `src/farmbench/engine/info-network.ts:482` |
| Live callers | delivered signal at Night; paid read; sensor-comparison read | `src/farmbench/engine/market-advice.ts:384-400`, `src/farmbench/tools/registry/info-advice.ts:597-604`, `:776-783` |
| Noise seeding | uniform draw keyed by seed, year, phase, source | `src/farmbench/tools/registry/info-advice.ts:580-596` |

## Trace

The observation is deterministic per run seed and source: the noise is a
uniform draw scaled by fidelity and staleness, and the value incorporates the
published bias and accuracy. Lag is not inside `adviceObservation` itself - it
is handled by the request clock (`dueAt = current + lagDays`) and the
staleness multiplier - so the observation is "what the source reports once
delivered", which is the documented split.

## What works

- Seeded, reproducible, bias-aware, and conflict-of-interest disclosed.
- The exact realized error is never published; only a coarse scale.

## What is broken

- The `errorBand` is explicitly not an upper bound
  (`src/farmbench/engine/info-network.ts:407-421`), so an agent cannot treat it
  as a guaranteed interval (AR-4, Low).

## Fix

Publish the band as a quantile statement ("typical error scale") and expose a
conservative decision interval (e.g. value ± 2× band) for sale decisions.

## Evidence class

source-verified.
