# Stage 2 — Best and worst assignment and working conditions

**Stage verdict: Partially functional.** CDL/exemption, skill and weight gates are enforced at haul binding; queue wait and fuel reserve are documented but not all exposed as pre-commit reads.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools exposed |
| Reachable | PASS | gate inputs |
| Executed | PASS | cdl gate |
| Effective | PASS | real rejects |
| Observable and recoverable | PARTIAL | queue/fuel partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `cdlGateForHaul` + `FARM_CDL_EXEMPT_MILES=150` real | `engine/task-assignments.ts:202,302` | source-verified |
| `HAUL_MIN_SKILL=0.5`; `operatorQualifiedForOperation` haul branch | `engine/scheduler/index.ts:181,379-392` | source-verified |
| `CERT_EXAM_IDS` includes `cdl`; `attemptCertification` grants it | `engine/workforce.ts:1104,957` | source-verified |
| GVW and spring-frost axle limit enforced in load path | `engine/crop-haul.ts:95-120` | source-verified |

## Full trace

- **Public tool + schema.** Work-order activation/delegation tools. _[source-verified]_
- **Handler.** `cdlGateForHaul` returns `REGULATORY_BLOCK`. _[source-verified]_
- **Observation.** Exemption radius visible in observe-views. _[source-verified]_

## Consequence

Sub-skill, out-of-exemption and overloaded hauls reject specifically.
