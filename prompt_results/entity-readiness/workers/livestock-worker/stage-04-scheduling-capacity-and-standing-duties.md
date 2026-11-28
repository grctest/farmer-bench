# Stage 4 — Scheduling Scheduling Capacity And Standing Duties

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | setStandingDuty once |
| Reachable | PASS | duties reachable |
| Executed | PASS | hours budgeted |
| Effective | PARTIAL | night-work not pre-bind visible |
| Observable/recoverable | PASS | duties observable |
| Settled/durable | PASS | persist across ticks |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Standing duties via `setStandingDuty`; `CARE_TASKS` closed vocabulary | `src/farmbench/engine/workforce.ts:296; src/farmbench/engine/care.ts:19-38` | source-verified |
| Bedding staleness/neglect welfare via `daysSinceBedding`, `careStatus`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay` | `src/farmbench/engine/care.ts:219,274,326,337` | source-verified |
| `night_work` exposure adds +5/night chore; recovery −12 conditional | `src/farmbench/engine/labor-system.ts:109-110,1015-1035` | source-verified |

## Full trace

- **Public tool + schema.** `setStandingDuty` (src/farmbench/engine/workforce.ts:296), `CARE_TASKS` (src/farmbench/engine/care.ts:19). _[source-verified]_
- **Engine mutation.** Duty hours feed `updateWorkerDay` (src/farmbench/engine/labor.ts:112); night exposure debits (src/farmbench/engine/labor-system.ts:1015+). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Standing duties persist and budget hours; night-work exposure is a Night debit rather than a pre-bind rejection (LW-03).
