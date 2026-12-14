# Core plan 15 - Operations clock, scheduling capacity and interaction

> **Bundle:** digests C28 (16 operations audits) and C29 (11 interaction audits) - 27 audits.
> **Evidence:** 132 findings - C0 H8 M31 L93. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/03-machinery-labour-contractors.md`, `core_proposals/08-observation-and-facade.md`, plans 05 (labour), 11 (observation), 14 (integrity).
> **CORE_BACKLOG modules in scope:** machinery, labour-system, contractor-capacity, market-system, weather, automation, power-system, crop-completion, infrastructure-assets, storage-logistics, machinery-repair, observe, catalog-entities, grading-tables, processing-lines.

## 1. Why this bundle

The operations clock is the spine of every daily loop: phases, work orders, capacity,
pause/resume, Night passes, rollback. The audits show a recurring shape - **two
authorities for one decision** (activation vs dispatch capacity, Night TTL vs the
shared comparator, tool-side vs engine-side resume), plus a handful of real
ledger errors (fuel expensed twice, seed not reversed, zone-committed inventory
discarded). One context can hold all 27 because they share `scheduler/`,
`labor-system.ts`, `capacity.ts` and `work-orders.ts`.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| Operations | 16 | H1 M8 L63 | four-phase-clock (7), batch-rollback (6), paused-ttl-overdue-bump (6), night-mutation-gate (5), work-order-lifecycle (5), carryover-resume (5) |
| Interaction | 11 | H7 M23 L30 | seam-ordering (7), multi-enterprise-pivot (7), five audits at 6 |

## 3. Shared root causes

1. **Duplicated authority between tool-side and engine-side paths.**
2. **Published surface promises more than the dispatcher enforces.**
3. **Agent-facing readouts are derived, not sourced from authoritative state.**
4. **Snapshot/isolation incompleteness of mutable session state.**
5. **Notice-only vs state-changing effects conflated.**
6. **Ledger bypass or double posting.**

## 4. Work packages

### WP-Z01 Zoned harvest inventory must survive dispatch reconciliation (P0)
- **Problem:** `applyZoneDECommit` appends harvest crop and straw-bedding lots to `state.inventory`, but dispatch reconciliation builds `next` from `seedState.inventory`, which never sees zone commits; later settlement for zoned D/E orders is skipped, so the lots vanish while the field and order show the zone harvested.
- **Evidence:** `extra/operations/zone-commit#FB-06-01`.
- **Files:** `engine/scheduler/index.ts` dispatch zone commits (1130-1168) and reconciliation (1486-1513), `engine/crop-zone-commit.ts#applyZoneDECommit`, `engine/crop-operations.ts`.
- **Change:** Reconcile deltas instead of overwriting - carry `zoneFieldState` as the base for subsequent seed consumption, or apply the seed-consumption delta onto `zoneFieldState.inventory`; add a `runScheduler`-level regression test for zoned harvest inventory.
- **Acceptance:** a zoned harvest order leaves its crop/straw lots in post-phase inventory and the ledger; non-zoned seed consumption still nets correctly.

### WP-Z02 Night mutation gate must match the published tool surface (P1)
- **Problem:** The Night gate classifies by `readOnly` and never exempts `dry_run`, while `availableTools`/`exportToolSchemas` publish `'*'`-phase and alias-only names the gate or dispatcher rejects; Night guidance renders only in the Evening prompt.
- **Evidence:** `extra/operations/night-mutation-gate#FB-02-01`, `#FB-02-02`, `#FB-02-04`, `four-phase-clock#FB-01-06`.
- **Files:** `runner/dispatcher.ts#invokeToolCore` Night gate (1164-1184), `#availableTools`, `tools/dry-run.ts#withDryRun`, `tools/registry.ts#DRY_RUN_DOMAINS`, `#availableToolsForState`, `#ENV_ALIAS_TOOLS`, `providers/prompt.ts`.
- **Change:** Compute `previewOnly = dry_run === true && tool.acceptsDryRun` and let it past; filter the Night list with the same predicate; register alias names in the phase index or stop exporting them; render the Night advisory whenever `interactive === false`; record per-phase call/rejection counters and add a forced-Night smoke attempt.
- **Acceptance:** `buy_machine({dry_run:true})` at Night returns a preview and leaves state hashed-identical; every tool in the Night list is callable at Night; an alias schema is either invocable or absent.

