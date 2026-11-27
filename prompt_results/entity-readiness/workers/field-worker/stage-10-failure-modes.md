# Stage 10 — Failure modes

**Stage verdict: Partially functional.** Sub-skill, vague overrun, fatigue cap, review failure and soil-test latency all fail specifically and non-destructively; the ramp capacity shortfall is arithmetic rather than a specific rejection code.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | Guard codes emitted by assign/soil/delegation tools (source-verified) |
| Reachable | PASS | Guards precede mutation (source-verified) |
| Executed | PASS | Rejections return unchanged state (source-verified) |
| Effective | PASS | No cash mint on rejection (source-verified) |
| Observable | PASS | Codes such as `WAGE_OUT_OF_BAND`, `OPERATOR_EXHAUSTED`, `SKILL_TOO_LOW` (source-verified) |
| Settled | PASS | Rollback is state-identity return (source-verified) |
| Repeatable | PASS | No harness crash in guard paths (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SKILL_TOO_LOW` / `OPERATOR_EXHAUSTED` / `SPECIALTY_REQUIRED` codes | `src/farmbench/engine/workforce.ts:239-254` | source-verified |
| `WAGE_OUT_OF_BAND` code | `src/farmbench/tools/registry/labor.ts:461-466` | source-verified |
| `CRITICAL_TASK_REVIEW_FAILED` withholding notice | `src/farmbench/engine/labor.ts:200-209` | source-verified |
| `soil_test` unavailable result filtered, not errored | `src/farmbench/tools/registry/observe.ts:717` | source-verified |

## Full trace

- **Public tool + schema.** Same public tools as stages 1–9. _[source-verified]_
- **Handler.** Each guard returns `{state (unchanged), code, data}` before mutation. _[source-verified]_
- **Engine mutation.** None on rejection. _[source-verified]_
- **Scheduler / Night.** Failed review withheld at Night; reopen via `verifyTask`. _[source-verified]_
- **Observation.** Rejection codes name enabling tools (`train_worker`, `rest_worker`, `manage_workforce`). _[source-verified]_
- **Ledger / NAV.** No money minted on guard paths. _[source-verified]_
- **Exact symbols.** `workerAvailable`, `settleWorkerPay`, `verifyTask`, `soilTestResultAvailable`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Guard paths fail safely. The ramp shortfall is a capacity arithmetic effect rather than a named rejection — see FW-02.
