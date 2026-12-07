# Stage 3 — Trust signal

Do `RUMOUR_RELIABILITY` and `rumourTruthRate` produce a per-rumour trust value the agent can read and weigh?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Bands 0.35..0.75 per tag | Yes | `RUMOUR_RELIABILITY` `info-network.ts:167-175` |
| `rumourReliability` live | Yes | `info-network.ts:178-184`, used at `:235` and `:295` |
| `rumourTruthRate` live | Yes | `info-network.ts:149-154`, used at `:236` |
| Trust value readable | Yes (`confidence`, `reliability`, `evidenceStrength`) | `info-network.ts:240-242` |
| `evidenceStrength` is a calibrated truth rate | **No** | it is `rumourTruthRate(seedRumour)`, which only clamps a uniform draw (`info-network.ts:149-154,236`) |

## Trace

- Tool/schema: `RumourItem` `info-network.ts:186-204`.
- Handler: `rumourItem` `info-network.ts:222-248`.
- Engine mutation: none.
- Observation/alert: fields published to the agent.
- Source symbol: `src/farmbench/engine/info-network.ts#rumourTruthRate`, `#RUMOUR_RELIABILITY`.
- Evidence class: source-verified.

Verdict: Partially functional. A trust band is readable and weighted, but `evidenceStrength` is a random draw labeled as evidence rather than a measured truth rate (F2).
