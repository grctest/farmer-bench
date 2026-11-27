# Work scheduling

Work orders are the capacity-bounded path for field operations; many livestock chores still mutate herd state directly without a capacity cost.

Agents create orders through tools; the scheduler decides who works next, with equipment, certification, and daylight limits. See [[machinery-labor]] for resources and [[tools#Dispatcher sessions]] for how orders are queued.

## Work orders

A work order tracks operation, field or zone, progress, status, and resume conditions.

[[src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS]] enumerates supported operations and [[src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState]] is the record. [[src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder]] builds one, [[src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder]] makes progress, and [[src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder]] closes it. [[src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders]] fixes deterministic priority order. [[src/farmbench/engine/scheduler/work-orders.ts#WorkOrderEffectData]] carries optional `requiredAttachmentId`/`attachmentKind` on construct effects: [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]] refuses a construct-capable machine that is not the priced attachment with `IMPLEMENT_INCOMPATIBLE`, and [[src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder]] always stamps the published 10-point [[src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT]] instead of a caller gain. [[src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder]] refuses a healthy non-cover stand with `NOT_A_COVER`, while [[src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand]] lets failed stands (stage or zone status `failed`) and standless zones be cleared on both the whole-field and zoned paths; harvest orders accept a positive sub-field acreage and report `partial`. It also carries `trafficOverride`: when set, the scheduler permits forced work on untrafficable ground and prices the extra mud wear and fuel into the order, while the default gate still pauses. Feeding, watering and herd-work tools still mutate herd state directly rather than creating a work order, so those chores bypass this capacity accounting.

## Coverage and zones

Coverage masks track which cells or zones are done, enabling partial completion.

[[src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder]] and [[src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage]] build masks, bounded by [[src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP]]. [[src/farmbench/engine/scheduler/work-orders.ts#commitZone]] locks completed zones, and [[src/farmbench/engine/scheduler/work-orders.ts#isOrderCoverageComplete]] decides closure.

## Coverage encoding and zone commits

Coverage has a true cell-mask path and a bounded legacy fallback; zone commits scale effects by the fraction of a field they cover.

Masks are run-length encoded up to [[src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP]], beyond which legacy permille bands are used with a logged fallback. Progress is acres-exact (`progressPct = doneAcres / acres * 100`), and [[src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants]] checks that runs are sorted and non-overlapping. [[src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor]] computes `factor^(zoneAcres/orderAcres)` so committing every zone composes to the legacy whole-field multiplier, and [[src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect]] applies it to field effects.

## Capacity

Crew, machines, and trucks bound how much work a phase can absorb.

[[src/farmbench/engine/scheduler/capacity.ts#CapacityResources]] holds the resource counts, and [[src/farmbench/engine/scheduler/capacity.ts#phaseCapacity]] derives per-phase availability. [[src/farmbench/engine/scheduler/capacity.ts#availableCrewHours]] and [[src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots]] convert resources into schedulable slots. [[src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState]] holds back a minimum reserve from each phase, and truck slots are bounded against the `trucks` fleet — the scheduler never converts bushels into capacity.

## Scheduling loop

The scheduler assigns qualified operators, honors daylight, and supports preemption.

[[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]] is the TickSystem entry point: it wraps [[src/farmbench/engine/scheduler/index.ts#runScheduler]], posts fuel and wear ledger costs, gates crop completion, and enforces qualification, truck-slot, and fatigue rules. [[src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation]] applies certification gates and [[src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder]] chooses orders; [[src/farmbench/engine/scheduler/work-orders.ts#preemptForHigherPriority]] lets urgent work take resources.

## Carry-over and resume

Paused or overdue orders carry forward with bounded auto-cancel and explicit resume rules.

[[src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS]] and [[src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS]] bound retention, while [[src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions]] and [[src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet]] encode why an order can restart. Overdue orders gain a nightly priority bump up to [[src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_BUMP_CAP]] and cancel at [[src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS]] days. [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]] is the re-validation state machine: a closed window cancels with a sunk-cost booking, an operator pause is never auto-resumed, and unmet gates hold the order until fresh conditions are observed.

## Standing night automations

Optional Evening rules can propose work on the non-interactive Night tick without changing rules or scoring.

Night has no agent rounds, so the Evening prompt names the tools that resolve at Night (`manage_water_ops`, `set_automation`, and standing drying/manure rules) for the agent to commit before `end_phase`.

[[src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS]] lists the rule kinds held in [[src/farmbench/engine/state/advanced-systems-state.ts#AutomationRuleState]], including `set_milking`. [[src/farmbench/engine/automation.ts#runNightAutomations]] applies enabled rules after the scheduler pass: `irrigation_timer` proposes an `irrigate` work order and emits a `needs_activation` notice (pivot tuning is a separate asset effect), while other kinds execute the serviced asset that the rule binds by `assetId` or by legacy kind/scope match. An asset with no enabled rule stays idle; a rule with no serviced asset records `no_execution_seam`. `set_automation` adds or cancels bounded rules and validates exact asset bindings, and [[src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState]] validates the rule list.

## Supervisor hierarchy

The farm starts with only the owner; a foreman tree is built by hiring, and task review happens inside the three phases.

Delegation and chore tools appear only once an employed worker exists; terminal (`done`/`verified`/`failed`/`refused`) tasks cannot be re-reviewed, and `reinstruct_task` applies only to non-terminal tickets. [[src/farmbench/engine/delegation.ts#orgChart]] reads standing reports from the worker seam, with [[src/farmbench/engine/delegation.ts#OWNER_SPAN_OF_CONTROL]] and [[src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL]] bounding each manager; [[src/farmbench/engine/delegation.ts#assertOrgHierarchy]] rejects cycles, unknown managers, non-foreman supervisors, and over-span. [[src/farmbench/engine/delegation.ts#assignReport]] places a hand under a foreman, and [[src/farmbench/engine/delegation.ts#verifyTask]] records a manager review on a lifecycle task. The Night labour pass calls [[src/farmbench/engine/delegation.ts#advanceDelegationNight]] so critical unreviewed work fails closed. Two-way work is recorded on the task: `report_task_blocker`, `request_task_clarification` and `refuse_task` append bounded messages, and `reinstruct_task` re-scores and audits the replacement wording. `delegate_work_order` hands a queued work order to a qualified hired hand through a delegated-hand preference that survives queueing; activation honours it, the scheduler still owns progress, fuel and wear, and auto-dispatch prefers the delegated hand while they stay free and qualified. Delegating a `proposed` order queues it for dispatch, and the scheduler emits a `WORK_ORDER_REASSIGNED` notice when the delegated hand is unavailable. Foremen may only re-delegate chores in `FOREMAN_TASK_ALLOWLIST` and may not hand off spray or harvest orders. Agent tools `assign_report`, `verify_task`, `get_org_chart`, and `get_task_queue` expose the hierarchy; `get_delegation_status` also reports supervisors and lifecycle tasks; both it and `get_task_queue` derive supervisors from the same [[src/farmbench/engine/delegation.ts#delegationView]] helper, so the owner-led hierarchy is reported consistently.

## Capital automation

Standing Night rules are free intents; a purchased asset is the priced equipment that executes them.

[[src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES]] publishes capital, maintenance, power and residual-labour bands. [[src/farmbench/engine/automation-assets.ts#buyAutomationAsset]] gates purchases on enterprise scale and posts capital to the ledger; every profile records `labourHoursStillRequiredPerDay` so automated milking still needs hands. [[src/farmbench/engine/automation.ts#runNightAutomations]] executes a non-irrigation rule only when a serviced asset exists and power reaches it, otherwise recording `no_execution_seam` or `power_unavailable`; a serviced, powered asset also acts every Night without any rule (continuous automation). Linked assets act only on their linked herd, and milking goes through the gated collect path rather than minting milk directly. [[src/farmbench/engine/automation-effects.ts#applyAutomationEffect]] then applies real Night effects for every asset kind — feed delivery, egg collection, milking-clock completion, manure scraping, ventilation, pivot uniformity tuning, wet-grain drying with an energy bill, camera monitoring and generator standby — through existing inventory and herd seams rather than a notice alone. A robotic milker also satisfies the dairy parlor gate at collection, and [[src/farmbench/engine/automation-assets.ts#installedSecurityCameras]] feeds the Night theft pass so a serviced camera reduces the realized loss. Each executed night wears the asset by one point through `useAutomationAsset` (once per asset per Night, however many rules use it); a worn-out asset stops executing until [[src/farmbench/engine/automation-assets.ts#serviceAutomationAsset]] restores it. The `buy_automation`, `service_automation` and `get_automation_status` tools expose the layer; purchased generator assets install automatic transfer through [[src/farmbench/engine/power-system.ts#installGenerator]].

## Crew capacity caveat

[[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]] derives real slots from hands and the serviceable fleet; hiring or buying kit raises binding capacity.

[[src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES]] is the floor and `get_action_capacity` reports the same slots. Crop-work tools bind a runnable machine/operator or queue work rather than charging a `proposed` order that never runs; [[src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder]] only treats crew as saturated when the schedulable budget is positive, so a zero productive-hours reserve cannot queue an otherwise free machine/operator as `phase_capacity`. Specialist root harvesters activate, and repairing a machine auto-resumes paused orders.

The foreman staffing caveat is an open design item, not shipped behavior: [[src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL]] bounds direct reports, but [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]] derives slots only from hands and the serviceable fleet. Installed automation returns its published net labour saving through [[src/farmbench/engine/automation-assets.ts#automationLabourHoursForState]] into [[src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState]], so hours saved less still-required hands change the schedulable budget once per day with a positive overhead floor.

## Work-order planning helpers

Pure planning and annotation helpers turn state into windows, gates, deadlines and spray labels for work-order tools.

[[src/farmbench/tools/work-order-planning.ts]] is a helper module rather than a registered tool group: its exports are consumed by field-work and work-order handlers to derive timing windows, nitrogen gates, spray-label context and result annotations. It mirrors engine constants instead of accepting caller authority. See [[scheduler#Work orders]] for the order lifecycle these helpers annotate and [[tool-domains#Work-order tools]] for the handler path.

### Planting windows and deadlines

Planting windows are published in March-based run days and converted from the crop catalog where available.

[[src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop]] prefers [[src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop]] and [[src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS]], falling back to [[src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES]]; when a catalog crop is supplied its `window`/`optimal_window` from [[src/farmbench/catalog/crops.ts#cropCalendarWindow]] become the published optimum while the slope still supplies the soil-temperature gate and late penalty tiers. The view type [[src/farmbench/tools/work-order-planning.ts#PlantingWindowView]] carries optimal start/end run days, optional catalog window fields, `minSoilTempC`, an optional `soilTempGateSource` (populated for pumpkin), `finalPlantingRunDay` from [[src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS]] and `lateTiers` converted from Jan-day ordinals. [[src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines]] emits `planting_window` `DeadlineObservation`s for unplanted fields without a pending order, keyed by field and crop, with `enablingTool: 'plant_field'` and sorted by due day. [[src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning]] returns a non-blocking `outside_catalog_window` reason when a plant or harvest day falls outside the catalog window, and [[src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails]] draws a seeded frost override on the dedicated [[src/farmbench/tools/work-order-planning.ts#PLANTING_FROST_STREAM]] stream keyed by year, day and field.

### Fall nitrogen and split-N staging

Fall-N orders are gated by form, inhibitor and spring precipitation, and staged applications are annotated from completed order history.

[[src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck]] is a no-op (`null`) unless the product is `fertilizer-n` and at least one of `form`, `inhibitorUsed` or `springPrecipMm` is supplied; it defaults an unrecognised form to `urea`, calls [[src/farmbench/engine/nutrient-recommendations.ts#fallNitrogenAssessment]] and maps a refusal to `FALL_N_GATED` in the returned [[src/farmbench/tools/work-order-planning.ts#FallNitrogenOrderCheck]]. [[src/farmbench/tools/work-order-planning.ts#splitNStagingNotes]] scans completed `fertilize_soil` orders for recorded `growthStageAtApplication`, warning `same_stage_split:second_layer_discounted` when every stage matches, returning `genuine_split:second_layer_counts_fully` when a distinct stage is present, and warning `single_pass_upfront:leaching_before_peak_demand` when no current stage is supplied but a prior one exists.

### Spray legal context and standing

Spray label gates are derived from persisted field stamps, with caller values treated only as overrides.

[[src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer]] builds a `ZoneSprayLegalContext`: a pending harvest order's `dueDay` supplies `harvestDay`, remaining REI ticks minus the product's `reiHours` at [[src/farmbench/tools/work-order-planning.ts#SPRAY_HOURS_PER_TICK]] supply `hoursSinceApplication`, absolute day ordinals from `plantBackAppliedYear`/`plantBackAppliedDay` supply `plantBackElapsedDays`, and [[src/farmbench/engine/community.ts#nearestSensitiveNeighbour]] or the field's `distanceToWaterM` supplies `distanceToSensitiveM`; numeric caller values take precedence over each derived value. [[src/farmbench/tools/work-order-planning.ts#pricedSprayStandingMultiplier]] reads the same neighbour through [[src/farmbench/engine/community.ts#communityStandingMultiplier]] so a priced spray and its gate share one standing value, defaulting to 1 when no neighbour exists. The blocking-label taxonomy itself is pinned in [[tool-domains#Work-order tools]].

### Activation view and spill records

Small helpers annotate mutation results and record metered mixing-pad spills without changing work-order accounting.

[[src/farmbench/tools/work-order-planning.ts#withActivationView]] stamps `workOrderId`, `workOrderStatus` (or `unknown`) and an optional `enablingTool` onto a [[src/farmbench/tools/registry-types.ts#ToolInvocationResult]], which is how a proposal that cannot bind resources stays visible to the agent; see [[tool-domains#Work-order tools]]. [[src/farmbench/tools/work-order-planning.ts#recordFertilizerSpill]] appends a bounded record to `extendedSystems.waste.spills` with an `SP-000N` id, `fertilizer:<productId>` material, kilogram quantity, field id, recorded/contained clock stamps and `reportingThresholdStatus: 'unconfigured'`; a `null` spill is a no-op.

## Scheduler verification and missing-record pricing

Missing operations-log records found by verification are counted and priced into a bounded re-filing cost.

The helpers in [[src/farmbench/tools/registry/scheduler-verification.ts]] turn a [[src/farmbench/engine/verification.ts#VerificationOutcome]] into a ledger debit and an owner-hours charge, so an unpapered work pass has a real cost rather than a notice alone. The price is independent of check kind and of whether the operator is hired.

### Missing-record findings

Findings are counted from the canonical `missing_record:` reason prefix.

[[src/farmbench/tools/registry/scheduler-verification.ts#missingRecordFindings]] returns the number of reasons in a `VerificationOutcome` that start with `missing_record:`, giving the pricing helper a single bounded count instead of parsing free-form text at each call site.

### Priced re-filing

The re-filing price and rework hours come from published operations-log constants and are capped.

[[src/farmbench/tools/registry/scheduler-verification.ts#priceMissingRecord]] calls [[src/farmbench/engine/operations-log.ts#missingRecordCostCents]] and reads [[src/farmbench/engine/operations-log.ts#MISSING_RECORD_REWORK_HOURS]]; when the cost is zero it returns the state unchanged with zero hours, otherwise it books a `Re-filing missing field record` entry that debits `labor` and credits `cash`, recomputes `finance.cashCents` through [[src/farmbench/engine/ledger.ts#accountBalanceCents]], and adds `min(floor(findings), 2) * MISSING_RECORD_REWORK_HOURS` to `extendedSystems.wellbeing.workedHoursToday`, capped at 24 hours. See [[finance#Ledger]] for posting semantics and [[scheduler#Work orders]] for the passes that produce verification outcomes.
