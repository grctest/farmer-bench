# Digest C28 - operations-clock
Scope: 16 audits (agent-extra-readiness/operations). Severity totals: C0 H1 M8 L63 I0.
Audits digested: batch-rollback, capacity-binding, carryover-resume, coverage-run-cap-fallback, four-phase-clock, locks-deadlines-dryrun, night-asset-effects, night-labour-finance-close, night-mutation-gate, night-passes, overhead-reserve-capacity, paused-ttl-overdue-bump, qualification-daylight-gate, sorting-rasterization, work-order-lifecycle, zone-commit

## Clusters
### K1. Zone-committed inventory is discarded at dispatch reconciliation (H1; 1 finding across 1 audit)
- Root cause: `applyZoneDECommit` appends harvest crop and straw-bedding lots to `state.inventory`, but the dispatch reconciliation builds `next` from `seedState.inventory`, which never sees zone commits; later settlement for zoned D/E orders is skipped, so the lots vanish silently while the field and order show the zone harvested.
- Modules/files: `engine/scheduler/index.ts` dispatch zone commits (:1130-1168) and reconciliation (:1486-1513); `engine/crop-zone-commit.ts#applyZoneDECommit`; `engine/crop-operations.ts` no-op harvest completion hook.
- Representative findings: `zone-commit#FB-06-01` - Zone-committed inventory is discarded by the dispatch reconciliation
- Fix sketch: reconcile deltas instead of overwriting - carry `zoneFieldState` as the base for subsequent seed consumption, or apply the seed-consumption delta onto `zoneFieldState.inventory`; add a `runScheduler`-level regression test for zoned harvest inventory.
- Acceptance: a zoned harvest order leaves its crop/straw lots in post-phase inventory and the ledger; non-zoned seed consumption still nets correctly.
- Priority: P0 - silent economic loss in a core harvest path; source-traced, explicitly not re-probed.

### K2. Night gate disagrees with the published tool surface (M1 L6; 7 findings across 3 audits)
- Root cause: the Night gate classifies by `readOnly` and never exempts `dry_run`, while `availableTools`/`exportToolSchemas` publish `'*'`-phase and alias-only names the gate or dispatcher rejects; Night guidance is rendered only in the Evening prompt.
- Modules/files: `runner/dispatcher.ts#invokeToolCore` Night gate (:1164-1184) and `#availableTools`; `tools/dry-run.ts#withDryRun`; `tools/registry.ts#DRY_RUN_DOMAINS`, `#availableToolsForState`, `#ENV_ALIAS_TOOLS`; `providers/prompt.ts`.
- Representative findings: `night-mutation-gate#FB-02-01` - Dry-run previews are refused at Night; `four-phase-clock#FB-01-06` - Night gate rejects documented dry_run previews and advertises rejected tools; `night-mutation-gate#FB-02-02` - Night tool list advertises mutations the gate rejects; `night-mutation-gate#FB-02-04` - Alias-only tool names are published but unreachable through the dispatcher
- Fix sketch: compute `previewOnly = dry_run === true && tool.acceptsDryRun` and let it past the Night gate; filter the Night list with the same predicate the gate uses; register alias names in the phase index or stop exporting them; render the Night advisory whenever `interactive === false`; record per-phase call/rejection counters and add a forced-Night smoke attempt.
- Acceptance: `buy_machine({dry_run:true})` at Night returns a preview and leaves state hashed-identical; every tool in the Night list is callable at Night; an alias schema is either invocable or absent.
- Priority: P1 - documented capability is dead and an unattended agent hits guaranteed dead ends that can trip the three-strike lock.

