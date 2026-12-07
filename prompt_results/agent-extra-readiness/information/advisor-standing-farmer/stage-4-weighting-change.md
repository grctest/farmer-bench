# Stage 4 - Weighting change

Does changing a standing band actually change the advice weighting, not just the displayed text?

**Verdict: Not functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `get_advice` returns `appliedWeighting` |
| Reachable | yes | `standing` is caller/state derived |
| Executed | yes | `STANDING_WEIGHT[standing]` computed |
| Effective | **no** | no consumer reads the weight to alter a read, price, order or decision |
| Observable | yes, but only as a number + sentence | `info-advice.ts:398`, `733`; `advisories.ts:79-82` |
| Settled/durable | no | not persisted |
| Repeatable | yes | deterministic |

## Trace

- `weight = STANDING_WEIGHT[standing]` at `src/farmbench/engine/advisories.ts:76`.
- The only uses are the qualifier string (`advisories.ts:77-82`) and the returned `standingWeight` (`advisories.ts:102`).
- `rg 'standingWeight' src/farmbench` returns only `advisories.ts` and the two `info-advice.ts` payload fields.
- Evidence class: source-verified.

## What is broken

A change from `good` to `poor` changes 1.0 -> 1.5 in the payload and swaps one sentence. It does not change the advice value, error band, fidelity, ranking, cost, or any downstream decision. This is the central failure of the lens: standing is a label, not a weight (finding AS-1).
