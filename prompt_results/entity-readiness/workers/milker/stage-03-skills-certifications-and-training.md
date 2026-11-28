# Stage 3 — Skills Certifications And Training

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | cert/training tools once |
| Reachable | PASS | train to 0.5 |
| Executed | PASS | certs earnable |
| Effective | PARTIAL | no milker band |
| Observable/recoverable | PASS | skill observable |
| Settled/durable | PASS | gain persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `WORKER_SPECIALTIES.milker` label 'Milking and parlor care', minSkill 0.5 | `src/farmbench/engine/workforce.ts:30` | source-verified |
| Specialty assigned via `manage_workforce`, persisted on `workerSeams[].specialty` | `src/farmbench/engine/workforce.ts:930-950` | source-verified |
| No separate milker wage band — pay from hired role band | `src/farmbench/engine/labour-management.ts:139-146; src/farmbench/catalog/data/labour/labour.json` | source-verified |
| Performance/coaching/autonomy tools once | `src/farmbench/tools/registry/labor-performance.ts:23,51,69,111` | source-verified |

## Full trace

- **Handler.** `trainWorker` (src/farmbench/engine/labour-management.ts:514), `attemptCertification` (src/farmbench/engine/workforce.ts:976+). _[source-verified]_
- **Payroll.** Underlying role band only (src/farmbench/engine/labour-management.ts:139); no `milker` wage band exists. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Training/certs live; no separate milker band — do not fabricate one.
