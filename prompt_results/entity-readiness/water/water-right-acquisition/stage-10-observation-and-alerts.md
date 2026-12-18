# Stage 10 — Observation and alerts

**Verdict: Partially functional** · Evidence class: **source-verified**.

`get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`, `buildObservation`/`fieldDecisionProjection`, and the winterisation/burst alerts disclose the right, remaining litres, drought cut, window and next enabling tool. Residual gaps: expiry/acres are missing from the budget view and there is no expiry deadline row (WRA-4), and two capacity readouts misreport surface drought (WRA-2).

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `get_water_status` projects rights/remaining/window/winterisation/burst | `tools/registry/water.ts:121-311` | source-verified |
| Drought cut + recommended source visible | `tools/registry/water.ts:152-225` | source-verified |
| `fieldWaterBudgetView` live in field status | `tools/registry/observability.ts:635` | source-verified |
| `fieldDecisionProjection` in `buildObservation` | `observe.ts:4413`; `observe-alerts.ts:3780-3883` | source-verified |
| Expiry published in waterService (advisory) | `observe-alerts.ts:3878` | source-verified |
| Winterisation / burst alerts + enabling tools | `observe-alerts.ts:1285-1293`; `water.ts#get_water_status:284-296`; `infrastructure.ts#get_winterisation_status:599-647` | source-verified |
| Rejection code → sentence + enabling tool | `observe-alerts.ts#WATER_REJECTION_SENTENCES:3313`, `#waterRejectionEnablingTool:3333` | source-verified |

## Complete trace

- **Public tool/action + schema**: `get_water_status` (phase `'*'`), `get_field_status` (observability, phase `'*'`), `get_winterisation_status` (phase `'*'`); `get_observation`/`buildObservation` carries `waterService` advisory fields.
- **Registration/availability**: each read registered once; `get_*` names are provider-visible and phase-unrestricted.
- **Handler**: `get_water_status` reduces persisted rights to `remainingLitres`, computes per-field `wellCapacityMmAtAcres`, `pumpedTodayMm`, `windowAdvice`, `winterisation`, `burst`/`repairDeadline`, and a projected energy cost flagged advisory.
- **Engine mutation**: none (read-only).
- **Scheduler/Night caller**: `buildObservation` rebuilds per provider round; alerts/deadlines from notices and state.
- **Persisted state/invariants**: observations are projections of state; `settlementInput: false` on advisory waterService.
- **Observation/alert**: `nextRejectionCode` from a 1 mm `checkIrrigationFeasibility` probe, refined to `WATER_RIGHT_EXPIRED` when a held right is past expiry; every code maps to prose + enabling tool.
- **Ledger/NAV settlement**: none.
- **Exact source symbol**: `tools/registry/water.ts#get_water_status`, `water-rights.ts#fieldWaterBudgetView`, `#irrigationWindowAdvice`, `observe.ts#buildObservation`, `observe-alerts.ts#fieldDecisionProjection`.

## Findings

- **WRA-4 (Low)** — `fieldWaterBudgetView` (`FieldWaterBudgetView`, `water-rights.ts:2114-2129`) does not include `expiresYearIndex` or the right's acres, and `buildObservation` has no water-right expiry deadline row (its deadline wall lists contract/insurance/certification/lease/compliance dates only). Expiry is nevertheless visible in `get_water_status` and `fieldDecisionProjection.waterService`.
- **WRA-5 (Low)** — `get_water_status` reads `plannedMm`/`plannedAcres`, but `readToolArgKeys`/`READ_ARG_ALLOWLIST` (`registry.ts:303-335`) narrows `get_*` provider schemas to identity/filter/paging keys, so a schema-driven provider cannot pass those optional planning arguments.
