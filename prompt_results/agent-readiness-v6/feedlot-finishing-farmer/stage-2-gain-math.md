# Stage 2 - Gain math

Goal: `feedConversionAtWeight` and `dailyGainCeilingKg` drive real liveweight so a poor ration lowers sale weight, not just a notice.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | engine path via `finalizeHerdTick`; `manage_livestock growth_curve` read | committed-artifact |
| Reachable | pass | any fed herd |
| Executed | pass | aggregate gain uses quality-adjusted reserve feed, winter forage consumed, and pasture intake | committed-artifact |
| Effective | pass | `weightAtAgeKg` starts from age-structured weight for unweighed growth herds, so young stock is not sold at mature weight | committed-artifact |
| Observable / recoverable | pass | growth-curve read | committed-artifact |
| Settled / durable | pass | weight persists on the herd; sale prices the recorded live weight | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight`, `#dailyGainCeilingKg`, `#weightAtAgeKg`; `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick`.

## Findings

None confirmed.
