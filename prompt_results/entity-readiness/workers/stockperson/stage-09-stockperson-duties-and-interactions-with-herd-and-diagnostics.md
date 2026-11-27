# Stage 9 — Stockperson duties and interactions with herd and diagnostics

**Stage verdict: Partially functional.** Care tasks change herd welfare; `SPECIALTY_FOR_CARE_TASK` gates invasive work; the full BCS/FEC/quarantine diagnostic list is not all backed by distinct state writes.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | herd tools |
| Reachable | PASS | care targets |
| Executed | PASS | care ledger |
| Effective | PARTIAL | diagnostics partial |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear→stockperson | `engine/workforce.ts:105-118` | source-verified |
| `night_check`/`lambing_watch` night premium + unattended-loss cover | `engine/task-assignments.ts:55-75,249` | source-verified |
| Bedding staleness >7d and care ledger real | `engine/care.ts:331-345` | source-verified |

## Full trace

- **Handler.** `recordCareTask` mutates herd care. _[source-verified]_

## Consequence

Welfare state changes; some advertised diagnostics are not distinct implementations (SP-02).