### WP-Z03 One capacity authority for activation, dispatch and readouts (P1)
- **Problem:** Activation tools call `capacityResourcesForState` without the catalog and enforce only same-truck double booking, dispatch uses catalog-aware resources plus truck-slot gates, and `get_action_capacity`/`capacityTruthView` report gross slots without netting bound operators/trucks. An empty fleet reports a phantom machine slot (crew and trucks never fall back), pending delivery stamps are hidden, and the session-level capacity snapshot is inert. Contractor crew days never become dispatch slots, and the booking row uses year 0 with only one booking and a label conflating standing.
- **Evidence:** `extra/operations/overhead-reserve-capacity#F1`, `#F2`, `capacity-binding#FB-04-01`, `#FB-04-02`, `extra/interaction/capacity-rebind#F1`..`#F4`, `wear-breakdown-capacity#WB-01`, `shared-resource-contention#F1`, `#F2`, `#F4`.
- **Files:** `engine/scheduler/capacity.ts#capacityResourcesForState` (362-425), `#DEFAULT_CAPACITY_RESOURCES` (86-90), `#availableSlotsFor` (874-887), `#schedulableCrewSlots`, `engine/scheduler/index.ts` dispatch gates (1242-1257), `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `tools/registry/scheduler.ts#get_action_capacity` (198-277), `registry/machinery.ts` (468-491, 734-735, 1177-1252), `runner/dispatcher.ts` (391-447, 1460-1462), `engine/contractor-capacity.ts#bookContractor` (354-431), `engine/observe-views.ts` (4751-4821), `registry/machinery/hire-contractor.ts`.
- **Change:** Require the catalog for production capacity; check truck slots at activation; publish `boundTrucks`, `truckSlotsFree` and `dispatchSlots`; return 0 machines for an empty fleet; remove or rename the session snapshot; expose `pendingMachines`; either document that contractor hires settle outside dispatch or add `contractorCrewDays`; build the booking row from `contractorMarketView` and thread the target year; import the single cancellation constant.
- **Acceptance:** activation and next-tick dispatch agree on free crew/machine/truck slots for the same state; a yard-only implement does not inflate the machine count; with every machine sold `get_action_capacity` reports `machines: 0, schedulableMachines: 0`; two bookings for the same future week see each other's drawdown and a tight pool refuses the second; a bought machine shows as pending until delivery.

### WP-Z04 Sleep, wake and dry-run clock semantics (P1)
- **Problem:** Sleep handling clamps with `Math.max(1, remaining)` and treats `wake_in_days=1` as a single phase, so the clock can step one day past the attempt horizon and the envelope can report a sleep that did not happen; `advance_one_day` dry-run is a free no-op preview.
- **Evidence:** `extra/operations/four-phase-clock#FB-01-01`, `#FB-01-03`, `locks-deadlines-dryrun#F1`.
- **Files:** `runner/dispatcher.ts#clampSleepToHorizon`, sleep branch, `advance_one_day` early return, `runner/phase-advance.ts#advanceSleepDays`, `runner/phase-controller.ts#parseSleepRequest`, `season/attempt.ts#executeAttemptInner`.
- **Change:** Clamp to `Math.max(0, remaining)` and return a zero-day no-op or `LIMIT_REACHED`; assert `simulatedDays <= days` and horizon in `executeAttemptInner`; key the horizon hold on `parseSleepRequest(args) !== null`; simulate `advance_one_day` dry-run on a cloned run or reject `dry_run` for it.
- **Acceptance:** a sleep at the horizon advances zero days and `simulatedDays` never exceeds declared days; `sleep.days` equals simulated days; a dry-run day advance charges a round and reports a real diff.

### WP-Z05 Batch rollback must restore every observable field (P1)
- **Problem:** `SessionMutableSnapshot` captures only part of the mutable session - `harnessErrors`, the trimmed transcript head, grid `lastStats`/rollup counters, `capacityResources` and the run reference are not restored (or rely on engine immutability) - and dry-run shares the live context.
- **Evidence:** `extra/operations/batch-rollback#F1`, `#F2`, `#F5`, `locks-deadlines-dryrun#F4`.
- **Files:** `runner/session-snapshot.ts#SessionMutableSnapshot`, `#restoreSessionMutable`, `runner/dispatcher.ts#pushHarnessError`, `ToolSession`, `runner/session-commit.ts`, `engine/spatial/grid-tick.ts#lastGridTickStats`, `engine/spatial/parallel/rollup-cache.ts`, `tools/dry-run.ts#invokeDryRun`, `tools/registry/grid.ts#liveGridSummary`.
- **Change:** Snapshot and restore `harnessErrors` (truncate or merge monotonically), shallow-copy the transcript, reset `lastStats` and rollup counters, mark `capacityResources` readonly or capture it, document/freeze the run immutability contract, hand dry runs a context without `db`/`runId` and with cloned grid/cache, and call `lastGridTickStats(context.gridWorld)`.
- **Acceptance:** a failed batch restores every observable field (state hash plus diagnostics) and leaves no harness fault; two concurrent sessions never cross-report grid stats; a dry run cannot mutate live grid or db.

