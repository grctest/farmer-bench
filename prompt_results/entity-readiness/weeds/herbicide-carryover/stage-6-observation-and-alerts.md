# Stage 6 — Observation and alerts

**Result: Partially functional (current state is disclosed, but the decision
threshold, scouting and the recovery hint are not — HC-01).**

## Complete trace

| Element | Current-source fact | Evidence class |
|---|---|---|
| Public tool / action | `get_field_status` (order 1.5, phase `'*'`) via `weedRiskView`; `get_observation` via `buildObservation` → `observation.alerts`; `scout_field` (free read). | source-verified |
| Exact schema | `weedRiskView` returns `{seedbank, stage, carryover, resistance, projection, alerts[], advisory: true}`; alerts are `{code, detail, enablingTool}`; `buildObservation` alert type carries `{id, kind, severity, message, enablingTool, data}`. | source-verified |
| Registration / availability | `observabilityToolEntries` order 1.5; `observeToolEntries` order 0; `scout_field` in `fieldWorkToolEntries`. All reads provider-visible, phase `'*'` where applicable. | source-verified |
| Handler | `observability.ts#weedRiskView` reads `field.herbicideCarryover ?? 0` (line 445) and pushes `HERBICIDE_CARRYOVER_HIGH` at `carryover >= 0.4` (line 472); detail "herbicide carryover X may injure the following crop", enablingTool `get_crop_guide`. Raw seam also published as `herbicideCarryover: field.herbicideCarryover ?? null` (line 973). | source-verified |
| Engine mutation | None (read-only tools; `observe` domain excluded from dry-run wrapping). | source-verified |
| Scheduler / Night caller | `buildObservation` is rebuilt each provider round; `weedManagementAlerts` is joined at `observe-views.ts` line 5076. | source-verified |
| Persisted state / invariants | Read paths touch no state; `advisory: true` and `settlementInput: false` keep projections out of settlement. | source-verified |
| Observation / alert | `observe-alerts.ts#weedManagementAlerts` lines 2571–2585 pushes `weed:<field>:carryover` at ≥0.4 with `basis:'persisted-state'`, `settlementInput:true`, message "…decayed by decayHerbicideCarryover; check the following crop with get_crop_guide". | source-verified |
| Ledger / NAV settlement | None from the observation; the underlying residue is a settlement input (Stages 4/8). | source-verified |
| Exact source symbol | `observability.ts#weedRiskView` line 428, `#getFieldStatus` line 495, `#getCropGuide` line 1671; `observe-alerts.ts#weedManagementAlerts` line 2510; `observe-views.ts` line 5076; `field-work.ts#scout_field` lines 985–1019. | source-verified |

## Disclosure audit (the three required items)

| Required disclosure | Present? | Evidence |
|---|---|---|
| Current carryover state | **Yes, partially** — raw number on `get_field_status` (`weedRisk.carryover`, field seam line 973) and in the ≥0.4 observation alert; absent from `buildObservation` below 0.4 and absent from `scout_field`. | source-verified |
| Decision thresholds | **No** — neither alert nor `scout_field` publishes `carryoverPlantBackDays`, the ~0.017 gate threshold, or the −15%/−10% yield penalties; the 0.4 alert threshold is 24× the real gate. | source-verified (HC-01) |
| Next enabling tool | **Wrong tool** — both alerts say `get_crop_guide`, whose schema/description covers stages/GDD/windows/strips/thresholds and no carryover; the planting gate returns `advance_one_day`. | source-verified (HC-01) |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `get_field_status` discloses state-derived carryover | `observability.ts#weedRiskView` lines 428–492 | source-verified |
| `buildObservation` discloses carryover via the ≥0.4 alert | `observe-alerts.ts` 2571–2585; `observe-views.ts` 5076 | source-verified |
| Scouting discloses ladder but not carryover | `field-work.ts` 996–1009 | source-verified |
| Alert enabling tool omits carryover | `observability.ts#getCropGuide` 1671–1682 | source-verified |
| Alert threshold ≠ gate threshold | `observe-alerts.ts` 2572 vs `application-constraints.ts#carryoverPlantBackDays` | source-verified |

**Gates:** Exposed pass; Reachable pass; Executed static pass; Effective n/a;
Observable **partial** (HC-01); Settled/durable n/a; Repeatable/economical not
re-probed.
