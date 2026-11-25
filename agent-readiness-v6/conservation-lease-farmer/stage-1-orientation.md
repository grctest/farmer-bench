# Stage 1 — Orientation (conservation-lease farmer)

## Stage verdict

**Partially functional.** Status is reachable and enrollments are returned, but published bands, valid kinds, restrictions, duty dates and clawback previews are not exposed by the public status tool.

## Scope

`get_land_enterprise_status`, `get_observation`, `get_profit_levers`; verify valid kinds, payment bands, restrictions, duty dates, active enrollments and clawback previews are discoverable, and whether status returns full alerts/terms or only counts.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Four entries in `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`; status phase `*` and `readOnly:true` | source-verified |
| Provider schema / aliases | Closed generated schemas; alias support `field_id`, `enrollment_id`, `duty_code` via `stringArgAny` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `get_land_enterprise_status` returns `{enrollments, alerts: landEnterpriseAlerts(state).length}` at `:109-117` | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/events.ts#createEventSystem:647` calls `advanceLandEnterpriseNight` | source-verified |
| Persisted state / invariants | `LandEnterpriseState` on `extendedSystems.landEnterprises`; `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` via `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts:1780` merges full `landEnterpriseAlerts` with due-day text and enabling tool | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav:486,551` computes a landEnterprise bucket but excludes it from NAV total; payment is in cash once | source-verified |

## Positive path

`landEnterpriseAlerts` publishes active enrollment messages and duty messages with due day, severity and `enablingTool:'honour_land_enterprise_duty'`; these reach `get_observation`. `publishedLandEnterpriseBands` returns correct bands ($65/$25 per acre), restrictions and clawback share, but only from the dead `landEnterpriseStatusView`.

## Negative / guard path

The status tool returns an alert **count**, not the alert objects or bands; `landEnterpriseStatusView` and `landEnterpriseOpportunityRelevance` have no callers outside their own module. `get_profit_levers` entry `land_enterprise` has no band text.

## Citations

`src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView`, `src/farmbench/engine/land-enterprises.ts#publishedLandEnterpriseBands`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseAlerts`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseOpportunityRelevance`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, `src/farmbench/engine/scoring.ts#computeDetailedNav`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- CL-78-1 — High — status hides bands/valid kinds/clawback previews; wire `landEnterpriseStatusView` into `get_land_enterprise_status` and the lever text.
- CL-78-3 — Medium — `landEnterpriseOpportunityRelevance` is dead and the live lever is 0 before enrollment, so the agent cannot discover the pre-commit choice from `get_profit_levers`.
