# Stage 3 — Skills Skills Certifications And Training

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | cert/training tools once |
| Reachable | PASS | skill floor reachable |
| Executed | PASS | train persists +0.1 |
| Effective | PARTIAL | vet_assistant cert exists |
| Observable/recoverable | PASS | skill observable |
| Settled/durable | PASS | gain persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `milker`/`stockperson` are specialties on `WORKER_SPECIALTIES` (minSkill 0.5), not roles | `src/farmbench/engine/workforce.ts:29-34` | source-verified |
| `SPECIALTY_FOR_CARE_TASK` gates vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `src/farmbench/engine/workforce.ts:104-119` | source-verified |
| `SKILL_REQUIRED_FOR_CARE_TASK` vaccinate/deworm/foot_trim/shear/vet=0.5; general care=0.3 | `src/farmbench/engine/workforce.ts:91-102` | source-verified |
| Hire/payroll/performance/workforce/delegation tools each once | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33; src/farmbench/tools/registry/delegation.ts:25` | source-verified |

## Full trace

- **Public tool + schema.** `attemptCertification` via `manage_workforce`; `CERT_EXAM_IDS` includes `vet_assistant` (src/farmbench/engine/workforce.ts:1104-1111). _[source-verified]_
- **Handler.** Exam cost 6000, pass 0.7×skill, cap 12, cooldown 7d, +0.1 skill (src/farmbench/engine/workforce.ts:48-51,976-1099). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Training and certs are live; specialty lives on the seam (LW-02).
