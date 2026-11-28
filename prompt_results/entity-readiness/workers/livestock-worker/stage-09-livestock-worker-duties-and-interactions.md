# Stage 9 — Livestock Livestock Worker Duties And Interactions

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | herd/duty tools once |
| Reachable | PASS | duty gate reachable |
| Executed | PASS | care state changes |
| Effective | PARTIAL | diagnostics partly state-backed |
| Observable/recoverable | PASS | care observable |
| Settled/durable | PASS | persists |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_CARE_TASK` gates vaccinate/deworm/foot_trim/vet/inspect/shear to stockperson | `src/farmbench/engine/workforce.ts:104-119` | source-verified |
| `SKILL_REQUIRED_FOR_CARE_TASK` vaccinate/deworm/foot_trim/shear/vet=0.5; general care=0.3 | `src/farmbench/engine/workforce.ts:91-102` | source-verified |
| Standing duties via `setStandingDuty`; `CARE_TASKS` closed vocabulary | `src/farmbench/engine/workforce.ts:296; src/farmbench/engine/care.ts:19-38` | source-verified |
| Bedding staleness/neglect welfare via `daysSinceBedding`, `careStatus`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay` | `src/farmbench/engine/care.ts:219,274,326,337` | source-verified |

## Full trace

- **Public tool + schema.** Duty/herd tools; `recordCareTask` (src/farmbench/engine/care.ts:368). _[source-verified]_
- **Engine mutation.** Bedding age, neglect penalty and health care records (src/farmbench/engine/care.ts:219,274,326,337,368). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Feed/water/bedding/clean/vaccinate etc. reach herd state; diagnostics are a mix of persisted records and notices.
