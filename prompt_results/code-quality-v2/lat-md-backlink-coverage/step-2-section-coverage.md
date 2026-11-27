# Step 2 — Section coverage (prompt §3.2)

For each undocumented symbol, find the existing `lat.md/` section that already describes it; only create a new section when none fits. This document records the **proposed** backlinks — none were applied.

## Method

Cross-check of (a) exported declarations lacking an `@lat:` within 22 lines and (b) backticked symbol names in non-test docs. Representative rows were re-verified with larger windows and declaration contexts; all shown below have **no** `@lat:` within 22 lines of the declaration. `lat.md/lat.md:5` states source modules "carry `// @lat:` comments" — these symbols are described in prose but invisible to source-side navigation.

## Verified gaps (representative; 54 total from the scanner)

| Symbol (file:line) | Named in prose | Existing owning section to link |
|---|---|---|
| `engine/facade.ts:331 snapshot` | `lat.md/architecture.md:19`, `lat.md/navigation.md:11` | `architecture#Architecture#Run lifecycle`, `navigation#Navigation guide#Simulation and state` |
| `season/orchestration.ts:177 orchestrateSeason` | `lat.md/architecture.md:13,19`, `lat.md/navigation.md:23` | `scoring#Scoring and benchmark#Season orchestration`, `navigation#Navigation guide#Scoring, seasons, and validity` |
| `catalog/loader.ts:167 loadCatalogBundle` | `lat.md/architecture.md:19`, `lat.md/navigation.md:41` | `architecture#Architecture#Run lifecycle`, `navigation#Navigation guide#Data and configuration` |
| `providers/session.ts:325 runProviderDay` | `lat.md/navigation.md:35` | `navigation#Navigation guide#Persistence and providers`, `providers` |
| `engine/safety-system.ts:33 HEAT_STRESS_TEMP_C` | `lat.md/environmental-systems.md:29` | `environmental-systems` (safety seam) |
| `engine/owner-exposure.ts:137 OWNER_CAPABILITY_TOOLS`, `:149 resolveOwnerExposure` | `lat.md/community-welfare.md:53` | `community-welfare` (owner exposure) |
| `engine/state/invariants-extra.ts:483 assertDelegationState`, `:557 assertOwnerWorkState`, `:707 assertValueAddedState`, `:1213 assertSecurityState`, `:1253 assertLandEnterpriseState`, `:1285 assertImageryState`, `:1322 assertFarmPlanState`, `:1380 assertIncidentState`, `:1404 assertOperationsLogState` | `lat.md/invariants.md:17` | `invariants` (bounded validators) |
| `engine/infrastructure-assets.ts:298 FAILED_BARN_CAPACITY_LOSS_HEAD`, `:312 failedInfrastructureKinds` | `lat.md/land-water.md:55` | `land-water#Land, leases, and water#Farm utilities` |
| `engine/machinery.ts:256 fullConditionValueCents` | `lat.md/machinery-labor.md:11` | `machinery-labor#Machinery, labor, and stores#Machinery wear` |
| `engine/delegation.ts:281 FOREMAN_TASK_ALLOWLIST` | `lat.md/scheduler.md:55` | `scheduler` (task assignment) |
| `engine/automation-assets.ts:281 useAutomationAsset` | `lat.md/scheduler.md:61` | `scheduler#Work scheduling#Standing night automations` |
| `engine/livestock-husbandry.ts:617 drenchEfficacy` | `lat.md/livestock-systems.md:79` | `livestock-systems#Livestock systems#Welfare and husbandry` |
| `engine/vaccine-efficacy.ts:5 vaccineEfficacy` | `lat.md/livestock-systems.md` | `livestock-systems#Livestock systems#Disease and health` |
| `runner/lifecycle-drivers.ts:743 runLifecycleDriver` | `lat.md/agent-readiness.md:107` | `runner-scripts` (lifecycle drivers) |
| `tools/tool-codes.ts:629 isKnownToolCode`, `:665 classifyToolError` | `lat.md/error-model.md` / `tool-domains.md` | `error-model#Error model#Tool result codes` |
| `engine/non-crop-insurance.ts:118 claimPayoutCents` | `lat.md/information-programs.md` | `information-programs#Information, programs, and insurance#Insurance` |
| `engine/observe.ts:1179 buildObservation` | `lat.md/agent-readiness.md:15,93,107` | `tools#Agent tools#Observations` |
| `engine/coop.ts:79 capitalCallCents` | `lat.md/community-welfare.md` | `community-welfare#Community and welfare#Cooperatives` |
| `engine/crop-zones.ts:597 advanceAllZones` | `lat.md/spatial-realism.md` | `spatial-realism#Spatial realism#Field zones` |
| `engine/machinery.ts:244 repairMachine`, `:535 repairDowntimeDays`, `:566 repairQuoteCents` | `lat.md/machinery-labor.md:11,41,65` | `machinery-labor#Machinery, labor, and stores#Machinery wear` / `#Shop, parts and preventive maintenance` |
| `engine/markets.ts:567 sellSpotLot` | `lat.md/events-markets.md` | `events-markets#Markets and risks#Markets and prices` |
| `engine/postharvest.ts:177 processHarvestLot` | `lat.md/agent-readiness.md:23` | `crop-operations` (grading/storage) |