### K3. Capacity authority is split between activation, dispatch and readouts (M1 L5; 6 findings across 2 audits)
- Root cause: capacity is derived by callers with different inputs - activation tools call `capacityResourcesForState` without the catalog and enforce only same-truck double booking, dispatch uses catalog-aware resources plus truck-slot gates, and `get_action_capacity`/`capacityTruthView` report gross slots without netting bound operators or trucks.
- Modules/files: `engine/scheduler/capacity.ts#capacityResourcesForState`, `#availableSlotsFor`, `#schedulableCrewSlots`; `engine/scheduler/index.ts` dispatch gates (:1242-1257); `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `tools/registry/scheduler.ts` `get_action_capacity`.
- Representative findings: `overhead-reserve-capacity#F1` - get_action_capacity does not report net operator or truck slots; `capacity-binding#FB-04-01` - Capacity derivation is catalog-aware in some callers and blind in others; `capacity-binding#FB-04-02` - Truck-fleet slots are not enforced at activation; `overhead-reserve-capacity#F2` - schedulableCrewSlots has no dispatch caller and disagrees with crewSlotsAfterReserves
- Fix sketch: make the catalog required for production capacity derivation; check `boundTruckSlots(...) >= resources.trucks` at activation; publish `boundTrucks`, `truckSlotsFree` and `dispatchSlots = availableSlotsFor(...)` in `get_action_capacity`; delete or reimplement `schedulableCrewSlots`; dedupe bound ids in `capacityTruthView`.
- Acceptance: activation response and next-tick dispatch agree on free crew/machine/truck slots for the same state; a yard-only implement does not inflate the machine count; two orders holding one id report one used slot.
- Priority: P1 - agents over-commit and see orders demoted a tick later.

### K4. Sleep, wake and dry-run clock semantics (M2 L1; 3 findings across 2 audits)
- Root cause: sleep handling clamps with `Math.max(1, remaining)` and treats `wake_in_days=1` as a single phase, so the clock can step one day past the attempt horizon and the envelope can report a sleep that did not happen; `advance_one_day` dry-run is a free no-op preview.
- Modules/files: `runner/dispatcher.ts#clampSleepToHorizon`, sleep branch, `advance_one_day` early return; `runner/phase-advance.ts#advanceSleepDays`; `runner/phase-controller.ts#parseSleepRequest`; `season/attempt.ts#executeAttemptInner`.
- Representative findings: `four-phase-clock#FB-01-01` - Multi-day sleep can step past the attempt horizon; `locks-deadlines-dryrun#F1` - advance_one_day dry run reports no change and costs no round; `four-phase-clock#FB-01-03` - wake_in_days=1 degrades to one phase while reported as a sleep
- Fix sketch: clamp to `Math.max(0, remaining)` and return a zero-day no-op or `LIMIT_REACHED`; assert `simulatedDays <= days` and horizon in `executeAttemptInner`; key the horizon hold on `parseSleepRequest(args) !== null`; simulate `advance_one_day` dry-run on a cloned run or reject `dry_run` for it.
- Acceptance: a sleep at the horizon advances zero days and `simulatedDays` never exceeds declared days; `sleep.days` equals simulated days; a dry-run day advance charges a round and reports a real diff.
- Priority: P1 - horizon-derived stewardship accounting can be inflated and the preview lies.

### K5. Rollback snapshot misses mutable session state (M1 L6; 7 findings across 2 audits)
- Root cause: `SessionMutableSnapshot` captures only part of the mutable session - `harnessErrors`, the trimmed transcript head, grid `lastStats`/rollup counters, `capacityResources` and the run reference are not restored (or rely on engine immutability), and dry-run shares the live context.
- Modules/files: `runner/session-snapshot.ts#SessionMutableSnapshot`/`#restoreSessionMutable`; `runner/dispatcher.ts#pushHarnessError`, `ToolSession`; `runner/session-commit.ts` transcript trim; `engine/spatial/grid-tick.ts#lastGridTickStats`; `engine/spatial/parallel/rollup-cache.ts`; `tools/dry-run.ts#invokeDryRun`; `tools/registry/grid.ts#liveGridSummary`.
- Representative findings: `batch-rollback#F1` - session.harnessErrors is mutated by a batch but never captured/restored; `batch-rollback#F2` - Transcript restore is length-only; `batch-rollback#F5` - get_grid_status reads process-global tick stats instead of the session world; `locks-deadlines-dryrun#F4` - invokeDryRun does not isolate context
- Fix sketch: snapshot and restore `harnessErrors` (truncate or merge monotonically), shallow-copy the transcript, reset `lastStats` and rollup counters, mark `capacityResources` readonly or capture it, document/freeze the run immutability contract, hand dry runs a context without `db`/`runId` and with cloned grid/cache, and call `lastGridTickStats(context.gridWorld)`.
- Acceptance: a failed batch restores every observable field (state hash plus diagnostics) and leaves no harness fault; two concurrent sessions never cross-report grid stats; a dry run cannot mutate live grid or db.
- Priority: P1 - attempt classification and retry evidence can be corrupted by a clean rollback.