### WP-Z06 One comparator for pause/resume/cancel (P1)
- **Problem:** The Night TTL path and the repair-downtime path re-implement or bypass `autoResumeDecision`/`isPastAutoCancelThreshold`, so window holds, resume conditions and the pause-TTL cap are skipped on some paths; the priced cancellation helper is inert because `sunkCostPerAcre` has no supplier; operator pauses are auto-resumed after repair contrary to the doc.
- **Evidence:** `extra/operations/paused-ttl-overdue-bump#F1`, `#F5`, `carryover-resume#FB-07-01`, `#FB-07-02`.
- **Files:** `engine/scheduler/index.ts` Night carry-over block (2283-2305), `engine/scheduler/carry-over.ts#autoResumeDecision`, `#applyResumeCancel`, `#isPastAutoCancelThreshold`, `engine/machinery-system.ts#completeReadyRepairs`, `tools/registry/machinery-repair.ts`.
- **Change:** Route repair resume through `autoResumeDecision(..., allowOperatorResume: true)`; call `isPastAutoCancelThreshold` everywhere; supply a real `sunkCostPerAcre` or delete the field and posting; reconcile the repair exception with `lat.md/scheduler.md`.
- **Acceptance:** one comparator and one decision function govern every pause, repair and Night path; a repair completing in a closed window or smoke hold stays paused; sunk cost posts non-zero when configured.

### WP-Z07 Delegation review outcomes must reach ranking and consequences (P1)
- **Problem:** Delegation runs from divergent day/Night branches and its review telemetry never reaches the rankability record or worker consequences - unreviewed critical work is not excluded from ranking, the worker (not the reviewer) is penalised, withheld pay is an escrow, and the no-labour branch advances delegation at the wrong phases.
- **Evidence:** `extra/operations/night-labour-finance-close#F1`..`#F4`.
- **Files:** `runner/rankability.ts`, `season/attempt.ts`, `runner/conduct.ts`, `engine/verification.ts`, `engine/labor-system.ts`, `engine/delegation.ts`, `engine/worker-performance.ts`, `tools/registry/labor-payroll.ts`.
- **Change:** Pass `verification`/`delegatedReview` into the rankability record; record a manager-side incident and hold worker score until a `reviewed_bad` verdict; document escrow semantics and add a deadline/reminder; run delegation once at Night in the no-labour branch.
- **Acceptance:** an attempt with `unreviewed > verified` is excluded from ranking; an unreviewed failure does not decrement the hand's pay or score before review; withheld pay has a visible deadline.
- **Coordination:** also plan 05 WP-L22.

### WP-Z08 Work-order lifecycle single authority (P1)
- **Problem:** Terminal/queued statuses are written directly at several tool and engine sites instead of through `completeWorkOrder`/`assertTransition`; terminal orders remain mutable through `reorder_work_order` and `set_resume_conditions`; `activate_work_order` cannot resume `paused_zone_blocked`; the zone replay no-op is ignored.
- **Evidence:** `extra/operations/work-order-lifecycle#FB-03-01`, `#FB-03-02`, `zone-commit#FB-06-02`, `carryover-resume#FB-07-04`.
- **Files:** `engine/scheduler/work-orders.ts#ALLOWED`, `#assertTransition`, `#completeWorkOrder`, `tools/registry-work-orders.ts`, `tools/registry/infrastructure.ts`, `engine/animal-enterprises.ts`, `engine/scheduler/index.ts#requeueBlockedWorkOrder`, `engine/scheduler/zone-commit.ts#applyZoneCompletion`, `engine/scheduler/carry-over.ts#reorderWorkOrder`.
- **Change:** Route all terminal writes through the helpers; add an explicit `reopenWorkOrder` transition with reversal and progress reset; branch on `isPaused(order)` in activation; honour `result.committed`; refuse terminal orders in reorder/set_resume_conditions.
- **Acceptance:** `status: 'complete'` appears only inside `completeWorkOrder`; every paused status is resumable through both resume and activate; a replayed zone commit is a no-op.

