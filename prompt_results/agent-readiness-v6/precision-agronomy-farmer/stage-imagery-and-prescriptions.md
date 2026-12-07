# Stage 4 — Imagery and prescriptions

Tools: `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `variableRateApply` (`tools/registry/observability-variable-rate.ts:20`); `cropAnimalExpansionToolEntries` |
| Reachable | PASS | Management zone or realism zone |
| Executed | PASS (source) | `orderImagery` (`engine/imagery.ts:142`), `applyImageryPrescription` (`:264`) |
| Effective | PASS | `irrigationZoneIds` (`engine/variable-irrigation.ts:42`), `setVariableIrrigation` (`:136`), `settleVariableIrrigation` (`:100`) |
| Observable | PASS | `imageryAlerts` (`imagery.ts:364`) |
| Settled/durable | PASS | Audited plans persisted |
| Repeatable/economical | PARTIAL | Imagery value unproven |

## Trace
- Tool/schema: imagery order/apply; per-zone irrigation.
- Registration/availability: VRA + expansion groups.
- Handler: imagery and irrigation handlers.
- Engine mutation: imagery readings; per-zone rates.
- Scheduler/Night caller: `settleVariableIrrigation`.
- Persisted state/invariants: plan audit trail.
- Observation/alert: freshness rejection; `imageryAlerts`.
- Ledger/NAV: imagery and water costs.
- Evidence class: source-verified.
- Note: `sprayDriftDecision` is exported from both `application-constraints.ts:43` and `community.ts:787` (name collision, F08-L2).