### K6. Resume/cancel decision authority is duplicated and bypassed (M1 L4; 5 findings across 2 audits)
- Root cause: the Night TTL path and the repair-downtime path re-implement or bypass `autoResumeDecision`/`isPastAutoCancelThreshold`, so window holds, resume conditions and the pause-TTL cap are skipped on some paths; the priced cancellation helper is inert because `sunkCostPerAcre` has no supplier; operator pauses are auto-resumed after repair contrary to the doc.
- Modules/files: `engine/scheduler/index.ts` Night carry-over block (:2283-2305); `engine/scheduler/carry-over.ts#autoResumeDecision`, `#applyResumeCancel`, `#isPastAutoCancelThreshold`; `engine/machinery-system.ts#completeReadyRepairs`; `tools/registry/machinery-repair.ts`.
- Representative findings: `paused-ttl-overdue-bump#F5` - Repair-downtime auto-resume bypasses autoResumeDecision gates; `carryover-resume#FB-07-01` - Night stale-cancel bypasses the documented single comparator; `paused-ttl-overdue-bump#F1` - Night TTL path re-implements the shared comparator; `carryover-resume#FB-07-02` - The priced cancellation is advisory-only
- Fix sketch: route repair resume through `autoResumeDecision(..., allowOperatorResume: true)`; call `isPastAutoCancelThreshold` everywhere; supply a real `sunkCostPerAcre` or delete the field and posting; reconcile the repair exception with `lat.md/scheduler.md#Carry-over and resume`.
- Acceptance: one comparator and one decision function govern every pause, repair and Night path; a repair completing in a closed window or smoke hold stays paused; sunk cost posts non-zero when configured.
- Priority: P1 - a repair can reactivate an order in an illegal window and reset its TTL clock.

### K7. Delegation review outcomes never reach ranking or consequences (M1 L3; 4 findings across 1 audit)
- Root cause: delegation runs from divergent day/Night branches and its review telemetry never reaches the rankability record or worker consequences - unreviewed critical work is not excluded from ranking, the worker (not the reviewer) is penalised, withheld pay is an escrow, and the no-labour branch advances delegation at the wrong phases.
- Modules/files: `runner/rankability.ts`; `season/attempt.ts`; `runner/conduct.ts`; `engine/verification.ts`; `engine/labor-system.ts`; `engine/delegation.ts`; `engine/worker-performance.ts`; `tools/registry/labor-payroll.ts`.
- Representative findings: `night-labour-finance-close#F1` - Unreviewed-critical ranking exclusion has no production caller; `night-labour-finance-close#F3` - Unreviewed-critical failure penalises the worker, not the reviewer; `night-labour-finance-close#F4` - Withheld pay is an escrow, not a payroll block; `night-labour-finance-close#F2` - No-labour branch runs delegation on interactive phases and skips it at Night
- Fix sketch: pass `verification`/`delegatedReview` into the rankability record; record a manager-side incident and hold worker score until a `reviewed_bad` verdict; document escrow semantics and add a deadline/reminder; run delegation once at Night in the no-labour branch.
- Acceptance: an attempt with `unreviewed > verified` is excluded from ranking; an unreviewed failure does not decrement the hand's pay or score before review; withheld pay has a visible deadline.
- Priority: P1 - the documented ranking consequence silently does not apply.

