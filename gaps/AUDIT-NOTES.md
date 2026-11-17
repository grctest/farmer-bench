# Audit notes — verified existing state

Audit of the nine proposal documents against `src/` and `lat.md/` on 2026-11-17. The purpose is to prevent implementation from re-building seams that already exist or assuming behaviour the engine does not have. Each entry cites the seam; where a proposal was corrected, the correction is noted.

## 1. Owner capacity and injury

**Already implemented**

- `OwnerInjurySeam` (`src/farmbench/engine/wellbeing-system.ts`) with `unavailable`, `sinceDay`, `sinceYearIndex`, `waitingDays`, `disabilityEnrolled`, `waitingPeriodDays`, `sickPayCentsPerDay`.
- `createOwnerInjurySeam`, `isOwnerUnavailable`, `ownerStatusPayload`; `OWNER_SICK_PAY_CENTS_PER_DAY = 15000`, `OWNER_DISABILITY_WAITING_PERIOD_DAYS = 7`.
- Nightly owner hazard in `labor-system.ts#advanceOwnerWellbeingTick`: rolls only when the owner worked hours or is fatigued, using `ownerInjuryProbability` and a seeded `uniform(seed,'labor',...)` draw.
- Scheduler gate: `W-owner` bookings blocked while `isOwnerUnavailable` (`scheduler/index.ts`), and off-farm income is forced to zero.
- `get_owner_status` publishes `ownerStatusPayload`.

**Real gaps the proposal must target**

- **No recovery path.** Once `unavailable: true`, nothing resets it for the rest of the run. There is no `recoveryDaysRemaining`, severity, or cause. This contradicts the intended "wait days/weeks for the farmer to heal" loop and is the highest-value fix.
- The hazard is driven by hours/fatigue/sleep/stress/health only (`ownerInjuryProbability`). It is **not** coupled to a specific dangerous action or to PPE/safety-gate compliance.
- No capability-specific blocking beyond the single `W-owner` booking block.

**Correction applied:** `owner-work-capacity-and-injury.md` now extends the existing seam instead of proposing a parallel one, adds deterministic recovery + cause + severity + blocked capabilities, and explicitly drops any `report_injury` self-report tool.

## 2. Delegation, supervision, and tasks

**Already implemented**

- `state.taskAssignments: TaskAssignmentState[]` (`foundation-seams.ts`) — one-day records with `kind`, `workerId`, `targetId`, `hours`, `yearIndex`, `day`, `stopRule`, `instructionAuditId`.
- `InstructionAuditState` links instruction text to outcome without free-text parsing.
- Cover effects: `hasTaskCover`, `unattendedLossCoverFactor`, `sprayGuardCoverFactor`, `NIGHT_CHECK_LOSS_COVER_FACTOR`, `LAMBING_WATCH_LOSS_COVER_FACTOR`, `SPRAY_GUARD_DRIFT_COVER_FACTOR`.
- Instruction grading: `scoreTaskInstruction`, `gradeTaskWork`, `MIN_INSTRUCTION_WORDS`/`MIN_INSTRUCTION_CHARS`, `mentionsWorkId`, `VAGUE_HOURS_MULTIPLIER = 1.5`, `ONBOARDING_HOURS_MULTIPLIER = 1.25`.
- Reliability: `reliabilityScoreFor`, `WorkerSeamState.reliabilityScore`/`noShowProb`/`bonusCents`/`raisePct`/`escalationContact`/`cdlExemptMiles`/`workersCompCovered`, `DEFAULT_RELIABILITY_SCORE`, `LATE_ARRIVAL_PROB`.
- `assign_task` already validates employed status, fatigue `>= 90`, active `WorkerState.injury`, calls `evaluateWorkSafety`, and prices real hours/fatigue/pay.
- Worker model: `WorkerState.role: string` (valid roles `operator|field|livestock|logistics`), `skill`, `hourlyWageCents`, `certifications`, `training`, `housing`, `timeOffDays`, `injury?: WorkerInjuryState` (which already has `daysRemaining` recovery).
- Headcount cap: 10 employed workers; `$50` hire cost; 14-day ramp for skill `< 0.8`; wage bands enforced at hire.
- The owner is **not** an employee: `W-owner` is a synthetic operator id used by scheduler/labor hours, and `fire_worker` refuses it.