### WP-Z09 Fuel accounting and reserve gating (P1)
- **Problem:** Refuel debits `fuel_expense` and credits inventory for diesel drawn into the machine tank, then the work posting debits `fuel` and credits inventory again for the same litres - double expense, and inventory is credited twice. Separately, dispatch admits a tank above the reserve, the order progresses a full phase, and the scheduler posts the full theoretical burn while the machinery pass caps the physical draw and pauses afterwards; resume paths never re-check fuel.
- **Evidence:** `extra/interaction/fuel-reserve-gating#FR-01`, `#FR-02`, `#FR-03`.
- **Files:** `machinery-logistics.ts#refuel` (yard 1069-1145, pump 985-1035), `scheduler/index.ts#postWorkOrderCosts` (2053-2130), `machinery.ts#fuelConsumptionPosting` (1406-1436), `engine/ledger.ts` chart (94-95), `engine/scheduler/machine-capability.ts` (293-305), `engine/machinery-system.ts` (416-430, 598-606), `engine/scheduler/index.ts` (1710-1810, 2477-2495), `registry/scheduler.ts#resumeContextFor` (1530-1549), `#get_work_order_resume` (1161-1225), `registry/inputs.ts` (986-1025).
- **Change:** Add a `fuel_in_tanks` asset account (refuel debits it; work debits `fuel` and credits `fuel_in_tanks`), or drop the fuel/inventory leg from `postWorkOrderCosts`. Gate progress on `fuelTankL - requiredBurn > FUEL_TANK_RESERVE_L`, post only the applied draw, refuse with `FUEL_RESERVE_LOW`/`FUEL_EMPTY` plus the `refuel` enabler, and call `machineCapabilityVerdict` from every resume path.
- **Acceptance:** after one refuel and one work phase, total fuel expense equals the delivered value of litres burned and inventory moves exactly by the yard lot removed; at 5.1 L with a 10 L requirement nothing progresses and no fuel is charged; a dry pause reports `allowed:false` with `FUEL_EMPTY`.

### WP-Z10 Ancillary income: one settlement and an authoritative guard (P1)
- **Problem:** `acceptCustomJob` computes a per-call cap and pays `min(capped, seasonRemaining)` without reading or writing the phase counter, and its season ledger is separate from `extendedSystems.ancillary.incomeCents`; the dominance guard is not called on accept, returns a boolean whose only caller derives the same caps used for the paid amount, and cap exhaustion returns OK silently.
- **Evidence:** `extra/interaction/ancillary-dominance-guard#F1`..`#F4`, `#F6`, `#F5`.
- **Files:** `engine/custom-job-market.ts#acceptCustomJob` (390-412, 72-81), `engine/ancillary-income.ts` (33-79, 187-197), `tools/registry/finance.ts#record_ancillary_income` (2876-2951, 3046-3077), `state/types.ts` (229-236), `engine/observe.ts` (3946-3955), `tools/registry/observe.ts#get_owner_status` (1695-1710).
- **Change:** One `settleAncillary(state, {phase, grossCents})` owning the phase counter and season total, called from both paths, invoking the guard; make the guard authoritative or rename it; return `capExhausted: true` with a reason; add an `ancillary` observation block.
- **Acceptance:** repeated accepts in one phase stop at the phase cap and the season cap is one bound across both paths; an exhausted call reports the cap and an enabler instead of OK; the observation's remaining equals the enforced cap.

### WP-Z11 Domain/capability/tick-set projection from one authority (P1)
- **Problem:** `activeDomains` publishes names (`farm`, `bees`) that `domainCapabilityMap` does not cover and has no `land` domain; `assertDomainCapabilities` derives `enabled` and `present` from the same predicate (tautological). `Observation.systems` is rebuilt from state presence rather than the asserted tick set, and the existing override option has no caller. Domain activation gates no tool beyond livestock and provides no opportunity or automation.
- **Evidence:** `extra/interaction/domain-activation-tick-set#F1`..`#F4`, `activated-domain-invariants#AD-01`..`#AD-05`, `multi-enterprise-pivot#MP-01`, `#MP-02`, `#MP-03`, `#MP-07`.
- **Files:** `engine/active-domains.ts#activeDomains` (11-37), `#domainCapabilityMap` (49-108), `#assertDomainCapabilities` (110-118), `#activeEnterpriseDomains` (38), `engine/observe.ts#observedSystemNames` (3120-3128, 3670, 724-726, 2901), `runner/dispatcher.ts` (414-447, 1188), `engine/systems.ts` (142-231), `tools/registry/observe.ts#get_observation` (315-358), `tools/registry.ts` (942-974), `engine/automation.ts` (498-560), `engine/profit-opportunities.ts`.
- **Change:** Derive rows from one typed domain union (add `land`, `farm`, `bees` or stop publishing them) and make `present` an independent structural check; pass `session.expectedSystems` into `buildObservation` at every call site; attach real prerequisites to enterprise tools or re-scope `activeDomains` as display-only; add bootstrap/manure opportunities and automation asset kinds or document the limit.
- **Acceptance:** a hand-built state with an active domain and a broken seam throws naming the domain; `buy_land` makes a `land` row appear; `observation.systems` equals `session.expectedSystems` before and after `manage_bees establish`; the bootstrap lever appears when affordable.