### K8. Work-order lifecycle authority is bypassed (M1 L4; 5 findings across 3 audits)
- Root cause: terminal/queued statuses are written directly at several tool and engine sites instead of through `completeWorkOrder`/`assertTransition`; terminal orders remain mutable through `reorder_work_order` and `set_resume_conditions`; `activate_work_order` cannot resume `paused_zone_blocked`; the zone replay no-op is ignored.
- Modules/files: `engine/scheduler/work-orders.ts#ALLOWED`, `#assertTransition`, `#completeWorkOrder`; `tools/registry-work-orders.ts` winterise; `tools/registry/infrastructure.ts` tile repair; `engine/animal-enterprises.ts` fish harvest; `engine/scheduler/index.ts#requeueBlockedWorkOrder`; `engine/scheduler/zone-commit.ts#applyZoneCompletion`; `engine/scheduler/carry-over.ts#reorderWorkOrder`.
- Representative findings: `work-order-lifecycle#FB-03-01` - Terminal/queued statuses are written outside the lifecycle authority; `work-order-lifecycle#FB-03-02` - activate_work_order cannot resume a paused_zone_blocked order; `zone-commit#FB-06-02` - The replay no-op from applyZoneCompletion is ignored; `carryover-resume#FB-07-04` - set_resume_conditions mutates terminal orders
- Fix sketch: route all terminal writes through the helpers; add an explicit `reopenWorkOrder` transition with reversal and progress reset; branch on `isPaused(order)` in activation; honor `result.committed`; refuse terminal orders in reorder/set_resume_conditions.
- Acceptance: `status: 'complete'` appears only inside `completeWorkOrder`; every paused status is resumable through both resume and activate; a replayed zone commit is a no-op.
- Priority: P1 - completion hooks and bindings can double-run or leak.

### K9. Domain errors are classified as harness faults and do not feed the lock (L3; 3 findings across 3 audits)
- Root cause: lifecycle/zone misuse throws plain `TypeError`, which `classifyToolError` maps to `HARNESS_ERROR` (`harness: true`); boundary rejections (validation, phase gate, budget) never increment `failureCounts`, so the three-strike lock only covers handler failures.
- Modules/files: `engine/scheduler/work-orders.ts` lifecycle guards; `engine/scheduler/zone-commit.ts`; `tools/tool-codes.ts#classifyToolError`; `runner/dispatcher.ts#invokeToolCore`.
- Representative findings: `work-order-lifecycle#FB-03-03` - TypeError lifecycle guards would classify as harness faults; `zone-commit#FB-06-03` - Incomplete-zone refusal is a TypeError (harness-classified); `locks-deadlines-dryrun#F3` - Three-strike lock ignores boundary rejections
- Fix sketch: throw `FarmBenchError`/`ToolInputError` with stable domain codes from these guards; increment `failureCounts` for boundary rejections (keeping per-phase clear semantics) or document the narrower lock.
- Acceptance: a repeated malformed or out-of-phase call reaches `LIMIT_REACHED`; no agent mistake is reported as a harness fault.
- Priority: P2 - mostly latent today because the tool layer guards each case, but misclassification corrupts attempt stats.

### K10. Mask-coverage fallback is under-specified (L6; 6 findings across 2 audits)
- Root cause: `MAX_COVERAGE_COLS` is a dead constant (316) that the doc reports as 100,000 and `coverageGridForOrder` never checks; the fallback returns a reasonless null, the note does not discriminate run cap/cell cap/unsupported cellM, the 100k cell cap makes cellM=1 unusable above ~24.71 acres, and no durable per-order mask mode is recorded.
- Modules/files: `engine/scheduler/work-orders.ts#MAX_COVERAGE_COLS`, `#WORK_ORDER_MASK_CELL_CAP`, `#coverageGridForOrder`, `#noteMaskFallback`, `#advanceWorkOrder`; `engine/observe.ts#WorkOrderObservation`.
- Representative findings: `coverage-run-cap-fallback#F1` - MAX_COVERAGE_COLS is a dead constant and its doc contradicts the source; `sorting-rasterization#FB-05-02` - cellM = 1 triggers the cell cap above ~24.71 acres; `coverage-run-cap-fallback#F2` - coverageGridForOrder returns a reasonless null; `sorting-rasterization#FB-05-03` - Mask fallback has no durable per-order record
- Fix sketch: return `{ ok: true, grid } | { ok: false, reason }` and forward the reason to a single `noteMaskFallback`; append the cap kind and maximum permille; persist `maskMode`/`maskFallbackReason` in `WorkOrderObservation`; scale the cell cap with resolution; enforce or delete `MAX_COVERAGE_COLS`; correct `lat.md/scheduler.md`.
- Acceptance: every order exposes a durable mask mode; a geometry-caused fallback always emits a note with its true reason; a 1 m order up to standard field size keeps the full mask.
- Priority: P2 - correctness is preserved but the agent cannot tell which encoding it is on.

