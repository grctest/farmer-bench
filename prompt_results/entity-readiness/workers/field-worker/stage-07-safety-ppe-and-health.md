# Stage 7 — Safety Ppe And Health

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `rest_worker`/injury tools once |
| Reachable | PASS | injured gated out |
| Executed | PASS | rollInjury real |
| Effective | PARTIAL | no field PPE-specific gate |
| Observable/recoverable | PASS | injury notice specific |
| Settled/durable | PASS | injury days persist |
| Repeatable/economical | PARTIAL | guard paths unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `workerAvailable` gates employed/injury/fatigue<90/hours<=shift*1.5 | `src/farmbench/engine/labor.ts:270-277` | source-verified |
| Fatigue `5*max(0,hours-8)` clamped [0,100] | `src/farmbench/engine/labor.ts:104-108,123-125` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `rest_worker` (src/farmbench/tools/registry/labor.ts:775), `schedule_safety_inspection` (src/farmbench/tools/registry/labor.ts:2083). _[source-verified]_
- **Handler.** `rollInjury` (src/farmbench/engine/labor-system.ts:184+) and `workerAvailable` injury gate (src/farmbench/engine/labor.ts:270). _[source-verified]_
- **Night caller.** Injury days decrement and recovery only for survivors (src/farmbench/engine/labor-system.ts:845-871,1015+). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Injury and availability gating are live; field work has no dedicated PPE gate beyond generic safety systems.
