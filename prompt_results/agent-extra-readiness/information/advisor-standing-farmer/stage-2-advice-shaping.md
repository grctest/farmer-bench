# Stage 2 - Advice shaping

Does `advisorAdvice` weight advice by standing without exposing hidden truth?

**Verdict: Not functional as weighting. The weight is computed and printed but never applied.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `advisorAdvice` called at `src/farmbench/tools/registry/info-advice.ts:383` |
| Reachable | yes | inside `get_advice` |
| Executed | yes | computes `standingWeight` |
| Effective | **no** | `standingWeight` only feeds the qualifier string and payload; no source/fidelity/ordering read |
| Observable | yes | `appliedWeighting` at `info-advice.ts:398`, `733` |
| Settled/durable | no | nothing persists |
| Repeatable | yes | pure |

## Trace

- Handler: `advisorAdvice({ cashCents, fieldCount, standing })` at `info-advice.ts:383-387`.
- Engine: `STANDING_WEIGHT` map (`good` 1, `watch` 1.25, `poor` 1.5) at `src/farmbench/engine/advisories.ts:53-57`; `weight` used in the qualifier text (`advisories.ts:76-82`) and returned as `standingWeight` (`advisories.ts:102`).
- Callers of `standingWeight`: only `info-advice.ts:398` and `:733` (both payload fields).
- Source symbol: `src/farmbench/engine/advisories.ts#advisorAdvice`.
- Evidence class: source-verified.

## What is broken

The weight never touches `fidelityMultiplier`, sensor/subscription multipliers, source confidence, advice ordering, `adviceObservation` noise, or any work order. A `poor` band merely changes a sentence ("prioritize repayment...") and echoes `appliedWeighting: 1.5`. The word "applied" is misleading: nothing is applied. See finding AS-1.
