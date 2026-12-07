# Stage 5 — Targeted intervention

Tools: `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, normal crop work orders.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | beneficials/wildlife registry entries |
| Reachable | PASS | Pest threshold + label/REI |
| Executed | PASS (source) | `releaseBeneficials` (`engine/beneficials.ts:133`), `installWildlifeControl` (`engine/wildlife.ts:642`), `advancePestPressure` (`engine/pests.ts:87`) |
| Effective | PASS | `beneficialFieldFactor` (`beneficials.ts:283`), `wildlifeFieldFactor` (`wildlife.ts:506`) |
| Observable | PASS | Wildlife status |
| Settled/durable | PASS | Bounded control records with efficacy decay |
| Repeatable/economical | PARTIAL | Paid control ROI unproven |

## Trace
- Tool/schema: release/install/scout.
- Registration/availability: expansion group.
- Handler: beneficials/wildlife handlers.
- Engine mutation: control records; pest pressure.
- Scheduler/Night caller: `advancePestPressure`.
- Persisted state/invariants: bounded records.
- Observation/alert: threshold alerts.
- Ledger/NAV: control cost.
- Evidence class: source-verified.
- Label/REI: `checkApplicationLabel` (`engine/application-constraints.ts:521`) rejects non-destructively.