**Real gaps the proposal must target**

- Task assignment is a single-day record. There is no multi-phase lifecycle, acceptance/refusal, progress within a day, supervisor review, or discovery of bad unreviewed work.
- No org hierarchy: no `managerId`, foreman role, span of control, or re-delegation.
- External experts (vet/contractor/specialist) are not modelled as delegation targets; `hire_contractor` exists but binds crew days, not a task node.

**Correction applied:** `delegation-and-supervision.md` now extends `taskAssignments`/`WorkerSeamState`, uses `WorkerState.role` + a new manager seam for hierarchy, states the farm starts with only `W-owner`, and keeps the headcount cap in view.

## 3. Automation

**Already implemented**

- `AUTOMATION_RULE_KINDS = ['irrigation_timer','frost_heater','auto_feeder','security','overnight_work_continuation']` in `advanced-systems-state.ts`.
- `AutomationRuleState` carries `fieldId`/`herdId`/`enabled`/`triggerPct`/`amount`/created date; `AutomationState.rules` bounded.
- `runNightAutomations` (`src/farmbench/engine/automation.ts`) executes **only** `irrigation_timer` (proposes an `irrigate_run` work order when moisture is below threshold); every other kind returns `no_execution_seam`.
- Execution is Night-only; there is no intraday automation hook, and rules are free standing settings rather than capital assets.

**Correction applied:** `costed-automation-upgrades.md` now separates two layers — the existing free Night rules and a proposed capital-asset layer — and maps each existing placeholder kind to either a purchased asset or stays a placeholder.

## 4. Crop care

**Already implemented**

- Work-order operations include `till`, `plant`, `fertilize`, `spray`, `weed`, `terminate_cover`, `irrigate_run`, `harvest`, `roll`, `mulch`, `stone_pick`, `bale_straw`, `haul`, `construct`, `custom_hire`, `winterise_irrigation`, `verify_field`, etc.
- `applyFieldOperationCompletion` gives `till` real effects: compaction relief/wet smearing via `compactionUplift`, lime incorporation, residue incorporation, failed-stand clearing, `lastTillage*`.
- Field state already tracks `residueKgHa`, `compaction`, `weedSeedbank`/`weedSeedBankState`, `erosionLossKgHa`, `stoneLoad`, `plowRequiredNext`, `lastTillage*`, `lime`, `managementZones`, `prescriptions`, `gridRef`.
- Cover crops partially exist: `cover_mix` is a `CropId`; agronomy treats `cover_mix`/`alfalfa` as cover for weed seedbank; `coverCropNitrogenCredit` and `coverCropId` handling in nutrient recommendations exist (some recommendation ids reference species such as `cereal_rye`/`oilseed_radish` that are not yet plantable `CropId`s).
- Mechanical weed control (`weed` operation), spray drift/efficacy, REI gates, and label checks all exist.
- Sensor/subscription information economy exists (`info-sensors.ts`, `info-subscriptions.ts`).

**Correction applied:** `crop-care-expansion.md` now frames tillage as a *system policy* over an existing operation, extends the cover-crop enterprise (species, termination timing, water use, biomass), and routes new actions through `WORK_ORDER_OPERATIONS` + `WorkOrderEffectData` + zone commits instead of inventing side effects.

## 5. Animal care

**Already implemented**

- `manageLivestockHusbandry` action table plus parasite and breeding handlers; `assessTreatmentPrecision`, `dystociaAtCalving`, `dystociaRisk`, `cullValueCents`, dead-stock disposal compounding, shearing.
- `HOUSING_KINDS = freerange|pasture|confinement|freestall|brooder|pen`; `FENCE_DOWN`; `HOUSING_GUIDE_MATRIX`.
- Disease/SEIR, quarantine, withdrawal, reportable standstills/depopulation, movements/certificates.
- Dairy lactation/SCC/tank cold chain; apiary; food-safety/traceability; welfare bands and premiums.