### K11. Automation conflates notice-only effects with work (L6; 6 findings across 2 audits)
- Root cause: the automation asset model treats `notice_only` kinds as work - the execution log's `applied` flag and wear charge fire for unchanged-state notices, the `security` rule kind can never change state, wear is a flat 1/night with an optimistic service deadline and no history, and the backup-capacity readout ignores the generator infrastructure factor.
- Modules/files: `engine/automation.ts#executeAutomationAsset`, `#runNightAutomations`; `engine/automation-assets.ts#AUTOMATION_ASSET_EFFECTS`, `#useAutomationAsset`; `engine/automation-profiles.ts`; `engine/power-system.ts#powerAvailable`; `tools/registry/operations.ts` `get_automation_status`.
- Representative findings: `night-asset-effects#F3` - Notice-only night effects still consume a wear point; `night-passes#FB-08-01` - The security rule kind is advisory-only; `night-passes#FB-08-03` - The execution log's applied flag conflates notice-only execution with state change; `night-asset-effects#F1` - backupCapacityKw ignores the generator infrastructure factor
- Fix sketch: record `stateChanged` separately from a notices array and base wear on it; give `security` a persisted effect or remove the kind; add `wearPerNight` and a bounded multi-night log, derive the deadline from execution history; report derated backup kW beside the raw value.
- Acceptance: a powered camera night leaves condition unchanged and logs a notice, not `applied`; `backupCapacityKw` never exceeds `powerAvailable`; the service deadline is never later than the real release.
- Priority: P2 - economic drift and untrustworthy readouts, no immediate dead end.

### K12. Automation rule binding and observability (L2; 2 findings across 1 audit)
- Root cause: the doc claims each enabled rule binds exactly one asset, but multi-asset kinds (`overnight_work_continuation`, `security`) silently bind nothing without an explicit `assetId`; registered standing rules are absent from `Observation`.
- Modules/files: `engine/automation-assets.ts#assetForRule`, `#boundAssetIdsForRules`; `engine/automation-profiles.ts`; `engine/observe.ts`; `tools/registry/operations.ts`; `providers/prompt.ts`.
- Representative findings: `night-passes#FB-08-02` - Shared rule kinds bind nothing when unbound; `night-passes#FB-08-04` - Registered standing rules are not in the Observation
- Fix sketch: require or derive `assetId` for multi-asset kinds, split the advisory code (no asset vs ambiguous), correct the doc, add an automation block to `Observation`, and name `get_automation_status` in the Evening prompt.
- Acceptance: a multi-asset rule either binds a named asset or reports an ambiguity reason distinct from "no asset"; the observation lists enabled rules and asset condition.
- Priority: P2 - silent no-op automation and blind Night planning.

### K13. Phase clock hour authority (L3; 3 findings across 2 audits)
- Root cause: `advancePhase` advances a quarter day (6 simulated hours) per phase while `PHASE_WINDOWS` declares 6/5/4/9 hours and `SimClock` has no hour coordinate, so hour-based accruals (market wet-holding, daylight overlap, automation) disagree with tick-based ones within a phase; the year-boundary snapshot tests `tick === TICKS_PER_CROP_YEAR` although the Night close commits tick 1459.
- Modules/files: `engine/clock.ts#PHASE_WINDOWS`, `#advancePhase`, `#clockAtTick`; `engine/scheduler/capacity.ts#phaseCapacity`; `engine/market-system.ts`; `engine/automation-effects.ts`; `persistence/run-store.ts#commitPhaseImpl`; `runner/phase-advance.ts`.
- Representative findings: `four-phase-clock#FB-01-02` - PHASE_WINDOWS hours are advisory, not the tick cadence; `capacity-binding#FB-04-03` - Phase window hours disagree with the uniform tick cadence; `four-phase-clock#FB-01-07` - Year-boundary snapshot condition is off by one
- Fix sketch: one authority - derive hours from `24 / PHASES_PER_DAY` at the three call sites, or add `hourOfDay` to `SimClock` and enforce the window in `advancePhase`; key the year snapshot on the completed clock or `tick % TICKS_PER_CROP_YEAR === TICKS_PER_CROP_YEAR - 1`; publish the phase-to-tick table.
- Acceptance: per-phase capacity, wet-holding and daylight all read one hour source; a snapshot lands on the last Night of each crop year.
- Priority: P2 - per-day totals still sum to 24, so the error is intra-day.