### WP-Z12 Trafficability: one read-time authority (P1)
- **Problem:** The scheduler (tick slot 3) reads `field.trafficable`, which agronomy (slot 4) writes, so it acts on the previous phase's value; the observation stamps the source tick from the read clock; resume/advisor default the gate to trafficable; queued skips are silent; one row can mix the cached flag with a live soil reason; `trafficOverride` is read via a cast but never written; resume weather comes from the un-regimed curve.
- **Evidence:** `extra/interaction/seam-ordering#SO-01`..`#SO-04`.
- **Files:** `engine/tick.ts` (33-50), `engine/agronomy.ts` (1301-1308, 1430-1444, 1534), `engine/scheduler/index.ts` (568-635, 965-995, 1233-1240, 1724-1735, 1803-1806), `registry/scheduler.ts#resumeContextFor` (1530-1549), `engine/observe.ts` (960-964, 3736-3737), `engine/observe-views.ts` (1904-1908), `tools/registry/observability.ts` (590, 641).
- **Change:** One `effectiveFieldTrafficable(state, field, completedClock)` (live soil, flood event, drainage reopen, order override) used by all scheduler gates, resume advisor and readouts; persist the source tick when agronomy writes; pass `workWindowGateForDispatch` in `resumeContextFor`; resolve weather with `state.climate`; wire or delete `trafficOverride`; emit a bounded held notice.
- **Acceptance:** a flood active at tick T stops all progress on that field in T; a resume on an untrafficable field reports `allowed:false` with the tick's code; after an agronomy pass at tick 40 a read at 44 reports 40; a row never mixes cached and live bases without a label.

### WP-Z13 Enterprise identity and queue arbitration (P1)
- **Problem:** `createWorkOrder` defaults `enterpriseId` to `fieldId`, no caller passes the optional input and no tool accepts an enterprise argument, yet the fairness comparator and starvation selector consume exactly that identity. `priority` defaults to 0 and no creator passes it, so the comparator, preemption and aging key off a near-constant; the aging bypass uses total wait and is invisible; preemption is explained only through free text.
- **Evidence:** `extra/interaction/shared-scheduler-arbiter#F1`..`#F6`.
- **Files:** `engine/scheduler/work-orders.ts#createWorkOrder` (528, 608, 630), `#sortWorkOrders` (1526-1553), `#selectNextQueuedOrder` (1706-1708), `#compareWorkOrderUrgency` (1494-1510), preemption (1638-1643), aging (1649-1716), `STARVATION_WAIT_TICKS` (1681-1688), `registry-work-orders.ts` (1098), `registry/scheduler.ts` (829, 967, 539-580), `engine/animal-enterprises.ts` (781), `engine/automation.ts` (642), `engine/scheduler/carry-over.ts` (123, 494-505).
- **Change:** Accept or derive `enterpriseId` at booking, validate it, and include it in `WorkOrderObservation`; accept a bounded `priority`; track ready-but-queued ticks for aging; export the constant and add `queueWaitTicks`/`preemptedBy` to the observation; document the full comparator.
- **Acceptance:** two orders from different enterprises on one field are arbitrated as two units; a priority-5 order dispatches before a priority-0 band peer; a weather-blocked order does not gain the aging bypass; the observation reports wait ticks and the preempting order id.

### WP-Z14 Graded-lot outlet gate at the choke point (P1)
- **Problem:** `gradedLotSaleGate` is called only at specialty channels; elevator, contract and filled-order paths settle through `sellSpotLot` with a gate that no-ops for non-processed lots. The value-added status tool computes expected revenue ignoring withdrawal/traceability blocks, and graded lots drop `sourceHerdId`, so withdrawal checks scan every herd.
- **Evidence:** `extra/interaction/output-feeds-enterprise#OF-03`..`#OF-05`.
- **Files:** `engine/value-added-processing.ts#gradedLotSaleGate` (442-470), `#finishedGoodSaleGate` (512-513), status gate (517-572), `registry/markets.ts` (228), `engine/marketing-contracts.ts` (1262), `engine/market-system.ts` (1789), `engine/markets.ts` (1052), `engine/postharvest.ts` (578-592), `registry/value-added-processing.ts` (249-257).
- **Change:** Call `gradedLotSaleGate` inside `sellSpotLot` (single choke point) mapping codes to `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE`; use `finishedGoodSaleGate` in the status tool and publish `saleBlock`; copy `sourceHerdId`/`origin` onto the graded lot.
- **Acceptance:** an expired or withdrawal-active graded lot is refused at every outlet with one code; a clean lot sells at the same price; a lot from a clean herd sells while another herd is under withdrawal.
- **Coordination:** merges with plan 07 WP-S01 and plan 06 WP-F01 - one owner for the shared outlet helper.

