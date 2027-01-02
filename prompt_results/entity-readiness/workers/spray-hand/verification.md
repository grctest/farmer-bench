# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree. No runtime probe was run. Evidence class: `source-verified`.

## Source symbol anchors

Checks: file present, symbol present, export status, and identifier occurrences across `src/farmbench`.

| Anchor | File | Symbol | Exported | Occurrences | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | yes | yes | yes | 23 | source-verified |
| `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS` | yes | yes | yes | 8 | source-verified |
| `src/farmbench/engine/workforce.ts#attemptCertification` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/workforce.ts#setStandingDuty` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/workforce.ts#setSprayStandingDuty` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/workforce.ts#setWorkerSpecialty` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/scheduler/index.ts#SPRAY_REQUIRED_CERTIFICATION` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/scheduler/index.ts#WPS_REQUIRED_CERTIFICATION` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | yes | 28 | source-verified |
| `src/farmbench/engine/labor.ts#WorkerState` | yes | yes | yes | 58 | source-verified |
| `src/farmbench/engine/labor.ts#workerAvailable` | yes | yes | yes | 40 | source-verified |
| `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | yes | yes | **no** | 4 | source-verified |
| `src/farmbench/engine/labour-management.ts#hireMarketCandidate` | yes | yes | yes | 7 | source-verified |
| `src/farmbench/engine/labour-management.ts#hireWorker` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/safety-system.ts#heatInjuryFactor` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | yes | yes | yes | 17 | source-verified |
| `src/farmbench/engine/task-assignments.ts#noShowProbFor` | yes | yes | yes | 13 | source-verified |
| `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` | yes | yes | yes | 10 | source-verified |
| `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` | yes | yes | yes | 69 | source-verified |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | yes | yes | yes | 17 | source-verified |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | yes | yes | yes | 14 | source-verified |
| `src/farmbench/engine/community.ts#driftComplaintRisk` | yes | yes | yes | 12 | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 | source-verified |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 9 | source-verified |
| `src/farmbench/engine/application-constraints.ts#windMphFromMs` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/application-constraints.ts#windTowardSensitiveFromBearing` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry` | yes | yes | yes | **4 (wired into both label-check paths)** | test-verified |

## Cited source files

Present: `application-constraints.ts`, `community.ts`, `delegation.ts`, `labor.ts`, `labor-system.ts`, `labour-compliance.ts`, `labour-management.ts`, `ledger.ts`, `observe.ts`, `reputation.ts`, `safety-system.ts`, `scheduler/capacity.ts`, `scheduler/index.ts`, `scoring.ts`, `state/invariants.ts`, `task-assignments.ts`, `tick.ts`, `workforce.ts`, `crop-operations.ts`, `work-order-planning.ts`, `work-order-label-checks.ts`, `sprayer-hygiene.ts`, `calibration.ts`, `machinery-system.ts`, `work-windows.ts`, `scheduler/work-orders.ts`.

Missing: `src/farmbench/engine/labor-management.ts` (American spelling) — documented as SPRAY-11.

## End-to-end chain re-derived from source

1. `TOOL_REGISTRY` (via `tools/registry.ts#providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`) exposes `manage_workforce`, `hire_worker`, `get_hire_market`, `spray_field`, `activate_work_order`, `manage_sprayer`, `calibrate_equipment`, `get_action_capacity`, `get_drift_risk`, `get_spray_stop_status`, `get_worker_performance`, `coach_worker`, `warn_worker`, `pay_payroll`, `buy_ppe`.
2. `tools/runner/tool-validation.ts#validateToolArgs` validates against the schema built from `input-schema-fallbacks.json` (which includes `uncleanOverride`, `reiAcknowledgedBy`, `supervisorOverride`, `instructionText`, `bufferM`, `stopRule`, `readBack`, sprayer setup args) with `additionalProperties: false`.
3. `runner/dispatcher.ts#invokeTool` routes to the registry handler.
4. `spray_field` → `registry/field-work.ts` (`workWindowBlock`, `sprayDriftDecision`, `sprayThresholdBlock`, `labelRateExceeded`, `duplicateSprayForField`) → `registry-work-orders.ts#createSprayWorkOrder` → `applySprayLabelChecks` / `checkStandardSprayBlocks` / `checkZoneSprayBlocks` → `createOperationWorkOrder` → `maybeActivateCropWorkOrder`.
5. Activation (`registry-work-order-activation.ts`) enforces speciality, skill floor, `sprayPPEStocked`, REI, and label re-check; `engine/scheduler/index.ts#operatorQualifiedForOperation` re-checks both certifications.
6. Completion (`crop-completion.ts` → `crop-operations.ts#applySprayWorkOrder`) mutates field REI/PHI/plant-back/carryover/seedbank/damage, posts chemical cost to `crop_protection`/`inventory` and standing delta to `cash` via `postLedgerEntry`, awards `applySprayDriftComplaints`, and writes residue.
7. Night: `labor-system.ts#createLaborSystem` → `runNightDomainPasses` → `advanceDelegationNight` → `advanceStandingDuties` + `advanceSprayStandingDuties`, `advanceWorkerPerformanceNight`, `advanceLabourComplianceNight`; `scheduler` TickSystem dispatches queued orders; `sprayer-hygiene.ts#sprayerHygieneAlerts` feeds observation.
8. Observation: `engine/observe.ts#buildObservation` publishes label gate inputs, spray stop status, resistance, hygiene alerts, drift risk and worker performance; scoring `scoreFarmRun` includes `wagesPayableCents`.

## Implementation pass (2026-01-02)

- SPRAY-01..SPRAY-11 implemented/verified; see `findings-and-fixes.md` "Implementation status".
- New regression suite: `tests/unit/entity-readiness/workers-spray-hand-findings.test.ts` — `bun test` → 19 pass / 0 fail.
- `applicationConditionsFromGeometry` is called from `tools/work-order-label-checks.ts` (3 occurrences) — no longer declaration-only.
- `runNightDomainPasses` is exported from `engine/labor-system.ts`.
- Evidence classes: `source-verified` and `test-verified` (targeted unit tests; no 365-day run).

## Scope and constraints honoured

- Read `lat.md/` non-test docs, root `README.md` and `CHANGELOG.md` only for current status; did not consult `plans/` or `deferred/`.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.
- Did not run `bun test`, the full check chain, or a live model provider; no fixed-seed dispatcher probe was authorised, so runtime behaviour is recorded as not re-probed.
- `prior/` and `probes/` left untouched.
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/workforce.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Summary

- Anchors checked: 32
- Missing anchors: 0
- Zero-caller anchors: 1
- Unexported anchors: 1
- lat.md references unresolved: 0
