# Findings and fixes - manure-nutrient-plan-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| MF-01 | Medium | The MMP status read uses a zero-day grace while Night enforcement allows 30 days, so due/overdue disagree. | **source-verified**: `src/farmbench/engine/manure-management.ts:252` calls `mmpCadenceWindow(mmpState, state.clock, 0, mmpRequired)`; `src/farmbench/engine/compliance.ts:640` and `src/farmbench/engine/manure-storage.ts:1295` pass `MMP_ANNUAL_UPDATE_GRACE_DAYS = 30`. | Pass `MMP_ANNUAL_UPDATE_GRACE_DAYS` in `manureManagementStatus` (and any status helper at `manure-management.ts:349`) so the read matches enforcement, or publish both `dueYears` and `overdueYears`. | Positive: on the anniversary the status shows due, not overdue, and a penalty appears only on day anniversary+30. Negative: current code marks it overdue for 30 days before any charge. |
| MF-03 | Medium | The generic filing fallback prices a penalty from caller `daysLate` while listing it as ignored. | **source-verified**: `src/farmbench/tools/registry/compliance.ts:631-646`. | Derive `daysLate` from the persisted due day and clock (`evaluateComplianceFiling`), never from the argument; keep it in `ignoredArgs` only if unused. | Positive: filing with `daysLate: 0` on day 140 still charges the true lateness. Negative: current code lets a caller zero the penalty. |

## Resolved items re-checked (not re-reported)

- MF-04: overflow fines no longer re-charge each night (`manureOverflowMarks`; stage 3).
- MF-06: the MMP AU threshold is reachable via `manureStorageAnimalUnits` (stage 1).
- MF-07: `applyFinishedCompost` routes through `applySoilAmendment` (`manure-storage.ts:985`; stage 5).
