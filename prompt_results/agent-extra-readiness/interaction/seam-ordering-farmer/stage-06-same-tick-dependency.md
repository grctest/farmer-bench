# Stage 6 — Same-tick dependency

Construct a case where agronomy changes trafficability and verify the scheduler sees the new value in that same tick.

## Verdict: Not functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | full tick |
| Registration/availability | `runTick` |
| Handler | scheduler then agronomy |
| Engine mutation | agronomy flips `trafficable` |
| Scheduler/Night caller | same `runTick` call |
| Persisted state/invariants | state after tick carries new value |
| Observation/alert | pause decision already made |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/tick.ts:33-50` |
| Evidence class | source-verified |

## Trace

Constructed case (source reasoning, not a probe):

1. Night tick t: heavy rain/soil water makes `isTrafficable` false. Agronomy (index 4) writes `trafficable: false` at the end of tick t.
2. Morning tick t+1: scheduler (index 3) runs first and reads `field.trafficable === false` from tick t, pausing the order. Agronomy then runs and may write `trafficable: true` (e.g. drainage reopens, temperature rises), but the scheduler has already paused.

The scheduler never observes the value written in its own tick; it always observes the previous tick's. The producer-before-consumer guarantee is violated for this seam. See SEO-H1.