**Gaps confirmed:** no routine husbandry procedures (dehorning/castration/tag/hoof/dental), no vet-call service, predation is only a housing band, no birth-assist action, no poultry species/egg product, no wool lot, no aquaculture.

**Correction applied:** `animal-care-expansion.md` notes the existing action table/handlers the new actions attach to, and marks the vet as an external delegation node.

## 6. Infrastructure and utilities

**Already implemented**

- `InfrastructureAssetState` with exactly four kinds (`ditch`,`culvert`,`lane`,`field_entrance`), `conditionPct`, `dueDay`, `repairCostCents`, seeded inspections, `failed`, `MAX_INFRASTRUCTURE_ASSETS = 100`.
- `structuresWearNight`, `UPKEEP_CATEGORIES`, upkeep debt by category.
- `power_outage` is an event kind in `weather.ts`.
- Tools: `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `fence_check`, `repair_structure`, `create_housing`. There is **no** `build_structure` tool.

**Correction applied:** `infrastructure-and-utilities.md` now names the real tools (`create_housing`/`repair_structure`) and calls out the four-kind enum and the 100-asset cap when extending the inventory. It leaves the lingering `SuccessionTransferState` type alone (out of scope).

## 7. Labour compliance and safety

**Already implemented**

- `updateWorkerDay` computes regular vs overtime pay using `overtimeAllowed`/`overtimeMultiplier`; payroll deadline/penalty tracking (`payrollDueDay`, `payrollOverdueDays`, `payrollPenaltyAssessedCents`, `payrollPenaltyNight`).
- Hiring validates wage bands; workers' compensation coverage flag and claim pricing exist (`workersCompClaimCents`, `workersCompPremiumCents`).
- `SAFETY_CERTIFICATIONS`, `evaluateWorkSafety`, `safetyHazardRate`, `recordSafetyIncident`, `SAFETY_INSPECTION_INTERVAL_DAYS`, `safetyInspectionDue`, bin-entry gates.
- `WorkerInjuryState` has `kind: sprain|strain|laceration|heat_stress`, `severity`, `daysRemaining` — recovery and heat stress vocabulary already exist for workers.

**Correction applied:** `labour-compliance-and-safety.md` builds the minimum-wage/child-labour/guest-worker obligations on top of the existing payroll and safety paths, and reuses `WorkerInjuryState` for heat/ergonomic exposure rather than inventing a parallel injury shape.

## 8. New profit enterprises

**Already implemented**

- Ecosystem markets (carbon/water/biodiversity credits, verification, clawback, NAV integration).
- Direct channels/CSA/food-hub, ancillary income with `ownerHourConflict`, `cappedAncillaryIncomeCents`, `ancillaryDominanceGuard`.
- Parcel ownership/mortgages, land auctions, leases; NAV asset/liability breakdown and `FORCED_LIQUIDATION_HAIRCUTS`.
- `activeDomains`/`domainCapabilityMap`/`assertDomainCapabilities` for optional enterprises.

**Correction applied:** `new-profit-enterprises.md` now routes new enterprises through the domain seam pattern and notes parcel mortgage obligations continue after conversion; energy assets need an explicit forced-liquidation haircut so conversion cannot manufacture holding-basis NAV.

## Open assumptions to confirm before implementing

- **Recovery length** for an injured owner: deterministic bands keyed off severity, or seeded? Deterministic bands are simpler and replay-safe; the audit assumes bands.
- **Cause attribution:** whether a dangerous action raises the hazard multiplier or simply sets the injury `cause`. The proposal assumes both: a multiplier capped so base hourly risk still exists, and a recorded cause for observability.
- **External expert billing:** whether vets/contractors/specialists bill per visit/task or per season. The docs assume per-task binding with lead time and cancellation terms.
- **Org depth:** one level of foremen (`farmer → foreman → hand`) is assumed; deeper chains would be an unnecessary complication given the 10-worker cap.