Full 54-row list from the scanner (all with `hashLink=false backtick=true`, i.e. named but not `#symbol`-linked):

`core/errors.ts:137 FarmBenchValidationError`, `:170 MAX_HARNESS_FAULT_MESSAGE_CHARS`; `automation-assets.ts:281 useAutomationAsset`; `coop.ts:79 capitalCallCents`; `crop-zones.ts:597 advanceAllZones`; `delegation.ts:281 FOREMAN_TASK_ALLOWLIST`; `greenhouse-climate.ts:109 greenhouseDiseaseFactor`; `infrastructure-assets.ts:298 FAILED_BARN_CAPACITY_LOSS_HEAD`, `:312 failedInfrastructureKinds`; `lease-engine.ts:705 settleLeaseAuction`; `leases.ts:15 leaseNoticeRequiredDay`, `:34 cropShareSettlementCents`, `:52 missedNoticeRecurrenceDay`; `livestock-cohorts.ts:65 MOVEMENT_RECORD_CAP`; `livestock-husbandry.ts:617 drenchEfficacy`; `livestock-reserves.ts:100 waterFreezeFraction`; `livestock.ts:168 updateLivestock`; `machinery.ts:244 repairMachine`, `:256 fullConditionValueCents`, `:535 repairDowntimeDays`, `:566 repairQuoteCents`; `markets.ts:567 sellSpotLot`; `non-crop-insurance.ts:118 claimPayoutCents`; `observe-alerts.ts:343 namedDeadlines`; `observe.ts:124 FieldObservation`, `:264 ApiaryObservation`, `:1179 buildObservation`; `owner-exposure.ts:137 OWNER_CAPABILITY_TOOLS`, `:149 resolveOwnerExposure`; `pests.ts:438 pestDailyGrowth`, `:511 pestLossBand`; `postharvest.ts:177 processHarvestLot`; `protected-cultivation.ts:126 protectedYieldFactor`; `safety-system.ts:20 ERGONOMIC_HOURS_THRESHOLD`, `:33 HEAT_STRESS_TEMP_C`; `state/invariants-extra.ts` nine `assert*` validators (above); `system-seed.ts:2 systemSeed`; `task-assignments.ts:335 scoreTaskInstruction`; `vaccine-efficacy.ts:5 vaccineEfficacy`; `water-rights.ts:834 frostProtectionOutcome`; `worker-performance.ts:57 delegationQuality`; `dispatcher.ts:355 createSession`; `lifecycle-drivers.ts:743 runLifecycleDriver`; `tools/registry/field-work-resistance.ts:90 sprayThresholdBlock`; `tool-codes.ts:629 isKnownToolCode`, `:665 classifyToolError`.

## Example proposed change (text only)

Before (`src/farmbench/engine/machinery.ts:255-256`):

```ts
/** Canonical full-condition value in cents ... */
export function fullConditionValueCents(...)
```

After:

```ts
// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/** Canonical full-condition value in cents ... */
export function fullConditionValueCents(...)
```

## Sections: none need creating

Every symbol above is already described by an existing section (per the owning module's current `@lat:`/prose mapping). No new `lat.md/` section is proposed for coverage.
