# Stage 7 — Safety Ppe And Health

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools once |
| Reachable | PASS | injured gated |
| Executed | PASS | rollInjury live |
| Effective | PASS | SCC/temp/withdrawal gates real |
| Observable/recoverable | PASS | gate codes observable |
| Settled/durable | PASS | health persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Bulk-tank temp dynamics, `tankDumpShare`, `bulkTankServiceable`, SCC price adjustment | `src/farmbench/engine/dairy-operations.ts:110-339,568` | source-verified |
| `milkingOutcome` blocks sale on WITHDRAWAL/TEMPERATURE/SCC and dumps milk | `src/farmbench/engine/dairy-operations.ts:458-515` | source-verified |
| `mastitisSccUplift`, somatic cell count gate (default sccLimit 400) | `src/farmbench/engine/dairy-operations.ts:499-523,477` | source-verified |
| Underlying worker fatigue/pay/injury via `updateWorkerDay`/`rollInjury`/`settleWorkerPay` | `src/farmbench/engine/labor.ts:112,169; src/farmbench/engine/labor-system.ts:184` | source-verified |

## Full trace

- **Engine mutation.** `milkingOutcome` blocks sale on WITHDRAWAL/TEMPERATURE/SCC (src/farmbench/engine/dairy-operations.ts:458-515). _[source-verified]_
- **Handler.** `rollInjury` (src/farmbench/engine/labor-system.ts:184); `workerAvailable` injury gate (src/farmbench/engine/labor.ts:270). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Health gates are real and reject sales rather than minting revenue.
