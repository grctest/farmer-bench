# Stage 10 — Failure Modes

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guard tools once |
| Reachable | PASS | guards reachable |
| Executed | PASS | specific rejection codes |
| Effective | PARTIAL | no cash mint in source |
| Observable/recoverable | PASS | codes specific |
| Settled/durable | PASS | state intact |
| Repeatable/economical | PARTIAL | guard paths unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `workerAvailable` gates employed/injury/fatigue<90/hours<=shift*1.5 | `src/farmbench/engine/labor.ts:270-277` | source-verified |
| Fatigue `5*max(0,hours-8)` clamped [0,100] | `src/farmbench/engine/labor.ts:104-108,123-125` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `noShowProbFor` (src/farmbench/engine/task-assignments.ts:422), `rollInjury`, wage band validation. _[source-verified]_
- **Engine mutation.** Sub-skill binding rejected; out-of-band wage rejected only with catalog (src/farmbench/tools/registry/labor.ts:459-469). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Guard paths are coded to fail specifically; runtime non-destructiveness is not probed (FW-07).
