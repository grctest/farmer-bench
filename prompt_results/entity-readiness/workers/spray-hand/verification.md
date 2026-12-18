# Verification — `spray_hand` source audit

Frame: seed `farmbench-audit-sprayhand-01`, ruleset `standard`, opening `one sprayer and a hired hand`, horizon 365 days.

## Citation resolution (current tree)

All prompt-named symbols were resolved by direct file/symbol read; the following exist with the stated behavior:

- `engine/workforce.ts`: `WORKER_SPECIALTIES.spray_hand` = `{label:'Crop-protection application', minSkill:0.6}` (:43), `CERT_EXAM_IDS` (:1180, both spray certs), `CERT_EXAM_COST_CENTS` 6000 (:59), `CERT_EXAM_BASE_PASS_PROB` 0.7 (:60), `MAX_CERT_ATTEMPTS` 12 (:61), 7-day cooldown (:62), `attemptCertification` (:1032), `setStandingDuty` (:343), `setSprayStandingDuty` (:422), `advanceStandingDuties` (:693), `dutyHoursForWorkerOnDay` (:948), `setWorkerSpecialty` (:991), `workerSkillFactor` (:1190).
- `engine/scheduler/index.ts`: `SPRAY_REQUIRED_CERTIFICATION` (:197), `WPS_REQUIRED_CERTIFICATION` (:203), `SPECIALTY_FOR_OPERATION.spray='spray_hand'` (:251), `operatorQualifiedForOperation` (:275).
- `engine/labor.ts`: `WorkerState` (:80), `workerAvailable` (:499), `fatigueGainForHours` (:170), `NIGHT_FATIGUE_RECOVERY_POINTS` 12 (:371), `workerWithinDailyShiftCap` (:556).
- `engine/labor-system.ts`: `runNightDomainPasses` (:520, called :628, :1174), `createLaborSystem` (:568), `dailyLaborCycle` (:164).
- `engine/labour-management.ts`: `hireWorker` (:22), `trainWorker` (:508), `hireMarketCandidate` (:711). American-spelling `engine/labor-management.ts` **does not exist** — retained as SPRAY-08 (documentation drift).
- `engine/labour-compliance.ts`: `PPE_PROFILES` (:133, includes `applicator_respirator`), `LABOUR_FILING_IDS` (:20, includes `pesticide_applicator_filing`), `sprayPPEStocked` (:214), `ppeHazardFactor` (:185).
- `engine/safety-system.ts`: `heatInjuryFactor` (:73), `safetyIncidentRate` (:7), with live callers in `labor-system.ts:287,825`.
- `engine/task-assignments.ts`: `TASK_KIND_SPECS.spray` (:109, both certs), `noShowProbFor` (:432), `reliabilityScoreFor` (:419), `DEFAULT_RELIABILITY_SCORE` 0.85 (:204).
- `engine/delegation.ts`: `ORG_OWNER_ID='W-owner'` (:30), `FOREMAN_TASK_ALLOWLIST` (:660), `verifyTask` (:266), `delegateWorkOrder` (:823).
- `engine/community.ts`: `adjustNeighbourStanding` (:550), `recordNeighbourComplaint` (:788), `driftComplaintRisk` (:981), `recordDriftComplaintAtMagnitude` (:1104), `sprayDriftDecision` (:1037).
- `engine/application-constraints.ts`: `sprayDriftDecision` (:40), `MPH_PER_MS`/`DRIFT_MIN_WIND_MS` (:20,22), `windMphFromMs` (:24), `windTowardSensitiveFromBearing` (:68), `applicationConditionsFromGeometry` (:84), `bufferMet` (:332), `checkApplicationLabel` (:519), `applicationViolationReasons` (:1481), `sprayerCoverageFactor` (:1230).
- `tools/work-order-label-checks.ts`: `applySprayLabelChecks` (:64), `BLOCKING_LABEL_REASONS` (:250), `STRICT_BLOCKING_LABEL_REASONS` (:265), `checkZoneSprayBlocks` (:329), `checkStandardSprayBlocks` (:484).
- `tools/work-order-planning.ts`: `sprayLegalContextWithBuffer` (:444), `SPRAY_HOURS_PER_TICK` 6 (:435), `pricedSprayStandingMultiplier` (:546).
- `tools/registry-work-orders.ts`: `createSprayWorkOrder` (:1952) and its booking gates (:2026 changeover, :2204 legal context, :2209/:2233 blocks, :2255 label checks, :2273 bind).
- `tools/registry-work-order-activation.ts`: spray PPE gate (:516), certification gate (line ~380–420), machine capability verdict threaded into `activateWorkOrder`.
- `engine/crop-operations.ts#applySprayWorkOrder` (~:880–1300): setup efficacy (:1016), drift factor (:1031–1056), efficacy factor (:1081), REI/plant-back stamps (:1103–1160), drift complaint caller (:1251), ledger postings (:955,:1284).
- `engine/crop-interventions.ts#applySprayDriftComplaints` (:344), `#reiEntryOutcome` (:440+).
- `engine/observe.ts#buildObservation` (:4013), `#CrewReadinessObservation` (:1767); `engine/observe-views.ts#fieldDecisionProjection`.
- `engine/ledger.ts#postLedgerEntry` (:150), `#hasLedgerOnceKey` (:270); `engine/scoring.ts#scoreFarmRun` (:1291), `#outstandingObligationsCents` (:1554); `engine/tick.ts#runTick` (:83); `engine/state/invariants.ts#assertStateInvariants` (called :117, sprayer/standing sub-invariants :155–156).
- `tools/registry.ts`: `TOOL_REGISTRY` (:844), duplicate-throwing `TOOL_BY_NAME` (:908), `providerVisibleTools` (:968), `availableToolsForState` (:1054), `exportToolSchemas` (:1157), `TOOL_SCHEMA_VERSION` 1 (:233).
- `runner/dispatcher.ts`: `invokeToolCore` guard chain, `normalizeToolArgKeys` at invoke boundary, `idempotencyKey` (:922), certification-batch isolation (:1756–1798).

