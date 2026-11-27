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
