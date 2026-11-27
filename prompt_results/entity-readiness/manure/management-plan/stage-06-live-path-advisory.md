# Stage 06 — Live path versus advisory — MMP

Gate classification: **Executed Pass for sweep; helper Partial (F-11)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: live sweep at Night | `compliance.ts#sweepMmpDeadlines:562`, `finance/lending-night.ts:124` |
| source-verified: filing handler charges and writes plan | `tools/registry/compliance.ts#fileManureManagementPlan:60-245` |
| source-verified: `mmpCadenceView` no live caller | `manure-storage.ts:773-846` |
| source-verified: `mmpOverduePenaltyCents` no caller beyond cadence view | `manure-storage.ts:849-854` |
| source-verified: `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'` | `manure-management.ts:49`, `:318-320` |

## Full implementation trace

Public tool/action: `get_mmp_status`, `file_report`, `get_manure_applications`.

Schema/registration: single entries; no placeholder.

Availability: ≥500 AU and catalog.

Handler → engine mutation: filing writes plan/ledger; sweep posts fines and markers.

Scheduler/Night: confirmed live in `covenantsNight`.

Observation/alert: status tool; cadence helper not surfaced.

Ledger/NAV/settlement: sweep posts once per due year; cadence helper posts nothing.

Invariants: plan shape checked.

Evidence class: source-verified; no runtime probe.

## Conclusion

The implemented loop is `file_report → plan state → sweepMmpDeadlines → ledger/notice`. The documented `mmpCadenceView` is not part of it and is not credited as an implemented loop.