## What was done

- Read all non-test Markdown directly under `lat.md/` required by the prompt (machinery-labor, scheduler, crop-operations, crops, land-water, weather, community-welfare, finance, tool-catalog, tool-domains, tool-plumbing, tools, compliance-trade) plus root `README.md` and `CHANGELOG.md`.
- Traced every named symbol from registry → provider schema → availability → dispatcher → handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants, and searched for live callers of each helper (notably `workerSkillFactor`, `sprayerCoverageFactor`, `sprayDriftDecision`, `dutyHoursForWorkerOnDay`, `sprayPPEStocked`, `applySprayDriftComplaints`).
- Re-derived the seven historical `SPRAY-01..07` leads against current source; three are resolved or by design, four remain open (SPRAY-01, -02, -04, -05, plus residual -07b and documentation-drift -08).
- Read the existing (dated 2026-12-16) report in this folder as a historical lead only; its SPRAY-A1/A2 items are resolved in the current tree.

## What was NOT done

- No `bun test`, no `npm test`, no full check chain, no CI checks.
- No fixed-seed dispatcher probe (no operator authorization); runtime behavior is marked **not re-probed**. No committed artifact was treated as proof of current runtime behavior.
- No live model provider / LLM API call.
- No source, test, catalog, config or `lat.md/` file was modified; only the report files in `prompt_results/entity-readiness/workers/spray-hand/` were written.

## Evidence classification summary

- **source-verified:** every table entry in the 20 stage/gate documents and all six findings.
- **committed-artifact / historical:** prior report in this folder; `SPRAY-01..07` from `core_plans/_work/digests/C16-workers.md` and `core_plans/05-labour-workers-and-contractors.md` (leads only).
- **runtime-probed:** none.

## Overall

Technical support: **Partially functional**. Economic: costs settle but profitability is **not inferred**. Full verdict and stage index in [README.md](README.md); ranked fixes in [findings-and-fixes.md](findings-and-fixes.md).
