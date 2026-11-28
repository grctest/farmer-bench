# Stage 10 — Failure Modes

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guards once |
| Reachable | PASS | reachable |
| Executed | PASS | specific block reasons |
| Effective | PARTIAL | no mint in source |
| Observable/recoverable | PASS | codes specific |
| Settled/durable | PASS | state intact |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `milkingOutcome` blocks sale on WITHDRAWAL/TEMPERATURE/SCC and dumps milk | `src/farmbench/engine/dairy-operations.ts:458-515` | source-verified |
| `mastitisSccUplift`, somatic cell count gate (default sccLimit 400) | `src/farmbench/engine/dairy-operations.ts:499-523,477` | source-verified |
| Underlying worker fatigue/pay/injury via `updateWorkerDay`/`rollInjury`/`settleWorkerPay` | `src/farmbench/engine/labor.ts:112,169; src/farmbench/engine/labor-system.ts:184` | source-verified |

## Full trace

- **Handler.** `milkingOutcome.blockReason` WITHDRAWAL/TEMPERATURE/SCC (src/farmbench/engine/dairy-operations.ts:46,481-511); no-show/injury/quit. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Named failures produce specific non-destructive outcomes; unprobed.
