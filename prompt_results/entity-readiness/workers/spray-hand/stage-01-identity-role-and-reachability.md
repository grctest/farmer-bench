# Stage 1 — Identity Role And Reachability

**Stage verdict: Functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | manage_workforce once |
| Reachable | PASS | 0.6 floor reachable |
| Executed | PASS | WorkerState/seam built |
| Effective | PASS | spray mapping live |
| Observable/recoverable | PASS | specialty/certs observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.spray_hand` minSkill 0.6, 'Crop-protection application' | `src/farmbench/engine/workforce.ts:33` | source-verified |
| `CERT_EXAM_IDS` includes `sprayer_applicator` and `wps_handler` | `src/farmbench/engine/workforce.ts:1104-1111` | source-verified |
| `SPECIALTY_FOR_OPERATION.spray='spray_hand'` with cert-based equivalence | `src/farmbench/engine/scheduler/index.ts:237,332-341,372-377` | source-verified |
| API manifest publishes `soilTestResultAvailable` and tool schemas | `src/farmbench/api-manifest.json` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** Specialty floor 0.6 (src/farmbench/engine/workforce.ts:33); `assignSpecialty` (src/farmbench/engine/workforce.ts:930-950). _[source-verified]_
- **Availability.** `workerAvailable` (src/farmbench/engine/labor.ts:270); no caller-forged credentials. _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

`spray_hand` is a distinct provider-visible specialty reachable without forged credentials.