### WP-Z15 Phase clock hour authority (P2)
- **Problem:** `advancePhase` advances a quarter day (6 simulated hours) per phase while `PHASE_WINDOWS` declares 6/5/4/9 hours and `SimClock` has no hour coordinate, so hour-based accruals (market wet-holding, daylight overlap, automation) disagree with tick-based ones; the year-boundary snapshot tests `tick === TICKS_PER_CROP_YEAR` although Night close commits tick 1459.
- **Evidence:** `extra/operations/four-phase-clock#FB-01-02`, `#FB-01-07`, `capacity-binding#FB-04-03`.
- **Files:** `engine/clock.ts#PHASE_WINDOWS`, `#advancePhase`, `#clockAtTick`, `engine/scheduler/capacity.ts#phaseCapacity`, `engine/market-system.ts`, `engine/automation-effects.ts`, `persistence/run-store.ts#commitPhaseImpl`, `runner/phase-advance.ts`.
- **Change:** One authority - derive hours from `24 / PHASES_PER_DAY` at the three call sites, or add `hourOfDay` to `SimClock` and enforce the window in `advancePhase`; key the year snapshot on the completed clock or `tick % TICKS_PER_CROP_YEAR === TICKS_PER_CROP_YEAR - 1`; publish the phase-to-tick table.
- **Acceptance:** per-phase capacity, wet-holding and daylight all read one hour source; a snapshot lands on the last Night of each crop year.

### WP-Z16 Observation publishes authoritative operations state (P2)
- **Problem:** `systems` is a state guess, there is no crop-year progress, `ALLOWED` next operations are private, and zone composition/`committedZones` is absent; registered standing automation rules are missing from the observation.
- **Evidence:** `extra/operations/four-phase-clock#FB-01-04`, `#FB-01-05`, `work-order-lifecycle#FB-03-05`, `zone-commit#FB-06-04`, `night-passes#FB-08-04`.
- **Files:** `engine/observe.ts#observedSystemNames`, `#buildObservation`, `#Observation`, `engine/observe-views.ts`, `engine/scheduler/work-orders.ts#ALLOWED`, `engine/scheduler/zone-commit.ts`, `engine/automation-assets.ts`, `engine/automation-profiles.ts`, `tools/registry/operations.ts`, `providers/prompt.ts`.
- **Change:** Thread `session.expectedSystems`; add `cropYearTick`/`ticksRemaining`/percent; export `ALLOWED` with `nextOperations`/`enablingTool`; publish `committedZones` and per-zone factors; add an automation block to the observation and name `get_automation_status` in the Evening prompt.
- **Acceptance:** the observation lists exactly the systems that tick, exposes year progress, and every order's legal next operations; enabled rules and asset condition appear.

### WP-Z17 Automation: notice-only vs work, and rule binding (P2)
- **Problem:** The execution log's `applied` flag and wear charge fire for unchanged-state notices; the `security` rule kind can never change state; wear is flat 1/night with an optimistic service deadline and no history; the backup-capacity readout ignores the generator infrastructure factor; multi-asset kinds silently bind nothing without an explicit `assetId`.
- **Evidence:** `extra/operations/night-asset-effects#F1`, `#F3`, `night-passes#FB-08-01`..`#FB-08-03`.
- **Files:** `engine/automation.ts#executeAutomationAsset`, `#runNightAutomations`, `engine/automation-assets.ts#AUTOMATION_ASSET_EFFECTS`, `#useAutomationAsset`, `#assetForRule`, `#boundAssetIdsForRules`, `engine/automation-profiles.ts`, `engine/power-system.ts#powerAvailable`, `tools/registry/operations.ts`.
- **Change:** Record `stateChanged` separately from notices and base wear on it; give `security` a persisted effect or remove it; add `wearPerNight` and a bounded multi-night log with a deadline derived from history; report derated backup kW; require or derive `assetId` for multi-asset kinds and correct the doc.
- **Acceptance:** a powered camera night leaves condition unchanged and logs a notice, not `applied`; `backupCapacityKw` never exceeds `powerAvailable`; a multi-asset rule either binds a named asset or reports a distinct ambiguity reason.