### K14. Carry-over readouts and thresholds drift from the shared constants (L5; 5 findings across 2 audits)
- Root cause: observation and threshold math are independently derived from the shared constants - `machineHoldRemainingDays` is off by one against `age > MACHINE_HOLD_DAYS`, overdue cancel uses strict `>` at the documented 21-day horizon, `autoCancelDays` always reports the pause TTL, a missing due year is read as year 0, and a paused order with a null stamp never expires.
- Modules/files: `engine/observe.ts#carryoverObservation`; `engine/scheduler/carry-over.ts#isStale`, `#overdueCancelDue`, `#pausedDays`; `engine/scheduler/work-orders.ts#absoluteDueDay`; `engine/scheduler/index.ts` Night anchor.
- Representative findings: `carryover-resume#FB-07-03` - machineHoldRemainingDays is off by one against the actual release; `paused-ttl-overdue-bump#F2` - Overdue cancel uses strict `>` at the documented 21-day horizon; `paused-ttl-overdue-bump#F4` - absoluteDueDay treats a missing due year as year 0; `paused-ttl-overdue-bump#F6` - A paused order with pausedDay === null never expires
- Fix sketch: align formulas with the `>` boundary or expose the absolute expiry day; use `>=` or document strictness; publish pause and overdue horizons separately; treat a missing due year as unknown and anchor at creation; backfill `pausedDay` at restore.
- Acceptance: readout remaining days equals the Night release day; an order exactly at the horizon cancels; a legacy paused order expires.
- Priority: P2 - one-day drift, but multi-year runs can mis-anchor orders.

### K15. Observation surface omits authoritative state (L4; 4 findings across 3 audits)
- Root cause: the compact observation derives its view instead of publishing authoritative state - `systems` is a state guess, there is no crop-year progress, `ALLOWED` next operations are private, and zone composition/`committedZones` is absent.
- Modules/files: `engine/observe.ts#observedSystemNames`, `#buildObservation`, `#Observation`; `engine/observe-views.ts` work-order slice; `engine/scheduler/work-orders.ts#ALLOWED`; `engine/scheduler/zone-commit.ts`.
- Representative findings: `four-phase-clock#FB-01-04` - Observation systems is a state-derived guess, not the live set; `four-phase-clock#FB-01-05` - No crop-year progress readout in the observation; `work-order-lifecycle#FB-03-05` - Legal next operations are not observable; `zone-commit#FB-06-04` - Zone composition is not observable
- Fix sketch: thread `session.expectedSystems` into `get_observation`; add `cropYearTick`/`ticksRemaining`/percent; export `ALLOWED` with `nextOperations`/`enablingTool`; publish `committedZones` and per-zone factors.
- Acceptance: the observation lists exactly the systems that tick, exposes year progress, and every order's legal next operations.
- Priority: P2 - costs rounds and misleads planning, no state corruption.

### K16. Seed settled at binding is not reversed on cancel (L1; 1 finding across 1 audit)
- Root cause: `plant_field` consumes the seed lot and posts the ledger at binding, but `cancel_work_order` and the stale-pause auto-cancel path reverse only fuel/wear, leaving seed stranded with no crop and no refund path.
- Modules/files: `tools/registry-work-order-planting.ts` settle at binding; `tools/registry/scheduler.ts` cancel; `engine/scheduler/index.ts#reverseWorkOrderCosts`.
- Representative findings: `capacity-binding#FB-04-04` - Seed settled at binding is not reversed when a bound order is cancelled before work
- Fix sketch: reverse the seed lot and ledger entry on cancel when no field effect has landed, or disclose sunk seed in the cancel envelope.
- Acceptance: cancelling a bound-but-unworked planting restores the seed lot and ledger; a worked order does not.
- Priority: P2 - economic loss, narrow window.

