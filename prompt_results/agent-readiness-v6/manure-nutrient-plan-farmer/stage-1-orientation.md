# Stage 1 - Orientation (MMP status, applications, field status)

Verdict: **Partially functional** - status and enforcement disagree on the grace window. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_mmp_status`, `get_manure_applications`, `manage_manure action=status`, `get_field_status` each registered once. |
| Reachable | pass | Read-only (manage_manure `M/A/E`). |
| Executed | pass | Applicability uses `effectiveAnimalUnits` (greater of scenario-installed design capacity and live herd AU) and fill/application reads come from persisted records. |
| Effective | **partial** | `src/farmbench/engine/manure-management.ts#manureManagementStatus` calls `mmpCadenceWindow(mmpState, state.clock, 0, mmpRequired)` at line 252 - zero grace - while Night enforcement calls the same helper with `MMP_ANNUAL_UPDATE_GRACE_DAYS = 30` (`compliance.ts:640`, manure-storage.ts:1295). The status marks a year overdue on the anniversary; penalties start 30 days later. |
| Observable / recoverable | pass | Status names due/overdue years, anniversary month, P-index and soil-test cadence. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools as above.
- Registration: manure, compliance, observe registries.
- Engine reads: `manureManagementStatus`, `mmpCadenceStatus`, `mmpCadenceWindow`, `mmpApplicable`.
- Night caller: `sweepMmpDeadlines` (stage 6).
- Persisted state: `extendedSystems.compliance.manureManagementPlan`, storage gauges.
- Observation/alert: MMP alerts.
- Ledger/NAV: none.
- Exact symbols: `manureManagementStatus`, `mmpCadenceStatus`, `mmpCadenceWindow`, `MMP_ANNUAL_UPDATE_GRACE_DAYS`.

## Notes

MF-01 in findings-and-fixes.md.