### WP-Z18 Carry-over readouts and thresholds from shared constants (P2)
- **Problem:** `machineHoldRemainingDays` is off by one against `age > MACHINE_HOLD_DAYS`, overdue cancel uses strict `>` at the documented 21-day horizon, `autoCancelDays` always reports the pause TTL, a missing due year is read as year 0, and a paused order with a null stamp never expires.
- **Evidence:** `extra/operations/carryover-resume#FB-07-03`, `paused-ttl-overdue-bump#F2`, `#F4`, `#F6`.
- **Files:** `engine/observe.ts#carryoverObservation`, `engine/scheduler/carry-over.ts#isStale`, `#overdueCancelDue`, `#pausedDays`, `engine/scheduler/work-orders.ts#absoluteDueDay`, `engine/scheduler/index.ts`.
- **Change:** Align formulas with the `>` boundary or expose the absolute expiry day; use `>=` or document strictness; publish pause and overdue horizons separately; treat a missing due year as unknown and anchor at creation; backfill `pausedDay` at restore.
- **Acceptance:** readout remaining days equals the Night release day; an order exactly at the horizon cancels; a legacy paused order expires.

### WP-Z19 Machinery postings: lay-up, parts, seed reversal (P2)
- **Problem:** Winter lay-up posts 8,500¢ every freezing night without a once key, so draw-out and re-lay-up recharges; spare parts are a starting-only lot with no catalog entry, one yard repair consumes them permanently, and the dealer path credits inventory for parts without consuming any; the manual lay-up branch is dead. Seed settled at planting binding is not reversed when a bound order is cancelled before work.
- **Evidence:** `extra/interaction/wear-breakdown-capacity#WB-02`..`#WB-04`, `extra/operations/capacity-binding#FB-04-04`.
- **Files:** `engine/machinery-system.ts` (676-680, 2423-2440, 2476-2588), `registry/machinery-logistics.ts` (1713, 1943), `registry/machinery-repair.ts` (55, 244-296, 413-432), `engine/scenario.ts` (219-225), `engine/machinery.ts` (76), `tools/registry-work-order-planting.ts`, `tools/registry/scheduler.ts`, `engine/scheduler/index.ts#reverseWorkOrderCosts`.
- **Change:** Post lay-up with a once key per machine-year; add a `spare-parts` catalog product (or mint from the shop) and either consume parts on dealer repair or stop crediting inventory; honour or delete `layUpRequested`; reverse the seed lot and ledger entry on cancel when no field effect has landed, or disclose sunk seed.
- **Acceptance:** lay-up, draw-out, another freezing night charges once; after a dealer repair with a stocked lot the lot falls by one and inventory by the same value; cancelling a bound-but-unworked planting restores the seed lot and ledger.

### WP-Z20 Error classification and mask-coverage fallback (P2)
- **Problem:** Lifecycle/zone misuse throws plain `TypeError`, which `classifyToolError` maps to `HARNESS_ERROR`; boundary rejections never increment `failureCounts`, so the three-strike lock covers only handler failures. The mask fallback is under-specified: `MAX_COVERAGE_COLS` is dead and misdocumented, `coverageGridForOrder` returns a reasonless null, the note does not discriminate cap kinds, and no durable per-order mask mode is recorded.
- **Evidence:** `extra/operations/work-order-lifecycle#FB-03-03`, `zone-commit#FB-06-03`, `locks-deadlines-dryrun#F3`, `coverage-run-cap-fallback#F1`, `#F2`, `sorting-rasterization#FB-05-02`, `#FB-05-03`.
- **Files:** `engine/scheduler/work-orders.ts`, `engine/scheduler/zone-commit.ts`, `tools/tool-codes.ts#classifyToolError`, `runner/dispatcher.ts#invokeToolCore`, `engine/scheduler/work-orders.ts#MAX_COVERAGE_COLS`, `#WORK_ORDER_MASK_CELL_CAP`, `#coverageGridForOrder`, `#noteMaskFallback`, `#advanceWorkOrder`, `engine/observe.ts#WorkOrderObservation`.
- **Change:** Throw `FarmBenchError`/`ToolInputError` with stable domain codes; increment `failureCounts` for boundary rejections or document the narrower lock; return `{ok:true, grid} | {ok:false, reason}` and forward the reason; persist `maskMode`/`maskFallbackReason`; scale the cell cap with resolution; enforce or delete `MAX_COVERAGE_COLS`.
- **Acceptance:** a repeated malformed or out-of-phase call reaches `LIMIT_REACHED` and no agent mistake is a harness fault; every order exposes a durable mask mode; a 1 m order up to standard field size keeps the full mask.

