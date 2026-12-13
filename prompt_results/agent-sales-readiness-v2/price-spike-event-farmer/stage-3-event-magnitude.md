# Stage 3 - Event magnitude

Question: does `EVENT_MAGNITUDE_CEILING` bound a real bump, or cap it to a cosmetic value?

## Verdict

Partially functional. The ceiling is 1.5 and the applied multiplier is bounded by it, but the reachable catalog spike is only 1.32x, and a compound campaign's severity is ignored, so the ceiling is unreachable and severity is not priced.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Ceiling | `events-breadth.ts#EVENT_MAGNITUDE_CEILING` = 1.5 (line 77) | source-verified | Pass |
| Magnitude clamp | `events-breadth.ts#eventMagnitude` (57-74) clamps to the ceiling | source-verified | Pass |
| Spike band | `EVENT_MAGNITUDES.price_spike` = `{low: 0.45, high: 1.15}` (line 28); midpoint 0.8 when no raw severity | source-verified | Pass |
| Severity factor | `events.ts#eventSeverityMagnitude`: low 0.4, medium 0.7, high 1 (438-456) | source-verified | Pass |
| Applied multiplier | `market-system.ts:484-499`: `raw = eventMagnitude('price_spike','low') * max(severityMagnitude)`, `spike = 1 + min(0.5, raw)` | source-verified | Pass |
| Reachable value | 0.8 x 0.4 = 0.32 -> 1.32x; the 1.5 ceiling needs raw 0.5 | source-verified | **Gap - F04-3** |
| Campaign severity used | `eventMagnitude` is called without the event's `rawSeverity`/`impactBandMidpoint`; `eventSeverityMagnitude` reads only `severity` and `compoundFactor` | source-verified | **Gap - F04-3** |
| Meaningful, not cosmetic | +32% on every quoted crop for a day is a real economic bump | source-verified | Pass |

## Trace

The multiplier is `1 + min(EVENT_MAGNITUDE_CEILING - 1, eventMagnitude('price_spike','low') * severityMagnitude)`. With the catalog row's `low` severity the arithmetic is fixed at 1.32x: the magnitude midpoint 0.8 times the 0.4 severity factor. The ceiling of 1.5 is therefore never reached, and an armed campaign event carrying a richer `rawSeverity` or `impactBandMidpoint` prices exactly the same as the plain catalog event, because neither value is passed to `eventMagnitude`. The bump is still economically real (+32% on the quote), not cosmetic.

## Findings

- **F04-3 (Medium)** - reachable spike magnitude is 1.32x versus the 1.5 ceiling, and campaign severity is ignored. See [findings-and-fixes.md](./findings-and-fixes.md#f04-3).
