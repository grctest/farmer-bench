# Stage 5 - Truth guard

Is the engine's hidden `truth` field absent from every published advice payload?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | advice payloads |
| Reachable | yes | `get_advice` |
| Executed | yes | `adviceObservation` returns a truth-free shape |
| Effective | yes | no `truth` key in the returned `AdviceObservation` |
| Observable | yes | `errorBand` is a coarse published scale |
| Settled/durable | n/a | not persisted |
| Repeatable | yes | deterministic |

## Trace

- `AdviceObservation` interface has `sourceId`, `kind`, `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest` - no `truth` (`src/farmbench/engine/info-network.ts:405-418`).
- `adviceObservation` builds `value` from truth + noise but returns only `rounded` and a published `errorBand` computed from published bias/accuracy, never the realized error (`info-network.ts:431-470`).
- The doc guarantee is stated at `lat.md/information-programs.md:15` ("published form omits the engine's hidden `truth` field").
- `get_advice` spreads `observation` (`info-advice.ts:798`) and never adds raw truth.
- Source symbol: `src/farmbench/engine/info-network.ts#adviceObservation`.
- Evidence class: source-verified.

## What works

No standing path leaks truth: standing only supplies a band and a weight string. The error band is deliberately coarse with a 0.15 floor (`info-network.ts:390`, `451-460`).