### WP-Z21 Low-severity field/enterprise lifecycle odds (P2)
- **Problem:** `convertFieldToEnergy` in the interaction path checks only whole-field `cropStand`, so a zoned or perennial live crop can be converted; `buy_land` creates a partial field with no zones/grid/microclimate while realism always materialises them; the digestate daily stamp is set on a partial application; post-harvest trim loss is never posted to the ledger.
- **Evidence:** `extra/interaction/output-feeds-enterprise#OF-01`, `#OF-02`, `#OF-06`, `multi-enterprise-pivot#MP-04`.
- **Files:** `engine/diversified-enterprises.ts#convertFieldToEnergy` (639-668, 1528-1620), `registry/diversification.ts` (235, 392), `engine/crop-zone-commit.ts` (773-870), `engine/postharvest.ts` (538-620), `registry/crop-animal-expansion.ts` (105-130), `registry/leases.ts#buy_land` (940-1030), `engine/scenario.ts` (701-740), `engine/state/invariants-advanced-systems.ts` (231-330).
- **Change:** Refuse conversion when any zone has a stand or a perennial block exists (`FIELD_HAS_CROP` with `terminate_crop`) and clear zone progress on success; create bought fields through the opening-field pipeline or stamp `zonesPending`; allow a same-day digestate top-up below target or stamp only at the target rate; post the trim loss as debit `losses`/credit `inventory` (or value the graded lot at consumed kg).
- **Acceptance:** a zoned field is refused, then converts after termination with no zone stand; a new field has 1-6 zones summing to its acres and a `gridRef`; two small digestate lots apply the remainder the same day; after a post-harvest pass the sum of lot values delta equals the ledger inventory delta.

### WP-Z22 Farm-plan seams and operator eligibility (P2)
- **Problem:** The whole-farm plan writes only plan records and is never joined to queued orders, priorities or enterprise identities; same-year re-plan and amend-without-plan refusals return `PRECONDITION_FAILED` with empty data; plan variance re-derives `year*365 + day`. Owner eligibility differs between dispatch (`fatigue >= 90`) and activation (`ownerWellbeingScore < 30`); daylight is only a boolean; the phase-length prefilter excludes short-shift hands using full field hours.
- **Evidence:** `extra/interaction/shared-scheduler-arbiter#F4`, `multi-enterprise-pivot#MP-05`, `#MP-06`, `extra/operations/qualification-daylight-gate#F1`, `#F2`, `#F4`.
- **Files:** `engine/farm-plan.ts` (109-182), `tools/registry/farm-plan.ts#record_farm_plan` (17-68), `core/calendar.ts#absoluteRunDay` (94-102), `engine/scheduler/index.ts#operatorQualifiedForOperation`, `#availableOperatorIds`, `tools/registry-work-order-activation.ts`, `engine/wellbeing-system.ts`, `engine/observe-views.ts`, `engine/labor.ts#workerAvailable`.
- **Change:** State the advisory scope explicitly (or add opt-in materialization), return `{reason, amend:true, enablingTool}` on refusals, call `absoluteRunDay`; one owner-eligibility helper used by both paths; publish `daylightHours`/`fieldHours`; pass `HOURS_PER_ORDER_PHASE_TICK` to `workerAvailable`; correct the scheduler doc.
- **Acceptance:** the second non-amend call names `amend:true`; dispatch and activation refuse the same owner set; a 4 h hand can bind in an 8 h phase.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Core loss paths | WP-Z01, WP-Z09 | P0 plus double-expense fuel |
| B - Night gate & lifecycle | WP-Z02, WP-Z08, WP-Z17 | `dispatcher`/`work-orders` |
| C - Capacity & clock | WP-Z03, WP-Z04, WP-Z15, WP-Z18 | `capacity.ts`/`clock.ts` |
| - D - Pause/resume/rollback | WP-Z05, WP-Z06, WP-Z19 | carry-over + snapshot |
| E - Settlement & identity | WP-Z07, WP-Z10, WP-Z13, WP-Z14 | rankability, ancillary, scheduler identity, graded lots |
| F - Read-time authority | WP-Z11, WP-Z12, WP-Z16 | domains, trafficability, observation |
| G - Residuals | WP-Z20, WP-Z21, WP-Z22 | Low severity |

## 6. Coordination and deferral notes

- Shared files with plans 01, 05, 07, 11, 14: `scheduler/*`, `labor-system.ts`, `capacity.ts`, `work-orders.ts`, `machinery-system.ts`, `underlying market paths`. Check `LEDGER.json`/`CORE_BACKLOG.json` for in-progress claims and `git status`; **defer contended WPs to the back of your queue** (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/03` and `/08` frame the backlog side; link them.
- Owner decisions: security automation persisted effect vs removal; repair auto-resume exception; `MAX_COVERAGE_COLS`; alias tool registration; `sunkCostPerAcre`; domains gate tools vs display-only; contractor crew days in dispatch; ancillary guard authoritative vs renamed; manual lay-up; plan materialization.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