### K17. Operator eligibility and daylight authorities diverge (L4; 4 findings across 1 audit)
- Root cause: owner eligibility is documented more strictly than implemented and differs between dispatch (`fatigue >= 90`) and activation (`ownerWellbeingScore < 30`); daylight is exposed only as a boolean; the phase-length prefilter excludes short-shift hands using full field hours instead of the 2 h per-order booking.
- Modules/files: `engine/scheduler/index.ts#operatorQualifiedForOperation`, `#availableOperatorIds`; `tools/registry-work-order-activation.ts`; `engine/wellbeing-system.ts`; `engine/observe-views.ts`; `engine/labor.ts#workerAvailable`.
- Representative findings: `qualification-daylight-gate#F1` - Docs claim owner injury/retirement gate that the source does not implement; `qualification-daylight-gate#F2` - Owner wellbeing gate differs between dispatch and activation; `qualification-daylight-gate#F4` - Phase-length prefilter can exclude a short-shift hand for the whole phase
- Fix sketch: one owner-eligibility helper used by both paths; correct `lat.md/scheduler.md:63`; publish `daylightHours`/`fieldHours` per order; pass `HOURS_PER_ORDER_PHASE_TICK` to `workerAvailable`.
- Acceptance: dispatch and activation refuse the same owner set; a 4 h hand can bind in an 8 h phase; the doc lists only gates that can fire.
- Priority: P2 - over-conservative binding and stale docs.

## Cross-cutting root causes
- Duplicated authority between tool-side and engine-side paths - affects K3, K6, K8, K13, K17.
- Published surface (docs, constants, tool lists) promises more than the dispatcher enforces - affects K2, K6, K10, K12, K13, K17.
- Agent-facing readouts derived instead of sourced from the authoritative state - affects K3, K10, K11, K14, K15.
- Snapshot/isolation completeness of mutable session state - affects K5 (and K9's harness classification).
- Notice-only vs state-changing effects conflated - affects K11, K12.

## Backlog overlap hints
- scheduler/clock/capacity - likely overlaps CORE_BACKLOG modules: machinery, labour-system, contractor-capacity, market-system, weather (wet-holding/daylight hours)
- automation/power - likely overlaps CORE_BACKLOG modules: automation, power-system
- delegation/payroll/ranking - likely overlaps CORE_BACKLOG modules: labour-system, finance
- work-order lifecycle/zone commit - likely overlaps CORE_BACKLOG modules: crop-completion, infrastructure-assets, storage-logistics, machinery-repair
- observation/coverage readouts - likely overlaps CORE_BACKLOG modules: observe

## Context notes
- All 16 audits had a `findings-and-fixes.md`; all were read. Richest audits: four-phase-clock (7 findings, 1 Medium), batch-rollback (6), paused-ttl-overdue-bump (6), night-mutation-gate (5), work-order-lifecycle (5), carryover-resume (5).
- Every finding is source-verified or source-traced; none was re-probed at runtime (source-only batches). `zone-commit#FB-06-01` (High) is explicitly "source-traced; not re-probed" and is the top item to confirm with a fixed-seed dispatcher probe.
- Cross-audit duplicates are consistent, not contradictory: MAX_COVERAGE_COLS doc drift (coverage-run-cap F1 and sorting FB-05-01), Night dry-run refusal (four-phase FB-01-06 and night-mutation FB-02-01), Night TTL comparator duplication (carryover FB-07-01 and paused-ttl F1).
- Stale doc claims, not resolved in source: `rest_until_fit` documented but unregistered (locks F2), owner injury/retirement gate (qualification F1), dry-run previews callable at Night (four-phase FB-01-06), one shared auto-cancel comparator (carryover FB-07-01), every rule kind binds one asset (night-passes FB-08-02).
- Owner decisions needed: give `security` automation a real persisted effect or remove the rule kind (night-passes FB-08-01); document or remove the repair auto-resume exception (carryover FB-07-05 / paused-ttl F5); enforce or delete MAX_COVERAGE_COLS and rescale the cell cap (coverage/sorting); register alias tools or stop exporting them (night-mutation FB-02-04); make `sunkCostPerAcre` real or delete the posting (carryover FB-07-02).
- Severity shape: one High (zone-commit), 8 Mediums spread across 8 audits (batch-rollback, four-phase-clock, locks-deadlines-dryrun, night-labour-finance-close, night-mutation-gate, overhead-reserve-capacity, paused-ttl-overdue-bump, work-order-lifecycle), 63 Lows; several Lows are latent (no live caller) and should be triaged below the Mediums.
