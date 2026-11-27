# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** `buildObservation` and read tools expose crew, readiness and soil-test availability, but the specific field-worker fields the prompt lists (ramp day, pending tests, band wage) are not all present in the main observation surface.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `get_observation` and read tools exposed (source-verified) |
| Reachable | PASS | Phase-gated reads (source-verified) |
| Executed | PASS | `buildObservation` composes views (source-verified) |
| Effective | PARTIAL | Crew view present; ramp/pending-test fields partial (source-verified) |
| Observable | PARTIAL | Alerts name gates but not all next tools (source-verified) |
| Settled | N/A | Observation is read-only (source-verified) |
| Repeatable | PASS | Deterministic from state (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `buildObservation` at `observe.ts:2280` | `src/farmbench/engine/observe.ts:2280` | source-verified |
| Crew readiness view at `observe-views.ts:1917-1937` | `src/farmbench/engine/observe-views.ts:1917` | source-verified |
| Soil-test availability surfaced in observe tools | `src/farmbench/tools/registry/observe.ts:717,1036` | source-verified |
| Ramp days only in hire echo, not observation | `src/farmbench/tools/registry/labor.ts:417-427` | source-verified |

## Full trace

- **Public tool + schema.** `get_observation`, `readiness`, `crew` read tools. _[source-verified]_
- **Handler.** `buildObservation` aggregates domain views and notices. _[source-verified]_
- **Engine mutation.** None. _[source-verified]_
- **Scheduler / Night.** Reads reflect post-Night state. _[source-verified]_
- **Persisted state.** Not applicable. _[source-verified]_
- **Observation.** Band wage and no-show risk appear in hire/market readouts; ramp day does not appear in main observation. _[source-verified]_
- **Exact symbols.** `buildObservation`, `crewHint`, `observe-views`, `soilTestResultAvailable`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

The agent can see most field-worker state, but ramp day and pending soil-test latency are not consolidated into `buildObservation`. See FW-06.
