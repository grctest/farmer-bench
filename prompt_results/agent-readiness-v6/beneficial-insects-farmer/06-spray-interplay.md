# 06 Spray interplay

## Scope

Verify sprays expire releases as advertised and that avoided REI, drift, resistance, coverage, and fuel costs are real rather than narrative.

## Stage verdict

**Partially functional (source-verified)** — the spray path expires current-year beneficial releases on completion and resets the greenhouse release counter, and the avoidance claims are backed by live spray mechanics (REI gate, drift, resistance, coverage, fuel/machinery costs). The `reiEntryOutcome` helper is exported but has no production caller; production uses `reiEntryBlocked` (BI-08).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `spray_field` booking and completion are public (`fieldWorkToolEntries`, scheduler/activation). |
| Reachable | Pass | Spray requires product, rate, machine/operator or queue; releases do not need resources. |
| Executed | Pass | `applySprayWorkOrder` is called from `crop-completion.ts` and the contractor path. |
| Effective | Pass | Broad-spectrum insecticide removes active current-year releases and clears greenhouse records on completion. |
| Observable and recoverable | Pass | Release removal is reflected in the next observation; no notice is emitted specifically for the kill (the release just disappears from `beneficialReleases`). |
| Settled and durable | Pass | Mutated field state is persisted. |
| Repeatable and economical | Pass | The avoided spray cost set (REI, drift, resistance, coverage, fuel) is implemented on the spray side. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Spray completes and kills releases | `spray_field` (M/A/E) | `fieldWorkToolEntries`; phase M/A/E; requires scouting / label gates at booking | work-order completion | `applySprayWorkOrderCore` removes active releases when `productId` starts with `insecticide-`; clears `greenhouseClimate.beneficialReleases`/records | scheduler completes work order → `applyCropWorkOrderCompletion` → `applySprayWorkOrder` | `field.beneficials` filtered to survivors; `field.greenhouseClimate` counters reset | next observation shows no active releases | spray cost posted to `crop_protection` | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Spray cost / REI | `spray_field` | M/A/E | work-order completion | sets `field.rei` (`untilTick`, `untilDay`, `untilYearIndex`) from 12h | work order completion; activation blocks during REI | `field.rei` validated by `assertFoundationSeams` | remaining REI visible in `get_field_status` and observation (`hour` countdown) | ledger `crop_protection`/`cash` | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours` | source-verified |
| REI enforcement | `activate_work_order` / field work | M/A/E | activation | `reiEntryBlocked` refuses activation while `nowTick < untilTick` | activation path | — | rejection with code + enabling tool | — | `src/farmbench/tools/registry-work-order-activation.ts` (uses `src/farmbench/engine/application-constraints.ts#reiEntryBlocked`) | source-verified |
| REI advisory helper | none (tests only) | — | — | — | — | — | — | — | `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` (no src caller; BI-08) | source-verified |
| Drift, coverage, resistance | `spray_field` | M/A/E | booking (`createSprayWorkOrder`) + completion | label check; `sprayCoverageEfficacy`; `resistanceBump`/`fieldMoaResistance`; drift complaint/standings | completion + night | `sprayApplications`, `sprayRateByProduct`, `field.herbicideCarryover`, compliance violations | `get_field_status` resistance; `get_observation` label/pest state | chemical cost, drift complaint consequences | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | source-verified |
| Fuel / machinery cost | `spray_field` / `activate_work_order` | M/A/E | work-order binding | work order binds machine/operator; fuel and labour settle through machinery/labour | machinery night + work order | work order records, machine odometer/fuel | — | `fuel`, `repairs` etc. via ledger | `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| Release needs none of the above | `release_beneficials` / `manage_greenhouse action=beneficials` | M/A/E | handler | cash + record only; no work order, no machine/operator, no REI, no drift, no fuel | none | `field.beneficials` | — | one `crop_protection`/`cash` posting | `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |

## Trace

1. `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts`) calls `applySprayWorkOrderCore`, which builds `survivingBeneficials`: for a product whose lowercased id starts with `insecticide-`, it keeps only releases from a prior year or whose `untilDay < completedClock.day`; all active current-year releases are dropped. For an insecticide on a field with `greenhouseClimate`, it also resets `beneficialReleases` and `beneficialReleaseRecords`.
2. `applySprayWorkOrder` is reached from `applyCropWorkOrderCompletion` in `crop-completion.ts` (and the hire-contractor path), so the expiry is on the real completion path.
3. `crop-operations.ts` sets `field.rei` from a 12-hour window. `reiEntryBlocked` (`application-constraints.ts`) refuses work-order activation during that window. `reiEntryOutcome` in `crop-interventions.ts` implements the same blocking/override outcome but is only invoked by tests; production uses `reiEntryBlocked` (BI-08).
4. Drift, coverage, resistance and fuel all exist on the spray side: label drift checks and complaints (`application-constraints.ts`), coverage efficacy (`sprayCoverageEfficacy`), resistance accrual and `fieldMoaResistance`, and machine fuel/labour via the machinery system. Releases avoid all of these because the release path creates no work order or machine activity.
5. A release therefore avoids (rather than models) a real cost set. There is no narrative-only claim: the avoided mechanisms are implemented on the spray path, and the release path genuinely has no corresponding cost.

## Notable gaps

- A broad-spectrum insecticide kills releases only at work-order **completion**, not at booking/activation. An agent could book/activate an insecticide and release beneficials in between; the release would be killed on completion. This is a scheduling-order effect, not a state corruption.
- No explicit notice/alert is produced when a spray removes a release; the agent observes the disappearance on the next read.

## Findings linked

- BI-08 (Low): `reiEntryOutcome` is dead in production (tests only).

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: spray expiry and avoided costs are real.

