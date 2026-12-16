# Findings and fixes - worker-safety-ppe-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| WS-03 | Medium | `set_worker_schedule` accepts `shiftHours`, `timeOffDays` and `housing` in the handler but the provider schema does not expose them. | **source-verified**: `src/farmbench/tools/registry/labor.ts:955,994` read the args; the description at `:950` names only `escalationContact`; `src/farmbench/tools/registry.ts#mutationToolArgKeys` filters keys by description words and no `TOOL_ARG_KEYS_BY_NAME['set_worker_schedule']` row exists. | Add a `TOOL_ARG_KEYS_BY_NAME` row (`workerId, shiftHours, timeOffDays, housing, escalationContact`) or extend the description to name the fields. | Positive: exported schema contains all five keys and a provider call rotating a worker validates. Negative: current schema rejects `shiftHours` with `additionalProperties: false`. |
| WS-04 | Medium | `get_safety_status` reports incidents, PPE, heat and strain but no worker injuries or workers-comp claims. | **source-verified**: `src/farmbench/tools/registry/observe.ts:1446` payload has `hazards, ppeStock, ppe, heatFactor, strainExposure, enablingTool, requiredCertifications, workers, recentNotices`; `state.labour.workers[].injury` and `src/farmbench/engine/labour-management.ts#workersCompClaimCents` are not projected. | Add `injuries: workers.filter(w => w.injury || w.illness).map(...)` and a `workersComp` block (premium paid, claim estimate) derived from `workersCompPremiumCents`/`workersCompClaimCents`. | Positive: an injured worker appears in the status with recovery info and a claim estimate. Negative: current status is unchanged after an injury. |
| WSP-05 | Low | `rollInjury`, named as the Night injury owner, is module-private. | **source-verified**: `src/farmbench/engine/labor-system.ts:245` has no export; call site `:828`. | Document it as private or export it through the engine facet if external audits must cite it. | Positive: symbol resolves from the documented path. Negative: grep-based audit cannot import it. |

## Resolved items re-checked (not re-reported)

- WSP-8: `advanceOwnerWellbeing` has live Night callers through the wellbeing system.
- WSP-2: safety-inspection registrations exist in `observeToolEntries`.
- WSP-4: `rollInjury` folds PPE and certification inputs.
- WSP-6: `get_safety_status` discloses PPE/heat/strain and names `buy_ppe`; bin-entry parity holds because both public paths call `performBinEntry` (stage 5).
- WSP-7: `safety_training` and `buy_ppe` appear as profit levers in `PROFIT_OPPORTUNITIES`.
